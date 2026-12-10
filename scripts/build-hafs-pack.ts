/**
 * Builds the Hafs text packs from King Fahd sources.
 *
 *   --text=tanzil   Tanzil Uthmani text with cpfair ahkam (default)
 *   --text=docx     the printed DOCX text, no ahkam
 *
 * Layout always comes from the King Fahd DOCX. Ahkam are cpfair ranges into
 * the Tanzil string, projected onto the word spans they cover, so the renderer
 * never aligns anything.
 */
import { createHash } from "crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { execFileSync } from "child_process";
import { parseKfgqpcDocx } from "./kfgqpc-docx";

const ROOT = join(import.meta.dirname, "..");
const SRC = process.env.TEMP + "/opencode/cpack";
const DOCX_XML = process.env.TEMP + "/opencode/hafszip/docx/word/document.xml";

const mode = (process.argv.find((a) => a.startsWith("--text=")) ?? "--text=tanzil").split("=")[1];
const TEXT_MODE = mode === "docx" ? "docx" : "tanzil";
// `hafs-madani-604` is already the QCF glyph pack; the printed text pack needs
// its own id until that one is deleted.
const PACK = TEXT_MODE === "docx" ? "hafs-madani-print-604" : "hafs-tanzil-604";
const PACK_DIR = join(ROOT, "src/data/packs/text", PACK);

const TANZIL_PIN = {
  url: "https://github.com/cpfair/quran-tajweed/files/7281388/quran-uthmani.txt",
  sha256: "abe6447a5d29bb126383ba9120628060cf96dc9ef5b402a506fc251f6ed0b9a2",
  license: "CC-BY-3.0 with Tanzil terms",
};
const TAJWEED_PIN = {
  url: "https://cdn.jsdelivr.net/gh/cpfair/quran-tajweed@6689c33bf3d903d1ef75bef62a83750e0a5a7737/output/tajweed.hafs.uthmani-pause-sajdah.json",
  sha256: "151d616ad37a4cc21a80f20d5e1104c5b408375107ddd4d71247dea4c05ebf67",
  license: "unverified - no licence file upstream; included by project decision 2026-12-12",
};
const GRID_PIN = {
  url: "https://fonts.qurancomplex.gov.sa/files/fonts/hafs-3.0.zip",
  sha256: "db6329e457b912e012160ec1eaa5cf15bd2116f47ea0f466a6c8951ea5f95c29",
  docxSha256: "6e54d8811c82d586fadc1558fede6170954508ec2456db52fe545646d6515676",
  license: "King Fahd Complex EULA - layout coordinates only",
};

const sha256 = (b) => createHash("sha256").update(b).digest("hex");
const fail = (m) => { throw new Error(m); };

if (!existsSync(DOCX_XML)) fail("missing the extracted King Fahd DOCX; run the extract step first");
const xml = readFileSync(DOCX_XML, "utf8");
const docx = parseKfgqpcDocx(xml);

const tanzilRaw = readFileSync(SRC + "/quran-uthmani.txt");
if (sha256(tanzilRaw) !== TANZIL_PIN.sha256) fail("Tanzil hash mismatch");
const tajweedRaw = readFileSync(SRC + "/tajweed.json");
if (sha256(tajweedRaw) !== TAJWEED_PIN.sha256) fail("cpfair hash mismatch");

const ayahText = new Map();
for (const line of tanzilRaw.toString("utf8").replace(/^\uFEFF/, "").split(/\r?\n/)) {
  // The file opens with a commented licence header.
  if (!line.trim() || line.startsWith("#")) continue;
  const [s, a, ...rest] = line.split("|");
  const key = `${Number(s)}:${Number(a)}`;
  if (!ayahText.has(key)) ayahText.set(key, rest.join("|"));
}
if (ayahText.size !== 6236) fail(`expected 6236 Tanzil ayat, got ${ayahText.size}`);

const annotations = new Map();
for (const record of JSON.parse(tajweedRaw.toString("utf8"))) {
  if (TEXT_MODE === "tanzil") annotations.set(`${record.surah}:${record.ayah}`, record.annotations ?? []);
}

/** Printed word count per ayah, from the grid, for the merge exceptions. */
const printedWordCount = new Map();
for (const page of docx.pages) for (const line of page.lines) for (const w of line.words) {
  if (w.kind !== "word") continue;
  const k = `${w.surah}:${w.ayah}`;
  printedWordCount.set(k, (printedWordCount.get(k) ?? 0) + 1);
}

const BASMALA = ["بسم", "الله", "الرحمن", "الرحيم"];
const strip = (s) => s.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "");
// The two sources spell the same word with different hamza carriers: the DOCX
// writes a standalone ء where Tanzil puts it above the alef. Folding the
// carrier is what makes the merge test compare words rather than encodings.
const norm = (s) => strip(s).replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/ء/g, "").replace(/[^\u0621-\u064A]/g, "");

