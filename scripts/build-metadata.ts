/**
 * Writes the committed surah metadata from local sources.
 *
 *   headers -> the 114 surah name lines in the King Fahd Hafs DOCX
 *   index   -> page spans and ayah counts from the shipped hafs-tanzil-604 pack
 *   static  -> nameSimple, nameComplex, revelationPlace and revelationOrder are
 *              committed facts carried from the previous set; juz.json is the
 *              committed 30-juz table. Nothing here touches the network.
 */
import { createHash } from "crypto";
import { existsSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import type { Surah } from "../src/core/types";
import { parseKfgqpcDocx } from "./kfgqpc-docx";

const ROOT = join(import.meta.dirname, "..");
const XML =
  process.env.KFGQPC_DOCX_XML ??
  process.env.TEMP + "/opencode/hafszip/docx/word/document.xml";
const INDEX = join(ROOT, "src/data/packs/text/hafs-tanzil-604/index.json");
const OUT = join(ROOT, "src/data/metadata/surahs.json");

const DOCX_PIN = {
  url: "https://fonts.qurancomplex.gov.sa/files/fonts/hafs-3.0.zip",
  sha256: "6e54d8811c82d586fadc1558fede6170954508ec2456db52fe545646d6515676",
  license: "King Fahd Complex EULA - printed text and layout",
};

const sha256 = (buffer: Buffer) => createHash("sha256").update(buffer).digest("hex");

/** Printed header -> display name: drop the سورة prefix, marks and tatweel. */
function displayName(header: string): string {
  return header
    .replace(/^\u0633\u064F\u0648\u0631\u064E\u0629\u064F\s*/, "")
    .replace(/\u0640/g, "")
    .normalize("NFC")
    .replace(/[\u0610-\u061A\u064B-\u0652\u0656-\u065F\u0670\u06D6-\u06ED]/g, "")
    .normalize("NFC")
    .trim();
}

if (!existsSync(XML)) {
  throw new Error("missing the extracted King Fahd DOCX; set KFGQPC_DOCX_XML");
}
const docx = parseKfgqpcDocx(readFileSync(XML, "utf8"));
const headers = docx.pages
  .flatMap((page) => page.lines)
  .filter((line) => line.kind === "header")
  .map((line) => line.text ?? "");
if (headers.length !== 114) throw new Error(`expected 114 headers, got ${headers.length}`);

const indexRaw = readFileSync(INDEX);
const index = JSON.parse(indexRaw.toString("utf8")) as {
  surahs: { surah: number; startPage: number; endPage: number; ayahCount: number }[];
};
if (index.surahs.length !== 114) {
  throw new Error(`expected 114 indexed surahs, got ${index.surahs.length}`);
}

const previous = JSON.parse(readFileSync(OUT, "utf8")) as Surah[];
const byId = new Map(previous.map((surah) => [surah.id, surah]));

const surahs: Surah[] = index.surahs.map((span) => {
  const old = byId.get(span.surah);
  if (!old) throw new Error(`no committed static fields for surah ${span.surah}`);
  const nameArabic = displayName(headers[span.surah - 1]);
  return {
    id: span.surah,
    nameSimple: old.nameSimple,
    nameComplex: old.nameComplex,
    nameArabic,
    versesCount: span.ayahCount,
    revelationPlace: old.revelationPlace,
    revelationOrder: old.revelationOrder,
    bismillahPre: span.surah !== 1 && span.surah !== 9,
    pages: [span.startPage, span.endPage],
    translatedName: { languageName: "arabic", name: `سورة ${nameArabic}` },
  };
});

writeFileSync(OUT, JSON.stringify(surahs, null, 2) + "\n");

const provenance = {
  pack: "metadata",
  generatedBy: "scripts/build-metadata.ts",
  inputs: [
    {
      id: "headers",
      layer: "layout",
      url: DOCX_PIN.url,
      sha256: DOCX_PIN.sha256,
      license: DOCX_PIN.license,
      notes: "the 114 surah header lines; nameArabic and translatedName come from here",
    },
    {
      id: "index",
      layer: "layout",
      path: "src/data/packs/text/hafs-tanzil-604/index.json",
      sha256: sha256(indexRaw),
      notes: "startPage, endPage and ayahCount per surah",
    },
  ],
  staticFields: ["nameSimple", "nameComplex", "revelationPlace", "revelationOrder"],
  note:
    "Page spans and ayah counts are derived from the shipped pack. nameSimple, " +
    "nameComplex, revelationPlace and revelationOrder are committed facts carried " +
    "from the previous metadata set, not fetched at build or run time. juz.json is " +
    "the committed 30-juz table. No API is consulted.",
};
writeFileSync(join(ROOT, "src/data/metadata/provenance.json"), JSON.stringify(provenance, null, 2) + "\n");

console.log(`Wrote ${surahs.length} surahs from the printed headers`);
