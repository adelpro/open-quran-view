/**
 * Builds the Warsh V30 pack: the rebuilt King Fahd Warsh text (warsh-3.0.zip),
 * on the same printed grid as warsh-qud-604, with the QUD ahkam ranges moved
 * onto the new characters.
 *
 * The grid is taken from the committed QUD pack rather than re-derived: the
 * V30 DOCX carries the same 604 pages and 77,425 words, but its line breaks do
 * not record the printed lines the way the V21 print does. Reusing the
 * coordinates keeps page, line and word positions identical to the edition
 * they replace, and isolates the change to the characters.
 *
 * Two ayat (27:20 and 36:21) split one word in two. Those are the only places
 * where the coordinate count grows by one; the split word's coordinates are
 * duplicated and the later positions shifted.
 *
 * Usage:
 *   tsx scripts/build-warsh-v30-pack.ts
 *
 * Inputs are pinned by SHA-256. The archive is looked for in the scratch
 * directory, then downloaded from the King Fahd Complex.
 */
import { createHash } from "crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "fs";
import { join } from "path";
import { execFileSync } from "child_process";
import type { Page, Word } from "../src/core/types";
import { alignAyah, baseLetter, type AhkamWord } from "./warsh-v30-align";
import { unzipEntry } from "./zip-entry";
import { parseKfgqpcDocx } from "./kfgqpc-docx";

const ROOT = join(import.meta.dirname, "..");
const PACK = "warsh-v30-604";
const OUT = join(ROOT, "src/data/packs/text", PACK);
/**
 * The V21 anchor pack: its grid becomes this pack's grid, and its per-word
 * ahkam ranges are what gets aligned onto the V30 characters. It is no longer
 * shipped (V30 replaced it), so a full rebuild needs it restored from history:
 *
 *   git archive <commit> src/data/packs/text/warsh-qud-604 | tar -x -C %TEMP%/warsh-anchor
 *   set WARSH_V21_ANCHOR=%TEMP%/warsh-anchor/src/data/packs/text/warsh-qud-604
 */
const SOURCE =
  process.env.WARSH_V21_ANCHOR ?? join(ROOT, "src/data/packs/text/warsh-qud-604");

if (!existsSync(join(SOURCE, "pages"))) {
  throw new Error(
    `warsh v30: the V21 anchor pack is missing at ${SOURCE}.\n` +
      "It is no longer shipped. Restore it from history and point WARSH_V21_ANCHOR at the copy:\n" +
      "  git archive <commit-before-the-migration> src/data/packs/text/warsh-qud-604 -o anchor.tar\n" +
      "  tar -xf anchor.tar -C <tmp>\n" +
      "  $env:WARSH_V21_ANCHOR = '<tmp>/src/data/packs/text/warsh-qud-604'\n" +
      "Then re-run this script.",
  );
}
const SCRATCH = join(process.env.TEMP ?? "", "opencode/warsh30");

const EDITION = {
  url: "https://fonts.qurancomplex.gov.sa/files/fonts/warsh-3.0.zip",
  sha256: "e5d46d18336b16eb8d8e3a2585ed5cb7fe9c91b9149a43d7b319069c43fb0777",
  bytes: 1_099_793,
  docx: "warsh-3.0/KFGQPC Warsh V30.docx",
  font: "warsh-3.0/KFGQPC Warsh V30.ttf",
  pages: 604,
  // The two split ayat add one word each, so V30 has 77,427 to V21's 77,425.
  words: 77_427,
  ayahs: 6_214,
  license: "King Fahd Complex EULA - use and unmodified distribution",
  licenseUrl: "https://fonts.qurancomplex.gov.sa",
};

const sha256 = (buffer: Buffer | string): string =>
  createHash("sha256").update(buffer).digest("hex");
const fail = (message: string): never => {
  throw new Error(message);
};

function readArchive(): Buffer {
  const path = join(SCRATCH, "warsh-3.0.zip");
  const archive = existsSync(path)
    ? readFileSync(path)
    : execFileSync("curl", ["-fsSL", EDITION.url]);
  const digest = sha256(archive);
  if (digest !== EDITION.sha256) {
    fail(`warsh-3.0.zip: expected ${EDITION.sha256}, got ${digest}`);
  }
  if (archive.length !== EDITION.bytes) {
    fail(`warsh-3.0.zip: expected ${EDITION.bytes} bytes, got ${archive.length}`);
  }
  return archive;
}

// --- the V30 words, ayah by ayah
const archive = readArchive();
const docx = unzipEntry(archive, EDITION.docx);
const xml = unzipEntry(docx, "word/document.xml").toString("utf8");
const parsed = parseKfgqpcDocx(xml, { markers: "06dd" });

