/**
 * Builds the printed-text Warsh pack.
 *
 * The Warsh print writes its ayah numbers as bare digit tokens, which segment
 * unreliably, so this pack takes coordinates from the committed QUD pack and
 * only replaces each word's characters with the printed ones. Both texts carry
 * 77,425 words in mushaf order, which is the assertion that makes the zip safe.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "fs";
import { join } from "path";
import { execFileSync } from "child_process";
import { createHash } from "crypto";
import { parseKfgqpcDocx } from "./kfgqpc-docx";

const ROOT = join(import.meta.dirname, "..");
const XML = process.env.TEMP + "/opencode/warshdocx/word/document.xml";
const SOURCE = join(ROOT, "src/data/packs/text/warsh-qud-604");
const PACK = "warsh-madani-print-604";
const OUT = join(ROOT, "src/data/packs/text", PACK);

const GRID = {
  url: "https://fonts.qurancomplex.gov.sa/files/fonts/warsh-2.1.zip",
  docxSha256: "647c7b737fdcde4dff854e6d6b8eebabe4c8c8adb96f3a289f4b0ea2a51c59d8",
  license: "King Fahd Complex EULA - printed text",
};

const fail = (m) => { throw new Error(m); };
if (!existsSync(XML)) fail("missing the extracted Warsh DOCX");

const docx = parseKfgqpcDocx(readFileSync(XML, "utf8"), { markers: "digits" });
// Warsh 1:1 has no basmala; the printed line supplies it (four words, all
// pages identical once the trailing waqf sign is dropped).
const BASMALA = (() => {
  const texts = new Set<string>();
  for (const page of docx.pages) {
    for (const line of page.lines) {
      if (line.kind !== "bismillah" || !line.text) continue;
      texts.add(line.text.trim().replace(/[\u06D6-\u06ED]+$/u, "").trim());
    }
  }
  if (texts.size !== 1) fail(`${texts.size} basmala variants`);
  const tokens = [...texts][0].split(/\s+/u);
  if (tokens.length !== 4) fail(`basmala: ${tokens.length} words`);
  return tokens;
})();
const printed = docx.pages
  .flatMap((p) => p.lines)
  .flatMap((l) => l.words)
  .filter((w) => w.kind === "word")
  .map((w) => w.text);

const pageFiles = readdirSync(join(SOURCE, "pages")).filter((f) => f.endsWith(".json")).sort();
const pages = pageFiles.map((f) => JSON.parse(readFileSync(join(SOURCE, "pages", f), "utf8")));

let index = 0;
let words = 0;
let ayahs = 0;
for (const page of pages) {
  for (const line of page.lines) {
    for (const word of line.words) {
      if (word.charType === "end") { ayahs++; continue; }
      const text = printed[index++];
      if (text === undefined) fail(`printed text ran out at page ${page.pageNumber}`);
      word.text = text;
      delete word.tajweed;
      words++;
    }
  }
}

if (printed.length !== words) fail(`printed ${printed.length} words against ${words} coordinates`);
if (words !== 77425) fail(`expected 77425 words, got ${words}`);
if (ayahs !== 6214) fail(`expected 6214 ayat, got ${ayahs}`);

console.log(JSON.stringify({ pages: pages.length, words, ayahs }, null, 1));
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, "pages.json"), JSON.stringify(pages));
writeFileSync(
  join(OUT, "bismillah.json"),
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
execFileSync("npx", ["tsx", "scripts/build-page-chunks.ts", PACK], { cwd: ROOT, stdio: "inherit", shell: true });
writeFileSync(join(OUT, "provenance.json"), JSON.stringify({
  pack: PACK,
  version: "1.0.0",
  generatedBy: "scripts/build-warsh-print-pack.ts",
  generatedAt: new Date().toISOString(),
  inputs: [
    { id: "text", layer: "text", url: GRID.url, sha256: GRID.docxSha256, license: GRID.license, notes: "printed DOCX text, zipped by mushaf word order onto the committed coordinates" },
    { id: "layout", layer: "layout", url: GRID.url, sha256: GRID.docxSha256, license: GRID.license, notes: "coordinates reused from warsh-qud-604" },
  ],
}, null, 2));
console.log("built", PACK);
