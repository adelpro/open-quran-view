/**
 * Builds the `hafs-madani-604-tajweed` page pack and the `hafs-qf-v1` tajweed
 * dataset from the Quran Foundation `text_uthmani_tajweed` field.
 *
 * One pass over the 604 pages produces both outputs, so every range is an
 * offset into the exact word text that ships in the pack. Nothing is
 * re-projected afterwards: the markup parser is the only source of offsets.
 *
 * The raw payload is hashed (see `canonicalPage`) and the hash is written to
 * `provenance.json` next to the pack, which `scripts/pack-sources.ts` copies
 * into the manifest. Re-running the build against the same upstream therefore
 * reproduces the same hash; `--expect-sha256=<hex>` turns a mismatch into a
 * failure.
 *
 * Usage:
 *   tsx scripts/build-qf-tajweed-pack.ts
 *   tsx scripts/build-qf-tajweed-pack.ts --expect-sha256=<hex>
 */
import { execSync } from "child_process";
import { createHash } from "crypto";
import { mkdirSync, rmSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import type { Page } from "../src/core/types";
import { computeTotals } from "./pack-totals";
import { buildPage } from "./page-transform";
import {
  fetchQfPage,
  getQfAccessToken,
  loadQfCredentials,
  QF_API_BASE,
  QF_RATE_LIMIT_DELAY,
  QfHttpError,
  sleep,
  type QfApiVerse,
  type QfApiWord,
  type QfPageResponse,
} from "./qf-api";
import {
  parseQfTajweed,
  QfMarkupError,
  type ParsedWord,
} from "./qf-tajweed-markup";
import {
  restoreMarkers,
  SAJDAH_MARK,
  type MarkerCorrection,
  type SlotPlan,
} from "./qf-marker-restore";
import { assertTextPackTotals } from "./text-pack-totals";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PACK_ID = "hafs-madani-604-tajweed";
const PACK_DIR = join(ROOT, "src", "data", "packs", "text", PACK_ID);
const TAJWEED_OUT = join(ROOT, "src", "data", "tajweed", "tajweed-qf.json");

const PAGES = 604;
const MUSHAF = 1;
const WORD_FIELDS =
  "text_uthmani,text_uthmani_tajweed,position,line_number,page_number,char_type_name";

/**
 * Upstream ASCII defects, pinned by word. The raw field carries a stray ">"
 * inside 32:3:3 ("ٱفۡتَرَ&gt;ٮٰهُ").
 * Stripping it is the only correction the build is allowed to make, and any
 * other ASCII, or a second occurrence, stops the run.
 */
const PINNED_ASCII = new Map<string, string>([["32:3:3", ">"]]);

type Run = [start: number, end: number, rule: string];
type WordEntry = [position: number, runs: Run[]];

type CanonicalWord = {
  id: number;
  position: number;
  pageNumber: number;
  lineNumber: number;
  charType: string;
  textUthmani: string;
  textUthmaniTajweed: string;
};

type CanonicalPage = {
  page: number;
  verses: {
    verseKey: string;
    verseId: number;
    chapterId: number | undefined;
    words: CanonicalWord[];
  }[];
};

const sha256 = (value: string) =>
  createHash("sha256").update(value).digest("hex");

/**
 * The payload exactly as consumed: page order, API verse order, the words on
 * that page, and only the fields the build reads. Object literals fix the key
 * order, so the JSON is canonical without a sorter.
 */
function canonicalPage(page: number, response: QfPageResponse): CanonicalPage {
  return {
    page,
    verses: response.verses.map((verse: QfApiVerse) => ({
      verseKey: verse.verse_key,
      verseId: verse.id,
      chapterId: verse.chapter_id,
      words: verse.words
        .filter((word: QfApiWord) => word.page_number === page)
        .map((word: QfApiWord) => ({
          id: word.id,
          position: word.position,
          pageNumber: word.page_number,
          lineNumber: word.line_number,
          charType: word.char_type_name,
          textUthmani: String(word.text_uthmani ?? ""),
          textUthmaniTajweed: String(word.text_uthmani_tajweed ?? ""),
        })),
    })),
  };
}

function compareAyah(a: string, b: string): number {
  const [as, av] = a.split(":").map(Number);
  const [bs, bv] = b.split(":").map(Number);
  return as - bs || av - bv;
}

function parseWord(
  raw: string,
  key: string,
  stripped: { key: string; chars: string[] }[],
  usedPins: Set<string>,
): ParsedWord {
  try {
    return parseQfTajweed(raw);
  } catch (error) {
    if (!(error instanceof QfMarkupError)) throw error;
    if (error.code !== "ascii") {
      throw new Error(`${key}: ${error.code}: ${error.message}`);
    }

    const pinned = PINNED_ASCII.get(key);
    if (pinned === undefined) {
      throw new Error(
        `${key}: the API returned ASCII in the word text (${JSON.stringify(
          error.detail ?? "",
        )}); refusing to guess.`,
      );
    }
    const retry = parseQfTajweed(raw, { stripAscii: true });
    if (retry.stripped.join("") !== pinned) {
      throw new Error(
        `${key}: expected the pinned ${JSON.stringify(pinned)} defect, found ${JSON.stringify(
          retry.stripped,
        )}`,
      );
    }
    usedPins.add(key);
    stripped.push({ key, chars: retry.stripped });
    return retry;
  }
}

async function main() {
  const expectedSha = process.argv
    .find((arg) => arg.startsWith("--expect-sha256="))
    ?.slice("--expect-sha256=".length);

  console.log("📖 Building the QF tajweed pack and dataset\n");
  const credentials = loadQfCredentials();
  let token = await getQfAccessToken(credentials);

  // QF issues one active token per client: a parallel probe can invalidate
  // this one. Re-authenticate once and replay the page instead of dying at
  // page 203 of 604.
  const fetchPage = async (pageNumber: number): Promise<QfPageResponse> => {
    try {
      return await fetchQfPage(pageNumber, {
        token,
        clientId: credentials.clientId,
        mushaf: MUSHAF,
        wordFields: WORD_FIELDS,
      });
    } catch (error) {
      if (!(error instanceof QfHttpError) || error.status !== 401) throw error;
      token = await getQfAccessToken(credentials);
      return fetchQfPage(pageNumber, {
        token,
        clientId: credentials.clientId,
        mushaf: MUSHAF,
        wordFields: WORD_FIELDS,
      });
    }
  };

  const pages: Page[] = [];
  const canonical: CanonicalPage[] = [];
  const dataset = new Map<string, WordEntry[]>();
  const ruleCounts = new Map<string, number>();
  const hintCounts = new Map<string, number>();
  const strippedWords: { key: string; chars: string[] }[] = [];
  const markerCorrections: MarkerCorrection[] = [];
  const usedPins = new Set<string>();
  let maxDepth = 0;
  let wordsWithRanges = 0;
  let multiRunWords = 0;
  let maxRunsPerWord = 0;

  for (let pageNumber = 1; pageNumber <= PAGES; pageNumber++) {
    const response = await fetchPage(pageNumber);

    const onPage = response.verses.flatMap((verse) =>
      verse.words.filter((word) => word.page_number === pageNumber),
    );
    if (onPage.length === 0) {
      throw new Error(`page ${pageNumber}: the API returned no words; stopping`);
    }

    const plans = new Map<number, SlotPlan>();
    for (const verse of response.verses) {
      for (const word of verse.words) {
        if (word.page_number !== pageNumber) continue;
        const key = `${verse.verse_key}:${word.position}`;
        const result = parseWord(
          String(word.text_uthmani_tajweed ?? ""),
          key,
          strippedWords,
          usedPins,
        );
        plans.set(word.id, { text: result.text, ranges: result.ranges });
        maxDepth = Math.max(maxDepth, result.depth);
        for (const run of result.ranges) {
          ruleCounts.set(run.rule, (ruleCounts.get(run.rule) ?? 0) + 1);
        }
        for (const [hint, count] of Object.entries(result.hints)) {
          hintCounts.set(hint, (hintCounts.get(hint) ?? 0) + count);
        }
      }
    }
    restoreMarkers(response, pageNumber, plans, markerCorrections);

    const page = buildPage(response, pageNumber, (word) => {
      const plan = plans.get(word.id);
      if (!plan) throw new Error(`page ${pageNumber}: no parsed text for word ${word.id}`);
      return { text: plan.text };
    });
    pages.push(page);
    canonical.push(canonicalPage(pageNumber, response));

    for (const line of page.lines) {
      for (const word of line.words) {
        const plan = plans.get(word.id)!;
        if (plan.ranges.length === 0) continue;
        wordsWithRanges++;
        if (plan.ranges.length > 1) multiRunWords++;
        maxRunsPerWord = Math.max(maxRunsPerWord, plan.ranges.length);

        const key = `${word.surah}:${word.verse}`;
        const entry: WordEntry = [
          word.position,
          plan.ranges.map((run) => [run.start, run.end, run.rule]),
        ];
        const words = dataset.get(key);
        if (words) words.push(entry);
        else dataset.set(key, [entry]);
      }
    }

    process.stdout.write(`\r  page ${pageNumber}/${PAGES}`);
    await sleep(QF_RATE_LIMIT_DELAY);
  }
  process.stdout.write("\r");

  for (const key of PINNED_ASCII.keys()) {
    if (!usedPins.has(key)) {
      throw new Error(
        `The pinned ASCII defect ${key} did not appear. Remove it from PINNED_ASCII,` +
          " or check that the API really did return the word unchanged.",
      );
    }
  }

  const totals = computeTotals(pages);
  assertTextPackTotals(PACK_ID, totals);

  const payloadSha256 = sha256(JSON.stringify(canonical));
  if (expectedSha && payloadSha256 !== expectedSha) {
    throw new Error(
      `Payload hash mismatch: expected ${expectedSha}, got ${payloadSha256}`,
    );
  }

  const ordered: Record<string, WordEntry[]> = {};
  for (const key of [...dataset.keys()].sort(compareAyah)) {
    ordered[key] = dataset
      .get(key)!
      .sort((a, b) => a[0] - b[0]);
  }
  const datasetJson = JSON.stringify(ordered);
  const datasetWords = Object.values(ordered).reduce(
    (sum, words) => sum + words.length,
    0,
  );
  const datasetRuns = Object.values(ordered).reduce(
    (sum, words) => sum + words.reduce((n, [, runs]) => n + runs.length, 0),
    0,
  );

  const provenance = {
    pack: PACK_ID,
    endpoint:
      `${QF_API_BASE}/verses/by_page/{page}?words=true&mushaf=${MUSHAF}` +
      `&word_fields=${WORD_FIELDS}`,
    field: "text_uthmani_tajweed",
    mushaf: MUSHAF,
    pages: PAGES,
    fetchedAt: new Date().toISOString(),
    payloadSha256,
    canonical:
      "sha256 of JSON.stringify([{page, verses:[{verseKey, verseId, chapterId, " +
      "words:[{id, position, pageNumber, lineNumber, charType, " +
      "textUthmani, textUthmaniTajweed}]}]}]) in API order, words on that page only",
    totals,
    dataset: { ayahs: Object.keys(ordered).length, words: datasetWords, runs: datasetRuns },
    glyphHints: Object.fromEntries([...hintCounts].sort()),
    strippedAscii: strippedWords,
    markerRestorations: markerCorrections,
  };

  mkdirSync(PACK_DIR, { recursive: true });
  writeFileSync(
    join(PACK_DIR, "pages.json"),
    JSON.stringify(pages, null, 2),
    "utf8",
  );
  writeFileSync(
    join(PACK_DIR, "provenance.json"),
    JSON.stringify(provenance, null, 2) + "\n",
    "utf8",
  );

  console.log(`  chunking ${PACK_ID} through scripts/build-page-chunks.ts`);
  execSync(`npx tsx scripts/build-page-chunks.ts ${PACK_ID}`, {
    cwd: ROOT,
    stdio: "inherit",
  });
  rmSync(join(PACK_DIR, "pages.json"), { force: true });

  writeFileSync(TAJWEED_OUT, datasetJson, "utf8");

  const rules = [...ruleCounts].sort((a, b) => b[1] - a[1]);
  console.log(`
  Pages            ${totals.pages}
  Lines            ${totals.lines} (${totals.textLines} text)
  Words            ${totals.words.toLocaleString()}
  Ayahs            ${totals.ayahs.toLocaleString()}
  Ranges           ${[...ruleCounts.values()].reduce((a, b) => a + b, 0).toLocaleString()} over ${rules.length} rules
  Glyph hints      ${[...hintCounts].map(([rule, n]) => `${rule} ${n}`).join(", ")}
  Words w/ ranges  ${wordsWithRanges.toLocaleString()} (${multiRunWords} multi-run, max ${maxRunsPerWord})
  Max nesting      ${maxDepth}
  Stripped ASCII   ${strippedWords.map((word) => `${word.key} ${JSON.stringify(word.chars.join(""))}`).join(", ")}
  Markers restored ${markerCorrections.length} (${markerCorrections.filter((c) => c.token === SAJDAH_MARK).length} sajdah, ${markerCorrections.filter((c) => c.token !== SAJDAH_MARK).length} words)
  Dataset          ${Object.keys(ordered).length.toLocaleString()} ayahs, ${datasetWords.toLocaleString()} words, ${datasetRuns.toLocaleString()} runs
  Payload sha256   ${payloadSha256}
`);
}

main().catch((error) => {
  console.error("❌", error);
  process.exit(1);
});