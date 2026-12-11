/**
 * Builds the Warsh 'an Nafi' (tariq al-Azraq) pack: QUD word corpus, QUD
 * phonemizer ahkam, and the KFGQPC Madina Warsh printed-line grid.
 *
 * The corpus and the ahkam come from the same string: the phonemizer's ranges
 * are codepoint offsets into each ayah's corpus text, and every range is
 * projected onto the word spans it covers, so the renderer never aligns
 * anything. The layout contributes line and page membership only - the DOCX is
 * read for its breaks, never for its text, and every ayah is cross-checked
 * letter by letter against the corpus before a single page is written.
 */
import { createHash } from "crypto";
import { execFileSync } from "child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { unzipEntry } from "./zip-entry";

const ROOT = join(import.meta.dirname, "..");
const PACK = "warsh-qud-604";
const PACK_DIR = join(ROOT, "src/data/packs/text", PACK);
/** Pre-fetched pinned inputs; `SCRATCH` is this machine's working directory. */
const SCRATCH = join(process.env.TEMP ?? "", "opencode/warsh");
const SOURCES = join(process.env.TEMP ?? "", "opencode/warshgen/data/sources");

const TEXT = {
  url: "https://api.github.com/repos/QUD-Technologies/quranic-phonemizer/git/blobs/bf2da89a116deed3caf32b8a62f085b1252e945d",
  blob: "bf2da89a116deed3caf32b8a62f085b1252e945d",
  sha256: "c65267308a52de126376c0fa9a3e1e04532e090c7eb578cc3d78c074f4b4302d",
  bytes: 11_624_801,
  words: 77_425,
  ayahs: 6_214,
  codepoints: 62,
  license: "MIT for the QUD repository and its normalised corpus (LICENSE, Copyright 2025 QUD3); the upstream King Fahd corpus URL and licence were not recorded (corpus_sources/warsh/README.md); shipped by project decision 2026-12-11",
  licenseUrl: "https://github.com/QUD-Technologies/quranic-phonemizer",
};
const AHKAM = {
  url: "https://github.com/QUD-Technologies/quranic-phonemizer",
  /** Digest of the LF-normalised bytes; the generator writes CRLF on Windows. */
  sha256: "52af8dd130d4ea90e6c2a4f34a1cc9cea6d826b93de008f291ddbdbc1a71846f",
  phonemizer: "3.0.5",
  tariq: "al-azraq",
  canonDigest: "cfd0519a9e2f1d4a190a84ea7f83709b",
  annotations: 50_083,
  annotatedVerses: 6_136,
  rules: 31,
  /** Covering ranges beyond the first, over all codepoints; why order matters. */
  overlappingCodepoints: 4_041,
  ishmam: 4,
  license: "MIT",
  licenseUrl: "https://github.com/QUD-Technologies/quranic-phonemizer/blob/main/LICENSE",
};
const LAYOUT = {
  url: "https://fonts.qurancomplex.gov.sa/files/fonts/warsh-2.1.zip",
  sha256: "45ee1b4f531060aeaca63e426f8ed3fcb8bcc991b0a0ea788d29bbb557b2e5f5",
  bytes: 887_806,
  member: "UthmanicWarsh V21.docx",
  memberSha256: "647c7b737fdcde4dff854e6d6b8eebabe4c8c8adb96f3a289f4b0ea2a51c59d8",
  pages: 604,
  lineRecords: 9_046,
  textLines: 8_819,
  surahHeaders: 114,
  bismillahLines: 113,
  license: "KFGQPC EULA - free use and unmodified distribution",
  licenseUrl: "https://fonts.qurancomplex.gov.sa",
};

const sha256 = (buffer: Buffer | string): string =>
  createHash("sha256").update(buffer).digest("hex");
function fail(message: string): never {
  throw new Error(message);
}