function wordSpans(text, surah, ayah) {
  const spans = [];
  let start = -1;
  for (let i = 0; i <= text.length; i++) {
    const space = i === text.length || text[i] === " ";
    if (!space && start === -1) start = i;
    else if (space && start !== -1) { spans.push([start, i]); start = -1; }
  }
  let b = 0;
  if (ayah === 1 && surah !== 1 && surah !== 9 && spans.length >= 4) {
    if (spans.slice(0, 4).map(([s, e]) => norm(text.slice(s, e))).join("") === BASMALA.join("")) b = 4;
  }
  return { spans, b };
}

// The four ayat where the printed tokens and Tanzil disagree. Listed, not
// inferred: 2:181, 8:6 and 13:37 print بَعۡدَ مَا where Tanzil has one word;
// 15:7 prints one box where Tanzil has two.
const MERGED = new Set(["2:181", "8:6", "13:37"]);
const SPLIT = new Set(["15:7"]);

/**
 * Words the print splits across two boxes, keyed `surah:ayah:ordinal` of the
 * second half. Computed over the whole ayah rather than per line, because a
 * split can fall on a line boundary (13:37 does).
 */
const printedByAyah = new Map();
for (const page of docx.pages) {
  for (const line of page.lines) {
    for (const w of line.words) {
      if (w.kind !== "word") continue;
      const key = `${w.surah}:${w.ayah}`;
      if (!printedByAyah.has(key)) printedByAyah.set(key, []);
      printedByAyah.get(key).push(w);
    }
  }
}

const mergedSecondHalf = new Set();
for (const key of MERGED) {
  const list = printedByAyah.get(key);
  const raw = ayahText.get(key);
  if (!list || !raw) continue;
  const [surah, ayah] = key.split(":").map(Number);
  const { spans, b } = wordSpans(raw, surah, ayah);
  let tanzil = 0;
  for (let i = 0; i < list.length; i++) {
    const span = spans[b + tanzil];
    if (!span) break;
    const next = list[i + 1];
    if (next && norm(list[i].text) + norm(next.text) === norm(raw.slice(span[0], span[1]))) {
      mergedSecondHalf.add(`${key}:${next.ordinal}`);
      i++;
    }
    tanzil++;
  }
}

let verseId = 0;
let wordId = 0;
let words = 0, runs = 0, mergedCount = 0, splitCount = 0;
let currentAyahKey = "";
let tanzilOrdinal = 0;
const pages = [];

for (const page of docx.pages) {
  const outLines = [];
  let lineNumber = 0;
  for (const line of page.lines) {
    lineNumber++;
    if (line.kind === "header") {
      const surahNumber = line.words.length ? 0 : outLines.filter((l) => l.lineType === "header").length + 1;
      outLines.push({ lineNumber, words: [], isCentered: true, lineType: "header", metadata: { chapterId: surahNumber }, surahNumber });
      continue;
    }
    if (line.kind === "bismillah") {
      const chapterId = outLines.filter((l) => l.lineType === "header").length + 1;
      outLines.push({ lineNumber, words: [], isCentered: true, lineType: "bismillah", metadata: { chapterId } });
      continue;
    }
    if (line.kind === "empty") continue;

    const outWords = [];
    const wordsOfLine = line.words;
    for (let i = 0; i < wordsOfLine.length; i++) {
      const word = wordsOfLine[i];
      const key = `${word.surah}:${word.ayah}`;
      if (word.kind === "end") {
        outWords.push({
          id: ++wordId,
          position: 0,
          text: word.text,
          pageNumber: page.page,
          charType: "end",
          surah: word.surah,
          verse: word.ayah,
        });
        verseId++;
        continue;
      }

      const raw = ayahText.get(key);
      if (!raw) fail(`no Tanzil text for ${key}`);
      const { spans, b } = wordSpans(raw, word.surah, word.ayah);
      if (key !== currentAyahKey) {
        currentAyahKey = key;
        tanzilOrdinal = 0;
      }
      const index = b + tanzilOrdinal;
      const span = spans[index];
      if (!span) fail(`${key}: no Tanzil word at ordinal ${word.ordinal}`);
      const candidate = raw.slice(span[0], span[1]);

      // Counts must line up; letters need not. The DOCX and Tanzil spell the
      // same words with different hamza carriers and yaa forms in ~2% of ayat,
      // which is why the text comes from Tanzil and only the grid from the
      // print. Where the counts differ by one, the letters decide which side
      // merged: the print splitting a Tanzil word, or one printed box carrying
      // two Tanzil words.
      const tanzilWords = spans.length - b;
      const printedWords = printedWordCount.get(key) ?? 0;
      const delta = printedWords - tanzilWords;
      const nextPrinted = wordsOfLine[i + 1];
      const nextSpan = spans[index + 1];

      let consumedPrinted = 1;
      let consumedTanzil = 1;
      let text = TEXT_MODE === "docx" ? word.text : candidate;

      if (mergedSecondHalf.has(`${key}:${word.ordinal}`)) {
        // This box is the second half of a word the print split; the first half
        // already carries the text.
        continue;
      }
      if (delta === 1) {
        // The print split one Tanzil word across two boxes.
        if (mergedSecondHalf.has(`${key}:${word.ordinal + 1}`)) {
          consumedPrinted = 1;
          mergedCount++;
          text = TEXT_MODE === "docx" ? `${word.text} ${nextPrinted?.text ?? ""}`.trim() : candidate;
        }
      } else if (delta === -1 && nextSpan) {
        // One printed box carries two Tanzil words.
        const joined = norm(candidate) + norm(raw.slice(nextSpan[0], nextSpan[1]));
        if (norm(word.text) === joined) {
          if (!SPLIT.has(key)) fail(`${key}: unexpected joined print at ${candidate}`);
          consumedTanzil = 2;
          splitCount++;
          text = raw.slice(span[0], nextSpan[1]);
        }
      }

      const end = consumedTanzil === 2 ? spans[index + 1][1] : span[1];

      const position = outWords.filter((w) => w.charType === "word" && w.verse === word.ayah).length + 1;
      const entry = { id: ++wordId, position, text, pageNumber: page.page, charType: "word", surah: word.surah, verse: word.ayah };
      if (TEXT_MODE === "tanzil") {
        const local = [];
        const start = span[0];
        for (const { rule, start: rs, end: re } of annotations.get(key) ?? []) {
          const from = Math.max(rs, start), to = Math.min(re, end);
          if (to > from) local.push([from - start, to - start, rule]);
        }
        local.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
        if (local.length) entry.tajweed = local;
        runs += local.length;
      }
      outWords.push(entry);
      words++;
      tanzilOrdinal += consumedTanzil;
      i += consumedPrinted - 1;
    }

    const last = [...outWords].reverse().find((w) => w.charType === "word");
    const verseKey = last ? `${last.surah}:${last.verse}` : undefined;
    const chapterId = last?.surah;
    outLines.push({
      lineNumber,
      words: outWords,
      isCentered: false,
      lineType: "text",
      ...(verseKey ? { metadata: { verseId, verseKey, chapterId } } : {}),
    });
  }
  pages.push({ pageNumber: page.page, lines: outLines });
}

