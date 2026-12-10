/**
 * Builds the Uthmani (Tanzil) Hafs pack: Tanzil characters, cpfair ahkam,
 * Quran Foundation printed-line grid.
 *
 * Text and ahkam come from the same string: cpfair's ranges are codepoint
 * offsets into the pinned Tanzil file, and every range is projected onto the
 * word span it falls in, so the renderer never aligns anything.
 */
import { createHash } from "crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "fs";
import { join } from "path";
import { execFileSync } from "child_process";

const ROOT = join(import.meta.dirname, "..");
const SRC = process.env.TEMP + "/opencode/cpack";
const PACK = "hafs-uthmani-604";
const PACK_DIR = join(ROOT, "src/data/packs/text", PACK);
const GRID_DIR = join(ROOT, "src/data/packs/text/hafs-madani-604-unicode/pages");

const TANZIL = {
  url: "https://github.com/cpfair/quran-tajweed/files/7281388/quran-uthmani.txt",
  sha256: "abe6447a5d29bb126383ba9120628060cf96dc9ef5b402a506fc251f6ed0b9a2",
  license: "CC-BY-3.0 with Tanzil terms",
  licenseUrl: "https://tanzil.net/download/",
};
const TAJWEED = {
  url: "https://cdn.jsdelivr.net/gh/cpfair/quran-tajweed@6689c33bf3d903d1ef75bef62a83750e0a5a7737/output/tajweed.hafs.uthmani-pause-sajdah.json",
  sha256: "151d616ad37a4cc21a80f20d5e1104c5b408375107ddd4d71247dea4c05ebf67",
  license: "unverified - no licence file upstream; included by project decision 2026-12-12",
  licenseUrl: "https://github.com/cpfair/quran-tajweed",
};
const LAYOUT = {
  url: "https://apis.quran.foundation/content/api/v4/verses/by_page/{page}",
  sha256: "n/a - grid reused from the committed hafs-madani-604-unicode pack",
  license: "Quran Foundation content terms - unverified",
  licenseUrl: "https://quran.foundation",
};

const sha256 = (b) => createHash("sha256").update(b).digest("hex");
const fail = (m) => { throw new Error(m); };

function readPinned(path, pin) {
  if (!existsSync(path)) fail(`missing ${path}; fetch the pinned source first`);
  const buffer = readFileSync(path);
  const digest = sha256(buffer);
  if (digest !== pin.sha256) fail(`${path}: expected ${pin.sha256}, got ${digest}`);
  return buffer;
}

// --- Tanzil text: "surah|ayah|text"
const tanzilRaw = readPinned(SRC + "/quran-uthmani.txt", TANZIL).toString("utf8").replace(/^\uFEFF/, "");
const ayahText = new Map();
for (const line of tanzilRaw.split(/\r?\n/)) {
  if (!line.trim()) continue;
  const parts = line.split("|");
  if (parts.length < 3) continue;
  const [s, a, ...rest] = parts;
  const key = `${Number(s)}:${Number(a)}`;
  if (ayahText.has(key)) continue;
  ayahText.set(key, rest.join("|"));
}
if (ayahText.size !== 6236) fail(`expected 6236 ayahs, parsed ${ayahText.size}`);

// --- cpfair annotations: offsets into the same Tanzil text
const annotations = new Map();
for (const record of JSON.parse(readPinned(SRC + "/tajweed.json", TAJWEED).toString("utf8"))) {
  annotations.set(`${record.surah}:${record.ayah}`, record.annotations ?? []);
}

const stripMarks = (s) => s.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "");
const norm = (s) => stripMarks(s).replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/ءا/g, "ا").replace(/[^\u0621-\u064A]/g, "");
const BASMALA = ["بسم", "الله", "الرحمن", "الرحيم"];

/** Word spans on the raw ayah text, plus how many leading words are basmala. */
function spansOf(text, surah, ayah) {
  const spans = [];
  let start = -1;
  for (let i = 0; i <= text.length; i++) {
    const space = i === text.length || text[i] === " ";
    if (!space && start === -1) start = i;
    else if (space && start !== -1) { spans.push([start, i]); start = -1; }
  }
  let b = 0;
  if (ayah === 1 && surah !== 1 && surah !== 9 && spans.length >= 4) {
    const head = spans.slice(0, 4).map(([s, e]) => norm(text.slice(s, e)));
    if (head.join("") === BASMALA.join("")) b = 4;
  }
  return { spans, b };
}