function readPinned(path: string, pin: { sha256: string; bytes?: number }): Buffer {
  if (!existsSync(path)) fail(`missing ${path}; fetch the pinned source first`);
  const buffer = readFileSync(path);
  const digest = sha256(buffer);
  if (digest !== pin.sha256) fail(`${path}: expected ${pin.sha256}, got ${digest}`);
  if (pin.bytes !== undefined && buffer.length !== pin.bytes) {
    fail(`${path}: expected ${pin.bytes} bytes, got ${buffer.length}`);
  }
  return buffer;
}

// --- QUD word corpus: one record per word, keyed "<surah>:<ayah>:<word>"
type CorpusWord = { id: number | string; surah: string; ayah: string; text: string };

const textBuffer = readPinned(join(SOURCES, "warsh-text.json"), TEXT);
const corpus = JSON.parse(textBuffer.toString("utf8")) as Record<string, CorpusWord>;
const recordsByAyah = new Map<string, { id: number; text: string }[]>();
const codepoints = new Set<number>();

for (const record of Object.values(corpus)) {
  const surah = Number(record.surah);
  const ayah = Number(record.ayah);
  if (!Number.isInteger(surah) || !Number.isInteger(ayah) || !record.text) {
    fail(`warsh corpus: bad word record ${JSON.stringify(record)}`);
  }
  if (record.text.includes(" ")) fail(`warsh corpus: word text contains a space: ${record.text}`);
  const key = `${surah}:${ayah}`;
  const words = recordsByAyah.get(key) ?? [];
  words.push({ id: Number(record.id), text: record.text });
  recordsByAyah.set(key, words);
  for (const character of Array.from(record.text)) codepoints.add(character.codePointAt(0)!);
}

if (recordsByAyah.size !== TEXT.ayahs) fail(`expected ${TEXT.ayahs} ayahs, got ${recordsByAyah.size}`);
const wordCount = [...recordsByAyah.values()].reduce((total, words) => total + words.length, 0);
if (wordCount !== TEXT.words) fail(`expected ${TEXT.words} words, got ${wordCount}`);
if (codepoints.size !== TEXT.codepoints) {
  fail(`expected ${TEXT.codepoints} codepoints, got ${codepoints.size}`);
}

// Words inside an ayah follow their global corpus id ascending.
const ayahWords = new Map<string, string[]>();
for (const [key, entries] of recordsByAyah) {
  entries.sort((a, b) => a.id - b.id);
  ayahWords.set(key, entries.map((entry) => entry.text));
}

// QF-style global verse id (1..6214 in mushaf order) for line metadata.
const verseIds = new Map<string, number>();
{
  let next = 1;
  for (let surah = 1; surah <= 114; surah++) {
    const ayahs = [...ayahWords.keys()]
      .filter((key) => Number(key.split(":")[0]) === surah)
      .map((key) => Number(key.split(":")[1]))
      .sort((a, b) => a - b);
    for (const ayah of ayahs) verseIds.set(`${surah}:${ayah}`, next++);
  }
  if (verseIds.size !== TEXT.ayahs) fail(`verse ids: ${verseIds.size}`);
}

// --- QUD ahkam: offsets into each ayah's corpus text
const ahkamBuffer = Buffer.from(
  readFileSync(join(SOURCES, "warsh-tajweed.json")).toString("utf8").replace(/\r\n/g, "\n"),
  "utf8",
);
const ahkamDigest = sha256(ahkamBuffer);
if (ahkamDigest !== AHKAM.sha256) {
  fail(`warsh-tajweed.json: expected ${AHKAM.sha256} (LF-normalised), got ${ahkamDigest}`);
}
const ahkam = JSON.parse(ahkamBuffer.toString("utf8")) as {
  phonemizer: string;
  tariq: string;
  canonDigest: string;
  textSha256: string;
  rules: string[];
  totals: { annotatedVerses: number; annotations: number; blocked: number; ruleCounts: Record<string, number> };
  blocked: unknown[];
  verses: { surah: number; ayah: number; annotations: [string, number, number][] }[];
};