const wordsByAyah = new Map<string, string[]>();
let basmala: string[] | undefined;
let parsedWords = 0;
for (const page of parsed.pages) {
  for (const line of page.lines) {
    if (line.kind === "bismillah" && line.text && !basmala) {
      const tokens = line.text.trim().replace(/[\u06D6-\u06ED]+$/u, "").trim().split(/\s+/u);
      if (tokens.length === 4) basmala = tokens;
    }
    for (const word of line.words) {
      if (word.kind !== "word") continue;
      const key = `${word.surah}:${word.ayah}`;
      const list = wordsByAyah.get(key) ?? [];
      list.push(word.text);
      wordsByAyah.set(key, list);
      parsedWords++;
    }
  }
}

if (parsed.pages.length !== EDITION.pages) fail(`V30 pages ${parsed.pages.length}`);
if (wordsByAyah.size !== EDITION.ayahs) fail(`V30 ayat ${wordsByAyah.size}`);
if (parsedWords !== EDITION.words) fail(`V30 words ${parsedWords}`);
if (!basmala) fail("V30: no four-word basmala line");

// --- the committed coordinates, with their ahkam ranges
const pageFiles = readdirSync(join(SOURCE, "pages"))
  .filter((file) => file.endsWith(".json"))
  .sort();
const pages = pageFiles.map((file) =>
  JSON.parse(readFileSync(join(SOURCE, "pages", file), "utf8")) as Page,
);

type Line = Page["lines"][number];
const coordinatesByAyah = new Map<string, Word[]>();
const lineOf = new Map<Word, Line>();
for (const page of pages) {
  for (const line of page.lines) {
    for (const word of line.words) {
      lineOf.set(word, line);
      if (word.charType !== "word") continue;
      const key = `${word.surah}:${word.verse}`;
      const list = coordinatesByAyah.get(key) ?? [];
      list.push(word);
      coordinatesByAyah.set(key, list);
    }
  }
}

// --- write the V30 characters and the projected ranges, splitting where V30 does
const skeleton = (text: string): string =>
  [...text]
    .map((ch) => baseLetter(ch.codePointAt(0)!))
    .filter((cp): cp is number => cp !== null)
    .map((cp) => String.fromCodePoint(cp))
    .join("");

/** Index of the V21 word that V30 splits in two. */
function splitIndex(v21: readonly string[], v30: readonly string[]): number {
  let left = 0;
  let right = 0;
  while (left < v21.length && right < v30.length) {
    if (skeleton(v21[left]) === skeleton(v30[right])) {
      left++;
      right++;
      continue;
    }
    if (`${skeleton(v30[right])}${skeleton(v30[right + 1] ?? "")}` === skeleton(v21[left])) {
      return left;
    }
    fail(`align: cannot place V30 word ${right} (${v30[right]}) against ${v21[left]}`);
  }
  fail("align: V30 ran out of words");
}

let inserted = 0;
let rangesWritten = 0;
const splits: { key: string; word: string }[] = [];

for (const [key, coordinates] of coordinatesByAyah) {
  const v30 = wordsByAyah.get(key);
  if (!v30) fail(`${key}: no V30 text`);
  const v21 = coordinates.map((word) => word.text);
  const ahkam: AhkamWord[] = coordinates.map((word) => ({
    text: word.text,
    ranges: (word.tajweed ?? []) as [number, number, string][],
  }));
  const projected = alignAyah(ahkam, v30);

  let target = coordinates;
  if (v30.length === coordinates.length + 1) {
    const at = splitIndex(v21, v30);
    const previous = coordinates[at];
    const line = lineOf.get(previous);
    if (!line) fail(`${key}: split word is on no line`);
    const clone: Word = { ...previous, id: -1, position: previous.position + 1 };
    line.words.splice(line.words.indexOf(previous) + 1, 0, clone);
    lineOf.set(clone, line);
    target = [...coordinates.slice(0, at + 1), clone, ...coordinates.slice(at + 1)];
    coordinatesByAyah.set(key, target);
    for (const word of target.slice(at + 1)) word.position += 1;
    inserted++;
    splits.push({ key, word: v21[at] });
  } else if (v30.length !== coordinates.length) {
    fail(`${key}: ${coordinates.length} coordinates against ${v30.length} V30 words`);
  }

  for (const [index, word] of target.entries()) {
    word.text = projected[index].text;
    delete word.tajweed;
    if (projected[index].ranges.length) {
      word.tajweed = projected[index].ranges;
      rangesWritten += projected[index].ranges.length;
    }
  }
}

// One id sequence across the book, after the injections.
let nextId = 0;
let words = 0;
let ayahs = 0;
for (const page of pages) {
  for (const line of page.lines) {
    for (const word of line.words) {
      word.id = ++nextId;
      if (word.charType === "word") words++;
      else ayahs++;
    }
  }
}