/** QF merges Tanzil words 3 and 4 of 37:130 into one printed box. */
const MERGED = new Map([["37:130:3", 1]]);

const grid = [];
for (const f of readdirSync(GRID_DIR).filter((x) => x.endsWith(".json")).sort()) {
  grid.push(JSON.parse(readFileSync(join(GRID_DIR, f), "utf8")));
}

let words = 0, runs = 0, merged = 0;
const pages = [];
for (const page of grid) {
  const outLines = [];
  for (const line of page.lines) {
    const outWords = [];
    for (const word of line.words) {
      if (word.charType !== "word") { outWords.push({ ...word }); continue; }
      const key = `${word.surah}:${word.verse}`;
      const raw = ayahText.get(key);
      if (!raw) fail(`no Tanzil text for ${key}`);
      const { spans, b } = spansOf(raw, word.surah, word.verse);
      const index = b + word.position - 1;
      const mergeKey = `${key}:${word.position}`;
      const spanStart = spans[index]?.[0];
      if (spanStart === undefined) fail(`${key}: no Tanzil word at ordinal ${index + 1}`);
      let spanEnd = spans[index][1];
      if (MERGED.has(mergeKey)) {
        const extra = MERGED.get(mergeKey);
        spanEnd = spans[index + extra][1];
        merged++;
      }
      const text = raw.slice(spanStart, spanEnd);
      const local = [];
      for (const { rule, start, end } of annotations.get(key) ?? []) {
        const from = Math.max(start, spanStart), to = Math.min(end, spanEnd);
        if (to <= from) continue;
        local.push([from - spanStart, to - spanStart, rule]);
      }
      local.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
      outWords.push({ ...word, text, ...(local.length ? { tajweed: local } : {}) });
      words++;
      runs += local.length;
    }
    outLines.push({ ...line, words: outWords });
  }
  pages.push({ ...page, lines: outLines });
}

if (pages.length !== 604) fail(`expected 604 pages, got ${pages.length}`);

mkdirSync(PACK_DIR, { recursive: true });
writeFileSync(join(PACK_DIR, "pages.json"), JSON.stringify(pages));
execFileSync("npx", ["tsx", "scripts/build-page-chunks.ts", PACK], { cwd: ROOT, stdio: "inherit", shell: true });
writeFileSync(join(PACK_DIR, "provenance.json"), JSON.stringify({
  pack: PACK,
  version: "1.0.0",
  generatedBy: "scripts/build-uthmani-pack.ts",
  generatedAt: new Date().toISOString(),
  inputs: [
    { id: "text", layer: "text", url: TANZIL.url, sha256: TANZIL.sha256, bytes: readFileSync(SRC + "/quran-uthmani.txt").length, license: TANZIL.license, licenseUrl: TANZIL.licenseUrl },
    { id: "ahkam", layer: "tajweed", url: TAJWEED.url, sha256: TAJWEED.sha256, bytes: readFileSync(SRC + "/tajweed.json").length, license: TAJWEED.license, licenseUrl: TAJWEED.licenseUrl },
    { id: "layout", layer: "layout", url: LAYOUT.url, sha256: LAYOUT.sha256, license: LAYOUT.license, licenseUrl: LAYOUT.licenseUrl },
  ],
}, null, 2));
const manifest = JSON.parse(readFileSync(join(PACK_DIR, "manifest.json"), "utf8"));
const prov = JSON.parse(readFileSync(join(PACK_DIR, "provenance.json"), "utf8"));
prov.outputs = { "index.json": manifest.index?.sha256, ...Object.fromEntries(Object.entries(manifest.pages?.files ?? {}).slice(0, 3)) };
writeFileSync(join(PACK_DIR, "provenance.json"), JSON.stringify(prov, null, 2));
console.log(JSON.stringify({ pages: pages.length, words, runs, merged, totals: manifest.totals }, null, 1));