if (ahkam.phonemizer !== AHKAM.phonemizer) fail(`ahkam phonemizer ${ahkam.phonemizer}`);
if (ahkam.tariq !== AHKAM.tariq) fail(`ahkam tariq ${ahkam.tariq}`);
if (ahkam.canonDigest !== AHKAM.canonDigest) fail(`ahkam canonDigest ${ahkam.canonDigest}`);
if (ahkam.textSha256 !== TEXT.sha256) fail(`ahkam textSha256 ${ahkam.textSha256}`);
if (ahkam.rules.length !== AHKAM.rules) fail(`ahkam rules ${ahkam.rules.length}`);
if (ahkam.blocked.length !== 0) fail(`ahkam has ${ahkam.blocked.length} blocked verses`);
if (ahkam.totals.annotations !== AHKAM.annotations) fail(`ahkam annotations ${ahkam.totals.annotations}`);
if (ahkam.totals.annotatedVerses !== AHKAM.annotatedVerses) {
  fail(`ahkam annotated verses ${ahkam.totals.annotatedVerses}`);
}
if (ahkam.verses.length !== TEXT.ayahs) fail(`ahkam verses ${ahkam.verses.length}`);
const knownRules = new Set(ahkam.rules);

/** Word spans inside an ayah's text, and its codepoints covered more than once. */
function projectAyah(text: string): { spans: [number, number][]; overlaps: number } {
  const spans: [number, number][] = [];
  let start = -1;
  for (let i = 0; i <= text.length; i++) {
    const space = i === text.length || text[i] === " ";
    if (!space && start === -1) start = i;
    else if (space && start !== -1) {
      spans.push([start, i]);
      start = -1;
    }
  }
  return { spans, overlaps: 0 };
}

type Range = [number, number, string];
const tajweedByWord = new Map<string, Range[]>();
let annotationCount = 0;
let overlappingCodepoints = 0;

for (const verse of ahkam.verses) {
  const key = `${verse.surah}:${verse.ayah}`;
  const words = ayahWords.get(key);
  if (!words) fail(`ahkam names an ayah the corpus does not have: ${key}`);
  const text = words.join(" ");
  const { spans } = projectAyah(text);
  if (spans.length !== words.length) {
    fail(`${key}: ${spans.length} spans for ${words.length} words`);
  }

  const depth = new Uint8Array(text.length);
  for (const [rule, start, end] of verse.annotations) {
    if (!knownRules.has(rule)) fail(`${key}: unexpected ahkam rule ${rule}`);
    if (!Number.isInteger(start) || !Number.isInteger(end)) fail(`${key}: non-integer range`);
    if (start < 0 || end <= start || end > text.length) {
      fail(`${key}: out-of-range ahkam [${start}, ${end}) for len=${text.length}`);
    }
    annotationCount++;
    for (let i = start; i < end; i++) {
      // Count each covering range beyond the first: 4,041 for this corpus.
      if (depth[i] > 0) overlappingCodepoints++;
      depth[i]++;
    }
    for (const [index, [from, to]] of spans.entries()) {
      const left = Math.max(start, from);
      const right = Math.min(end, to);
      if (right <= left) continue;
      const ref = `${key}:${index + 1}`;
      const ranges = tajweedByWord.get(ref) ?? [];
      ranges.push([left - from, right - from, rule]);
      tajweedByWord.set(ref, ranges);
    }
  }
}

if (annotationCount !== AHKAM.annotations) {
  fail(`expected ${AHKAM.annotations} ahkam annotations, got ${annotationCount}`);
}
if (overlappingCodepoints !== AHKAM.overlappingCodepoints) {
  fail(`expected ${AHKAM.overlappingCodepoints} overlapping codepoints, got ${overlappingCodepoints}`);
}
const ishmam = ahkam.totals.ruleCounts.ishmam ?? 0;
if (ishmam !== AHKAM.ishmam) fail(`expected ${AHKAM.ishmam} ishmam marks, got ${ishmam}`);

for (const [ref, ranges] of tajweedByWord) {
  ranges.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2].localeCompare(b[2]));
  tajweedByWord.set(ref, ranges);
}