if (words !== EDITION.words) fail(`words ${words}, expected ${EDITION.words}`);
if (ayahs !== EDITION.ayahs) fail(`ayahs ${ayahs}`);

mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, "pages.json"), JSON.stringify(pages));
writeFileSync(
  join(OUT, "bismillah.json"),
  JSON.stringify(
    {
      source: "printed-basmala",
      words: basmala.map((text, index) => ({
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

const manifest = JSON.parse(readFileSync(join(OUT, "manifest.json"), "utf8")) as {
  index: { sha256: string };
  pages: { path: string; sha256: string }[];
};

writeFileSync(
  join(OUT, "provenance.json"),
  JSON.stringify(
    {
      pack: PACK,
      version: "1.0.0",
      generatedBy: "scripts/build-warsh-v30-pack.ts",
      generatedAt: new Date().toISOString(),
      inputs: [
        {
          id: "text",
          layer: "text",
          url: EDITION.url,
          version: `warsh-3.0.zip, member ${EDITION.docx}`,
          sha256: EDITION.sha256,
          bytes: archive.length,
          docxSha256: sha256(docx),
          words: EDITION.words,
          ayahs: EDITION.ayahs,
          license: EDITION.license,
          licenseUrl: EDITION.licenseUrl,
        },
        {
          id: "layout",
          layer: "layout",
          url: EDITION.url,
          sha256: EDITION.sha256,
          license: EDITION.license,
          notes: "coordinates reused from warsh-qud-604; the V30 line breaks do not record printed lines",
        },
        {
          id: "ahkam",
          layer: "tajweed",
          url: "https://github.com/QUD-Technologies/quranic-phonemizer",
          version: "3.0.5, riwayah=warsh, tariq=al-azraq",
          sha256: "52af8dd130d4ea90e6c2a4f34a1cc9cea6d826b93de008f291ddbdbc1a71846f",
          license: "MIT",
          licenseUrl: "https://github.com/QUD-Technologies/quranic-phonemizer/blob/main/LICENSE",
          notes: `re-projected from warsh-qud-604 by letter alignment; ${rangesWritten} ranges, ${inserted} split word(s)`,
        },
      ],
      outputs: {
        "index.json": manifest.index.sha256,
        ...Object.fromEntries(manifest.pages.map(({ path, sha256: digest }) => [path, digest])),
      },
      splits,
    },
    null,
    2,
  ) + "\n",
);

// --- the printed twin: the same characters without the ahkam layer
const PRINT = { pack: "warsh-v30-print-604", dir: join(ROOT, "src/data/packs/text/warsh-v30-print-604") };
const stripped = JSON.parse(JSON.stringify(pages)) as Page[];
for (const page of stripped) {
  for (const line of page.lines) {
    for (const word of line.words) delete word.tajweed;
  }
}
mkdirSync(PRINT.dir, { recursive: true });
writeFileSync(join(PRINT.dir, "pages.json"), JSON.stringify(stripped));
writeFileSync(
  join(PRINT.dir, "bismillah.json"),
  readFileSync(join(OUT, "bismillah.json")),
);
execFileSync("npx", ["tsx", "scripts/build-page-chunks.ts", PRINT.pack], {
  cwd: ROOT,
  stdio: "inherit",
  shell: true,
});

const printManifest = JSON.parse(readFileSync(join(PRINT.dir, "manifest.json"), "utf8")) as {
  index: { sha256: string };
  pages: { path: string; sha256: string }[];
};
writeFileSync(
  join(PRINT.dir, "provenance.json"),
  JSON.stringify(
    {
      pack: PRINT.pack,
      version: "1.0.0",
      generatedBy: "scripts/build-warsh-v30-pack.ts",
      generatedAt: new Date().toISOString(),
      inputs: [
        {
          id: "text",
          layer: "text",
          url: EDITION.url,
          sha256: EDITION.sha256,
          license: EDITION.license,
          notes: "the same characters as warsh-v30-604, with the ahkam layer removed",
        },
        {
          id: "layout",
          layer: "layout",
          url: EDITION.url,
          sha256: EDITION.sha256,
          license: EDITION.license,
          notes: "grid inherited with warsh-v30-604",
        },
      ],
      outputs: {
        "index.json": printManifest.index.sha256,
        ...Object.fromEntries(printManifest.pages.map(({ path, sha256: digest }) => [path, digest])),
      },
    },
    null,
    2,
  ) + "\n",
);

console.log(JSON.stringify({ pages: pages.length, words, ayahs, inserted, rangesWritten, splits }, null, 1));
