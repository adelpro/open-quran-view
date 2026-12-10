/**
 * Builds `src/data/tajweed/tajweed.json` from the cpfair/quran-tajweed
 * annotations.
 *
 * The annotations are offsets into the Tanzil Uthmani text, which differs from
 * the QPC text in `pages.json` in two ways that matter:
 *
 *   - Tanzil prefixes the basmala to every surah opener, so offsets in those
 *     112 ayahs are shifted by 39 or 40 codepoints.
 *   - QPC uses different codepoints for the same letter (U+06E1 vs U+0652,
 *     "ءا" vs "أ"), so offsets are never compared directly. Both sides are
 *     reduced to a base-letter skeleton and aligned; the QPC range is then the
 *     span from the first to the last matched letter, trailing marks included.
 *
 * Output is keyed by ayah and stored per word so the renderer never does
 * offset arithmetic:
 *
 *   { "2:5": [[1, [[0, 4, "ghunnah"]]], [2, [[2, 9, "madd_2"]]]] }
 *
 * `[start, end]` are codepoint offsets inside that word's `text`, end
 * exclusive. Runs never overlap; where two ranges cover the same codepoint the
 * last one wins, which is the behaviour the verification run measured.
 *
 * Upstream revisions are pinned and hash-checked so a rebuild cannot silently
 * use different annotations.
 */
import { createHash } from "crypto";
import { readFileSync, statSync, writeFileSync, mkdirSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");

const TANZIL_URL =
  "https://github.com/cpfair/quran-tajweed/files/7281388/quran-uthmani.txt";
const TANZIL_SHA256 =
  "abe6447a5d29bb126383ba9120628060cf96dc9ef5b402a506fc251f6ed0b9a2";

const TAJWEED_COMMIT = "6689c33bf3d903d1ef75bef62a83750e0a5a7737";
const TAJWEED_URL = `https://cdn.jsdelivr.net/gh/cpfair/quran-tajweed@${TAJWEED_COMMIT}/output/tajweed.hafs.uthmani-pause-sajdah.json`;
const TAJWEED_SHA256 =
  "151d616ad37a4cc21a80f20d5e1104c5b408375107ddd4d71247dea4c05ebf67";

const PAGES = join(ROOT, "src", "data", "pages", "hafs-unicode", "pages.json");
const OUT = join(ROOT, "src", "data", "tajweed", "tajweed.json");

const RULES = new Set([
  "hamzat_wasl",
  "madd_2",
  "madd_246",
  "madd_6",
  "madd_munfasil",
  "madd_muttasil",
  "ghunnah",
  "idghaam_ghunnah",
  "idghaam_no_ghunnah",
  "idghaam_shafawi",
  "idghaam_mutajanisayn",
  "idghaam_mutaqaribayn",
  "ikhfa",
  "ikhfa_shafawi",
  "iqlab",
  "qalqalah",
  "lam_shamsiyyah",
  "silent",
]);

type Annotation = { rule: string; start: number; end: number };
type Word = {
  surah: number;
  verse: number;
  position: number;
  text: string;
  charType: string;
};
type PagesFile = { lines: { words: Word[] }[] }[];
type WordRun = [number, number, string];

const sha256 = (buffer: Buffer | string) =>
  createHash("sha256").update(buffer).digest("hex");

const STRIP_MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
const IS_BASE = /[\u0621-\u064A\u0671]/;

const stripMarks = (value: string) => value.replace(STRIP_MARKS, "");
const normalise = (char: string) =>
  char
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي");
const words = (value: string) => value.split(" ").filter(Boolean);
const wordLetters = (value: string) =>
  stripMarks(value).split("").map(normalise).join("").replace(/ءا/g, "ا");

const BASMALA = ["بسم", "الله", "الرحمن", "الرحيم"];

function stripBasmala(text: string, key: string) {
  const surah = Number(key.split(":")[0]);
  if (!key.endsWith(":1") || surah === 1 || surah === 9) {
    return { text, shift: 0 };
  }
  const tokens = words(text);
  if (tokens.slice(0, 4).map(wordLetters).join("") !== BASMALA.join("")) {
    return { text, shift: 0 };
  }
  const rest = tokens.slice(4).join(" ");
  return { text: rest, shift: text.length - rest.length };
}

type Base = { cp: number; n: string; pre?: number };

function baseList(value: string): Base[] {
  const raw: Base[] = [];
  for (let index = 0; index < value.length; index++) {
    if (IS_BASE.test(value[index]) && value[index] !== "\u0640") {
      raw.push({ cp: index, n: normalise(value[index]) });
    }
  }
  const out: Base[] = [];
  for (let index = 0; index < raw.length; index++) {
    // QPC writes hamza + alef as one letter, Tanzil as two: fold the pair.
    if (
      raw[index].n === "ء" &&
      index + 1 < raw.length &&
      raw[index + 1].n === "ا"
    ) {
      out.push({ ...raw[index + 1], pre: raw[index].cp });
      index++;
      continue;
    }
    out.push(raw[index]);
  }
  return out;
}

function align(a: Base[], b: Base[]): Map<number, number> {
  const n = a.length;
  const m = b.length;
  const dp: number[][] = [];
  for (let i = 0; i <= n; i++) dp.push(new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] =
        a[i].n === b[j].n
          ? dp[i + 1][j + 1] + 1
          : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const pairs = new Map<number, number>();
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i].n === b[j].n) {
      pairs.set(i, j);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      i++;
    } else {
      j++;
    }
  }
  return pairs;
}