// --- KFGQPC printed layout: breaks only, never text
const zip = readPinned(join(SCRATCH, "warsh-2.1.zip"), LAYOUT);
const docx = unzipEntry(zip, LAYOUT.member);
if (sha256(docx) !== LAYOUT.memberSha256) {
  fail(`${LAYOUT.member}: expected ${LAYOUT.memberSha256}, got ${sha256(docx)}`);
}
const xml = unzipEntry(docx, "word/document.xml").toString("utf8");

const decodeXml = (value: string): string =>
  value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");

const PARAGRAPH = /<w:p(?=[\s>])[^>]*>([\s\S]*?)<\/w:p>/g;
const RUN_PART = /<w:t(?=[\s>])[^>]*>([^<]*)<\/w:t>|<w:br(?=[\s/>])([^>]*)\/?>/g;
const ARABIC_DIGITS = /[\u0660-\u0669]/u;
const SURAH_HEADER = "\u0633\u064F\u0648\u0631\u064E\u0629\u064F"; // سُورَةُ
const BISMILLAH = "\u0628\u0650\u0633\u0652\u0645\u0650"; // بِسْمِ

type RowKind = "header" | "bismillah" | "text";
type Row = { kind: RowKind; surah: number; text: string };
type RawPage = Row[];

function readPages(source: string): RawPage[] {
  const pages: RawPage[] = [[]];
  let surah = 0;

  for (const [, inner] of source.matchAll(PARAGRAPH)) {
    const parts = [...inner.matchAll(RUN_PART)];
    const full = parts.map(([, text]) => (text == null ? "" : decodeXml(text))).join("").trim();
    const isHeader = full.startsWith(SURAH_HEADER);
    const isBismillah =
      full.startsWith(BISMILLAH) && full.split(/\s+/u).length <= 5 && !ARABIC_DIGITS.test(full);
    const kind: RowKind = isHeader ? "header" : isBismillah ? "bismillah" : "text";
    if (isHeader) surah++;

    let buffer = "";
    const flush = (): void => {
      const text = buffer.trim();
      if (text) pages[pages.length - 1].push({ kind, surah, text });
      buffer = "";
    };

    for (const [, text, brAttributes] of parts) {
      if (text != null) buffer += decodeXml(text);
      else if (/w:type="page"/.test(brAttributes)) {
        flush();
        pages.push([]);
      } else flush();
    }
    flush();
  }

  return pages;
}

const rawPages = readPages(xml);
if (rawPages.length !== LAYOUT.pages) {
  fail(`layout: expected ${LAYOUT.pages} pages, got ${rawPages.length}`);
}
rawPages.forEach((rows, index) => {
  const expected = index < 2 ? 8 : 15;
  if (rows.length !== expected) fail(`page ${index + 1}: ${rows.length} rows, expected ${expected}`);
});

const counts = { header: 0, bismillah: 0, text: 0 };
for (const rows of rawPages) for (const row of rows) counts[row.kind]++;
if (counts.header !== LAYOUT.surahHeaders) fail(`layout headers ${counts.header}`);
if (counts.bismillah !== LAYOUT.bismillahLines) fail(`layout bismillah lines ${counts.bismillah}`);
if (counts.text !== LAYOUT.textLines) fail(`layout text lines ${counts.text}`);
const lineRecords = counts.header + counts.bismillah + counts.text;
if (lineRecords !== LAYOUT.lineRecords) fail(`layout line records ${lineRecords}`);

// Warsh 1:1 is not the basmala, so the corpus cannot supply it. The printed
// mushaf can: every basmala row is the same four words, apart from a trailing
// waqf sign the renderer does not want.
const BASMALA = (() => {
  const texts = new Set<string>();
  for (const rows of rawPages) {
    for (const row of rows) {
      if (row.kind !== "bismillah") continue;
      texts.add(row.text.trim().replace(/[\u06D6-\u06ED]+$/u, "").trim());
    }
  }
  if (texts.size !== 1) fail(`layout: ${texts.size} basmala variants`);
  const tokens = [...texts][0].split(/\s+/u);
  if (tokens.length !== 4) fail(`basmala: ${tokens.length} words`);
  return tokens;
})();