if (pages.length !== 604) fail(`expected 604 pages, got ${pages.length}`);
const allLines = pages.flatMap((p) => p.lines);
const textLines = allLines.filter((l) => l.lineType === "text").length;
const headers = allLines.filter((l) => l.lineType === "header").length;
const bismillah = allLines.filter((l) => l.lineType === "bismillah").length;
const ayahs = allLines.flatMap((l) => l.words).filter((w) => w.charType === "end").length;
console.log(JSON.stringify({ pack: PACK, pages: pages.length, lines: allLines.length, textLines, headers, bismillah, words, ayahs, runs, mergedCount }, null, 1));

if (words !== 77429) fail(`expected 77429 words, got ${words}`);
if (ayahs !== 6236) fail(`expected 6236 ayat, got ${ayahs}`);
if (TEXT_MODE === "tanzil" && runs !== 70085) fail(`expected 70085 ahkam ranges, got ${runs}`);
if (mergedCount !== 3) fail(`expected 3 printed splits, got ${mergedCount}`);
if (splitCount !== 1) fail(`expected 1 joined printed box, got ${splitCount}`);

mkdirSync(PACK_DIR, { recursive: true });
writeFileSync(join(PACK_DIR, "pages.json"), JSON.stringify(pages));
execFileSync("npx", ["tsx", "scripts/build-page-chunks.ts", PACK], { cwd: ROOT, stdio: "inherit", shell: true });

writeFileSync(join(PACK_DIR, "provenance.json"), JSON.stringify({
  pack: PACK,
  version: "1.0.0",
  generatedBy: "scripts/build-hafs-pack.ts",
  generatedAt: new Date().toISOString(),
  inputs: [
    { id: "layout", layer: "layout", url: GRID_PIN.url, sha256: GRID_PIN.docxSha256, license: GRID_PIN.license },
    ...(TEXT_MODE === "tanzil"
      ? [
          { id: "text", layer: "text", url: TANZIL_PIN.url, sha256: TANZIL_PIN.sha256, bytes: tanzilRaw.length, license: TANZIL_PIN.license },
          { id: "ahkam", layer: "tajweed", url: TAJWEED_PIN.url, sha256: TAJWEED_PIN.sha256, bytes: tajweedRaw.length, license: TAJWEED_PIN.license },
        ]
      : [{ id: "text", layer: "text", url: GRID_PIN.url, sha256: GRID_PIN.docxSha256, license: GRID_PIN.license, notes: "printed DOCX text, no ahkam" }]),
  ],
}, null, 2));
console.log("built", PACK);