async function main() {
  console.log("📖 Building tajweed data\n");

  const textResponse = await fetch(TANZIL_URL);
  if (!textResponse.ok) {
    throw new Error(`Tanzil text: HTTP ${textResponse.status}`);
  }
  const tanzilBuffer = Buffer.from(await textResponse.arrayBuffer());
  const tanzilSha = sha256(tanzilBuffer);
  if (tanzilSha !== TANZIL_SHA256) {
    throw new Error(
      `Tanzil text hash mismatch: expected ${TANZIL_SHA256}, got ${tanzilSha}`,
    );
  }
  const tanzil = tanzilBuffer.toString("utf8");
  console.log(`  ✓ Tanzil Uthmani ${tanzilSha.slice(0, 12)} (${tanzilBuffer.length} B)`);

  const tajweedResponse = await fetch(TAJWEED_URL);
  if (!tajweedResponse.ok) {
    throw new Error(`Tajweed annotations: HTTP ${tajweedResponse.status}`);
  }
  const tajweedBuffer = Buffer.from(await tajweedResponse.arrayBuffer());
  const tajweedSha = sha256(tajweedBuffer);
  if (tajweedSha !== TAJWEED_SHA256) {
    throw new Error(
      `Tajweed annotation hash mismatch: expected ${TAJWEED_SHA256}, got ${tajweedSha}`,
    );
  }
  console.log(
    `  ✓ Annotations ${tajweedSha.slice(0, 12)} @ ${TAJWEED_COMMIT.slice(0, 9)}`,
  );

  const text = new Map<string, string>();
  for (const line of tanzil.split(/\r?\n/)) {
    if (!line || line.startsWith("#")) continue;
    const parts = line.split("|");
    const surah = parts[0];
    const ayah = parts[1];
    const verse = parts.slice(2).join("|");
    if (/^\d+$/.test(surah) && /^\d+$/.test(ayah) && verse) {
      text.set(`${Number(surah)}:${Number(ayah)}`, verse);
    }
  }

  const annotations = new Map<string, Annotation[]>();
  let annotationCount = 0;
  for (const record of JSON.parse(tajweedBuffer.toString("utf8")) as {
    surah: number;
    ayah: number;
    annotations?: Annotation[];
  }[]) {
    const list = record.annotations ?? [];
    if (!list.length) continue;
    annotations.set(`${record.surah}:${record.ayah}`, list);
    annotationCount += list.length;
  }

  const pages = JSON.parse(readFileSync(PAGES, "utf8")) as PagesFile;
  const byAyah = new Map<string, Map<number, Word>>();
  let wordCount = 0;
  for (const page of pages) {
    for (const line of page.lines) {
      for (const word of line.words) {
        if (word.charType !== "word") continue;
        if (word.text.length !== Array.from(word.text).length) {
          throw new Error(`Non-BMP word ${word.surah}:${word.verse}:${word.position}`);
        }
        const key = `${word.surah}:${word.verse}`;
        if (!byAyah.has(key)) byAyah.set(key, new Map());
        byAyah.get(key)!.set(word.position, word);
        wordCount++;
      }
    }
  }

  const failures: { key: string; rule: string; why: string }[] = [];
  const unknownRules = new Set<string>();
  const output: Record<string, [number, WordRun[]][]> = {};
  let transferred = 0;
  let maskInWords = 0;
  let maskInJoins = 0;
  let emittedCodepoints = 0;
  let emittedRuns = 0;
  let multiRunWords = 0;
  let maxRunsPerWord = 0;

  for (const [key, list] of [...byAyah].sort((a, b) => {
    const [as, av] = a[0].split(":").map(Number);
    const [bs, bv] = b[0].split(":").map(Number);
    return as - bs || av - bv;
  })) {
    const ayahAnnotations = annotations.get(key);
    if (!ayahAnnotations) continue;

    const source = text.get(key);
    if (!source) {
      failures.push({ key, rule: "*", why: "no-tanzil-text" });
      continue;
    }

    const positions = [...list.keys()].sort((a, b) => a - b);
    const joined = positions.map((position) => list.get(position)!.text).join(" ");
    const starts: number[] = [];
    const separators = new Set<number>();
    let cursor = 0;
    for (const position of positions) {
      starts.push(cursor);
      cursor += list.get(position)!.text.length;
      separators.add(cursor);
      cursor += 1;
    }

    const stripped = stripBasmala(source, key);
    const tanzilBase = baseList(stripped.text);
    const qpcBase = baseList(joined);
    const map = align(tanzilBase, qpcBase);

    const mark: (string | null)[] = new Array(joined.length).fill(null);
    for (const annotation of ayahAnnotations) {
      transferred++;
      if (!RULES.has(annotation.rule)) unknownRules.add(annotation.rule);

      const start = Math.max(0, annotation.start - stripped.shift);
      const end = annotation.end - stripped.shift;
      if (end <= 0) {
        failures.push({ key, rule: annotation.rule, why: "before-basmala" });
        continue;
      }
      const first = tanzilBase.findIndex((base) => base.cp >= start);
      if (first < 0) {
        failures.push({ key, rule: annotation.rule, why: "no-start-letter" });
        continue;
      }
      let last = first;
      while (last + 1 < tanzilBase.length && tanzilBase[last + 1].cp < end) {
        last++;
      }
      const qpcFirst = map.get(first);
      const qpcLast = map.get(last);
      if (qpcFirst === undefined || qpcLast === undefined) {
        failures.push({ key, rule: annotation.rule, why: "unmapped" });
        continue;
      }

      const from = Math.min(
        qpcBase[qpcFirst].cp,
        qpcBase[qpcFirst].pre ?? qpcBase[qpcFirst].cp,
      );
      const to =
        qpcLast + 1 < qpcBase.length ? qpcBase[qpcLast + 1].cp : joined.length;
      for (let index = from; index < to; index++) mark[index] = annotation.rule;
    }

    // A separator is the space this script inserted between two words. Word
    // text can itself contain a space (the rub-el-hizb marker is glued to the
    // following word in QPC, 212 words), so the separator has to be tracked by
    // position rather than by looking at the character.
    for (let index = 0; index < mark.length; index++) {
      if (!mark[index]) continue;
      if (separators.has(index)) maskInJoins++;
      else maskInWords++;
    }

    const words: [number, WordRun[]][] = [];
    for (let index = 0; index < positions.length; index++) {
      const position = positions[index];
      const length = list.get(position)!.text.length;
      const offset = starts[index];
      const runs: WordRun[] = [];
      let runStart = -1;
      let runRule: string | null = null;

      for (let local = 0; local <= length; local++) {
        const rule = local < length ? mark[offset + local] : null;
        if (rule !== runRule) {
          if (runRule !== null && runStart >= 0) {
            runs.push([runStart, local, runRule]);
            emittedCodepoints += local - runStart;
          }
          runStart = rule === null ? -1 : local;
          runRule = rule;
        }
      }

      if (runs.length) {
        words.push([position, runs]);
        emittedRuns += runs.length;
        if (runs.length > 1) multiRunWords++;
        maxRunsPerWord = Math.max(maxRunsPerWord, runs.length);
      }
    }

    if (words.length) output[key] = words;
  }

  if (unknownRules.size) {
    throw new Error(`Unknown rules: ${[...unknownRules].join(", ")}`);
  }
  if (failures.length) {
    console.error(`  ✗ ${failures.length} annotations could not be transferred`);
    console.error(JSON.stringify(failures.slice(0, 5), null, 2));
    process.exitCode = 1;
  }

  mkdirSync(dirname(OUT), { recursive: true });
  const json = JSON.stringify(output);
  writeFileSync(OUT, json, "utf8");

  const bytes = statSync(OUT).size;
  console.log(`
  Pages            ${pages.length}
  Words            ${wordCount.toLocaleString()}
  Annotated ayahs  ${Object.keys(output).length.toLocaleString()} / ${text.size.toLocaleString()}
  Annotations      ${annotationCount.toLocaleString()} (${transferred.toLocaleString()} transferred, ${failures.length} failed)
  Mask codepoints  ${(maskInWords + maskInJoins).toLocaleString()} (${maskInWords.toLocaleString()} in words, ${maskInJoins.toLocaleString()} in joins)
  Emitted runs     ${emittedRuns.toLocaleString()} over ${emittedCodepoints.toLocaleString()} codepoints (${(maskInWords + maskInJoins - emittedCodepoints).toLocaleString()} dropped: word joins)
  Multi-run words  ${multiRunWords.toLocaleString()} (max ${maxRunsPerWord})
  Output           ${(bytes / 1024).toFixed(0)} KB
  SHA-256          ${sha256(json)}
`);
}

main().catch((error) => {
  console.error("❌", error);
  process.exit(1);
});