// --- tokens -> [surah, ayah, ordinal]
const digitsOf = (value: string): number =>
  Number([...value].map((digit) => "\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669".indexOf(digit)).join(""));
const ORNAMENT = /^[\u06DE\u06E9]+$/u;
const MARKER = /^[\u0660-\u0669]+$/u;
const TRAILING_MARKER = /^(.+?)([\u0660-\u0669]+)$/u;

type Ref = { surah: number; ayah: number; ordinal: number; markerText?: string };
type LineRefs = { lineNumber: number; kind: RowKind; surah: number; refs: Ref[] };

const lineRefs: LineRefs[] = [];
const ordinalsByAyah = new Map<string, number[]>();
const markersByAyah = new Map<string, number>();
const docxLetters = new Map<string, string[]>();
let currentSurah = 0;
let ayah = 1;
let ordinal = 0;

for (const [pageIndex, rows] of rawPages.entries()) {
  const page = pageIndex + 1;
  for (const [rowIndex, row] of rows.entries()) {
    const lineNumber = rowIndex + 1;
    if (row.kind !== "text") {
      lineRefs.push({ lineNumber, kind: row.kind, surah: row.surah, refs: [] });
      continue;
    }
    if (row.surah !== currentSurah) {
      currentSurah = row.surah;
      ayah = 1;
      ordinal = 0;
    }

    const refs: Ref[] = [];
    // A printed line can carry the end of one ayah and the start of the next,
    // so the ayah key is read at every token, never once per line.
    const keyNow = (): string => `${row.surah}:${ayah}`;
    const addWord = (text: string): void => {
      ordinal++;
      refs.push({ surah: row.surah, ayah, ordinal });
      const key = keyNow();
      const list = ordinalsByAyah.get(key) ?? [];
      list.push(ordinal);
      ordinalsByAyah.set(key, list);
      const letters = docxLetters.get(key) ?? [];
      letters.push(text);
      docxLetters.set(key, letters);
    };
    const addMarker = (markerText: string): void => {
      const key = keyNow();
      refs.push({ surah: row.surah, ayah, ordinal: 0, markerText });
      markersByAyah.set(key, (markersByAyah.get(key) ?? 0) + 1);
      ayah++;
      ordinal = 0;
    };

    for (const token of row.text.split(/\s+/u)) {
      if (!token || ORNAMENT.test(token)) continue;
      const expected = `${row.surah}:${ayah}`;
      if (MARKER.test(token)) {
        const number = digitsOf(token);
        if (number !== ayah) fail(`${page}:${lineNumber}: marker ${number}, expected ${expected}`);
        addMarker(token);
        continue;
      }
      const trailing = TRAILING_MARKER.exec(token);
      if (trailing) {
        const [, word, number] = trailing;
        if (!ORNAMENT.test(word)) addWord(word);
        const value = digitsOf(number);
        if (value !== ayah) fail(`${page}:${lineNumber}: marker ${value}, expected ${expected}`);
        addMarker(number);
        continue;
      }
      addWord(token);
    }

    if (refs.length === 0) fail(`${page}:${lineNumber}: empty printed line`);
    lineRefs.push({ lineNumber, kind: "text", surah: row.surah, refs });
  }
}

// --- corpus <-> layout cross-check, before any page is emitted
const letters = (value: string): string =>
  value.replace(/[^\u0621-\u063A\u0641-\u064A\u0671\u06D2]/gu, "");

if (lineRefs.length !== LAYOUT.lineRecords) fail(`line refs ${lineRefs.length}`);
const textLineCount = lineRefs.filter((line) => line.kind === "text").length;
if (textLineCount !== LAYOUT.textLines) fail(`text lines ${textLineCount}`);

let layoutWords = 0;
let layoutMarkers = 0;
for (const line of lineRefs) {
  const surahs = new Set(line.refs.map((ref) => ref.surah));
  if (surahs.size > 1) fail(`line ${line.lineNumber} mixes surahs ${[...surahs]}`);
  for (const ref of line.refs) {
    if (ref.ordinal === 0) layoutMarkers++;
    else layoutWords++;
  }
}
if (layoutWords !== TEXT.words) fail(`layout words ${layoutWords}`);
if (layoutMarkers !== TEXT.ayahs) fail(`layout markers ${layoutMarkers}`);

for (const [key, words] of ayahWords) {
  const ordinals = ordinalsByAyah.get(key);
  if (!ordinals) fail(`${key}: missing from the layout`);
  if (ordinals.length !== words.length) {
    fail(`${key}: ${ordinals.length} layout words, ${words.length} corpus words`);
  }
  for (const [index, value] of ordinals.entries()) {
    if (value !== index + 1) fail(`${key}: ordinal ${value} at position ${index + 1}`);
  }
  if (markersByAyah.get(key) !== 1) fail(`${key}: ${markersByAyah.get(key)} markers`);
  const fromDocx = letters((docxLetters.get(key) ?? []).join(" "));
  const fromCorpus = letters(words.join(" "));
  if (fromDocx !== fromCorpus) fail(`${key}: letters differ from the corpus`);
}

// --- pages
type OutWord = {
  id: number;
  position: number;
  text: string;
  pageNumber: number;
  charType: "word" | "end";
  surah: number;
  verse: number;
  tajweed?: Range[];
};
type OutLine = {
  lineNumber: number;
  words: OutWord[];
  isCentered?: boolean;
  lineType: RowKind;
  metadata: { verseId?: number; verseKey?: string; chapterId: number };
  surahNumber?: number;
};
type OutPage = { pageNumber: number; lines: OutLine[]; isVerticallyCentered: boolean };

const pages: OutPage[] = [];
let wordId = 0;
let cursor = 0;

for (const [pageIndex, rows] of rawPages.entries()) {
  const pageNumber = pageIndex + 1;
  const lines: OutLine[] = [];

  for (const [rowIndex, row] of rows.entries()) {
    const line = lineRefs[cursor++];
    if (!line || line.lineNumber !== rowIndex + 1) fail(`page ${pageNumber}: line drift`);

    if (row.kind === "header") {
      lines.push({
        lineNumber: line.lineNumber,
        words: [],
        isCentered: true,
        lineType: "header",
        metadata: { chapterId: row.surah },
        surahNumber: row.surah,
      });
      continue;
    }
    if (row.kind === "bismillah") {
      // The corpus carries no basmala, so the line is a printed marker only:
      // the view draws it from Al-Fatiha's own words in this pack.
      lines.push({
        lineNumber: line.lineNumber,
        words: [],
        isCentered: true,
        lineType: "bismillah",
        metadata: { chapterId: row.surah },
      });
      continue;
    }

    const words: OutWord[] = line.refs.map((ref) => {
      const key = `${ref.surah}:${ref.ayah}`;
      const ayahText = ayahWords.get(key);
      if (!ayahText) fail(`${key}: no corpus text`);
      if (ref.ordinal === 0) {
        return {
          id: ++wordId,
          position: ayahText.length + 1,
          text: ref.markerText ?? "",
          pageNumber,
          charType: "end",
          surah: ref.surah,
          verse: ref.ayah,
        };
      }
      const word: OutWord = {
        id: ++wordId,
        position: ref.ordinal,
        text: ayahText[ref.ordinal - 1],
        pageNumber,
        charType: "word",
        surah: ref.surah,
        verse: ref.ayah,
      };
      const ranges = tajweedByWord.get(`${key}:${ref.ordinal}`);
      if (ranges?.length) word.tajweed = ranges;
      return word;
    });

    const first = line.refs[0];
    lines.push({
      lineNumber: line.lineNumber,
      words,
      lineType: "text",
      metadata: {
        verseId: verseIds.get(`${first.surah}:${first.ayah}`),
        verseKey: `${first.surah}:${first.ayah}`,
        chapterId: first.surah,
      },
    });
  }

  pages.push({ pageNumber, lines, isVerticallyCentered: true });
}

// --- write
mkdirSync(PACK_DIR, { recursive: true });
writeFileSync(join(PACK_DIR, "pages.json"), JSON.stringify(pages));
writeFileSync(
  join(PACK_DIR, "bismillah.json"),
  JSON.stringify(
    {
      source: "printed-basmala",
      words: BASMALA.map((text, index) => ({
        id: -(index + 1),
        position: index + 1,
        text,
        pageNumber: 1,
        charType: "word",
        surah: 1,
        verse: 1,
      })),
    },
    null,
    2,
  ),
);
execFileSync("npx", ["tsx", "scripts/build-page-chunks.ts", PACK], {
  cwd: ROOT,
  stdio: "inherit",
  shell: true,
});

const manifest = JSON.parse(readFileSync(join(PACK_DIR, "manifest.json"), "utf8")) as {
  index: { sha256: string };
  pages: { path: string; sha256: string }[];
  totals: Record<string, number>;
};

writeFileSync(
  join(PACK_DIR, "provenance.json"),
  JSON.stringify(
    {
      pack: PACK,
      version: "1.0.0",
      generatedBy: "scripts/build-warsh-pack.ts",
      generatedAt: new Date().toISOString(),
      inputs: [
        {
          id: "text",
          layer: "text",
          url: TEXT.url,
          version: `QUD blob ${TEXT.blob}`,
          sha256: TEXT.sha256,
          bytes: textBuffer.length,
          words: TEXT.words,
          ayahs: TEXT.ayahs,
          codepoints: TEXT.codepoints,
          license: TEXT.license,
          licenseUrl: TEXT.licenseUrl,
        },
        {
          id: "ahkam",
          layer: "tajweed",
          url: AHKAM.url,
          version: `quranic-phonemizer ${AHKAM.phonemizer}, riwayah=warsh, tariq=${AHKAM.tariq}`,
          sha256: AHKAM.sha256,
          bytes: ahkamBuffer.length,
          phonemizer: AHKAM.phonemizer,
          tariq: AHKAM.tariq,
          canonDigest: AHKAM.canonDigest,
          annotations: AHKAM.annotations,
          annotatedVerses: AHKAM.annotatedVerses,
          rules: AHKAM.rules,
          overlappingCodepoints: AHKAM.overlappingCodepoints,
          wordRuns: [...tajweedByWord.values()].reduce((total, ranges) => total + ranges.length, 0),
          license: AHKAM.license,
          licenseUrl: AHKAM.licenseUrl,
        },
        {
          id: "layout",
          layer: "layout",
          url: LAYOUT.url,
          version: "warsh-2.1.zip",
          sha256: LAYOUT.sha256,
          bytes: zip.length,
          member: LAYOUT.member,
          memberSha256: LAYOUT.memberSha256,
          pages: LAYOUT.pages,
          lineRecords: LAYOUT.lineRecords,
          textLines: LAYOUT.textLines,
          surahHeaders: LAYOUT.surahHeaders,
          bismillahLines: LAYOUT.bismillahLines,
          license: LAYOUT.license,
          licenseUrl: LAYOUT.licenseUrl,
        },
      ],
      outputs: {
        "index.json": manifest.index.sha256,
        ...Object.fromEntries(manifest.pages.map(({ path, sha256: digest }) => [path, digest])),
      },
    },
    null,
    2,
  ) + "\n",
);

console.log(
  JSON.stringify(
    {
      pack: PACK,
      totals: manifest.totals,
      annotations: annotationCount,
      annotatedVerses: ahkam.totals.annotatedVerses,
      overlappingCodepoints,
      wordRuns: [...tajweedByWord.values()].reduce((total, ranges) => total + ranges.length, 0),
    },
    null,
    1,
  ),
);
