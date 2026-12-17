// Splits each committed `pages.json` into one file per page and writes the
// pack's `index.json` and `manifest.json`.
//
// Why: a 22 MB pages.json is fetched whole before the first page renders, and
// jsDelivr rejects any single file over 20 MB. One ~2 KB (gzip) chunk per page
// makes the first paint cost one page, and makes the pack publishable on any
// static host.
//
// Usage:
//   tsx scripts/build-page-chunks.ts            # convert every pack, verify, remove pages.json
//   tsx scripts/build-page-chunks.ts --check    # recompute hashes, write nothing
//   tsx scripts/build-page-chunks.ts --keep     # convert but keep pages.json
//   tsx scripts/build-page-chunks.ts --sources  # refresh manifest sources and publication settings
//   tsx scripts/build-page-chunks.ts hafs-madani-604  # one pack only
//
// Output layout (per text pack):
//   src/data/packs/text/<packId>/
//     manifest.json      pack id, totals, per-file sha256, sources
//     index.json         pageCount + verse -> page lookup + surah page spans
//     pages/001.json ... pages/604.json
//
// It also regenerates docs/data-sources.md from scripts/pack-sources.ts so the
// prose cannot drift from the committed manifests.

import { createHash } from "crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "fs";
import { join } from "path";
import { fileURLToPath } from "url";
import type { Page } from "../src/core/types";
import type {
  PackFile,
  PackIndex,
  PackManifest,
  PackSurahRange,
  PackTotals,
} from "../src/core/packs";
import { listLayouts } from "../src/registry/layouts";
import { computeTotals } from "./pack-totals";
import { PACK_SOURCES } from "./pack-sources";
import { assertTextPackTotals } from "./text-pack-totals";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const TEXT_PACKS_DIR = join(ROOT, "src/data/packs/text");
import { renderSourcesDoc } from "./data-sources-doc";

const DOCS_OUT = join(ROOT, "docs/data-sources.md");

const args = process.argv.slice(2);
const docsOnly = args.includes("--docs-only");
const checkOnly = args.includes("--check");
const keepSource = args.includes("--keep");
// Refresh pack identity and sources in existing manifests (no pages.json needed).
const refreshSources = args.includes("--sources");
const only = args.filter((arg) => !arg.startsWith("--"));

const sha256 = (buffer: Buffer | string) =>
  createHash("sha256").update(buffer).digest("hex");

const chunkPath = (page: number) => `pages/${String(page).padStart(3, "0")}.json`;

function buildIndex(pages: Page[]): PackIndex {
  const versePages: Record<string, number> = {};
  const ayahEndPages: Record<string, number> = {};
  const surahs = new Map<number, PackSurahRange>();

  for (const page of pages) {
    for (const line of page.lines) {
      for (const word of line.words) {
        const key = `${word.surah}:${word.verse}`;
        if (versePages[key] === undefined) versePages[key] = page.pageNumber;
        if (word.charType === "end") ayahEndPages[key] = page.pageNumber;

        const range = surahs.get(word.surah);
        if (!range) {
          surahs.set(word.surah, {
            surah: word.surah,
            startPage: page.pageNumber,
            endPage: page.pageNumber,
            ayahCount: word.charType === "end" ? 1 : 0,
          });
        } else {
          range.endPage = page.pageNumber;
          if (word.charType === "end") range.ayahCount++;
        }
      }
    }
  }

  return {
    pageCount: pages.length,
    ayahCount: Object.keys(versePages).length,
    versePages,
    ayahEndPages,
    surahs: [...surahs.values()].sort((a, b) => a.surah - b.surah),
  };
}

function validate(packId: string, pages: Page[]): void {
  if (!Array.isArray(pages) || pages.length === 0) {
    throw new Error(`${packId}: pages.json is not a non-empty array`);
  }
  pages.forEach((page, index) => {
    if (page.pageNumber !== index + 1) {
      throw new Error(
        `${packId}: page ${index + 1} has pageNumber ${page.pageNumber}`,
      );
    }
    if (!Array.isArray(page.lines) || page.lines.length === 0) {
      throw new Error(`${packId}: page ${page.pageNumber} has no lines`);
    }
  });

  assertTextPackTotals(packId, computeTotals(pages));
}

function fileRecord(path: string, buffer: Buffer | string): PackFile {
  return { path, sha256: sha256(buffer), bytes: Buffer.byteLength(buffer) };
}

function buildPack(packId: string): void {
  const dir = join(TEXT_PACKS_DIR, packId);
  const sourcePath = join(dir, "pages.json");
  const manifestPath = join(dir, "manifest.json");
  const indexPath = join(dir, "index.json");
  const pagesOut = join(dir, "pages");
  const provenance = PACK_SOURCES[packId];

  if (refreshSources && !checkOnly) {
    refreshManifestSources(packId, manifestPath);
    return;
  }
  if (!existsSync(sourcePath)) {
    if (existsSync(manifestPath)) {
      verifyPack(packId, dir);
      return;
    }
    throw new Error(
      `${packId}: neither pages.json nor manifest.json exists in ${dir}`,
    );
  }

  const raw = readFileSync(sourcePath);
  const pages = JSON.parse(raw.toString("utf8")) as Page[];
  validate(packId, pages);

  const totals = computeTotals(pages);
  const chunks: (PackFile & { page: number })[] = [];

  if (!checkOnly) mkdirSync(pagesOut, { recursive: true });
  for (const page of pages) {
    const path = chunkPath(page.pageNumber);
    const buffer = Buffer.from(JSON.stringify(page));
    chunks.push({ page: page.pageNumber, ...fileRecord(path, buffer) });
    if (!checkOnly) writeFileSync(join(dir, path), buffer);
  }

  const indexBuffer = Buffer.from(JSON.stringify(buildIndex(pages)));
  const manifest: PackManifest = {
    pack: packId,
    version: "1.0.0",
    public: provenance?.public ?? true,
    format: 1,
    generatedAt: new Date().toISOString(),
    totals,
    index: fileRecord("index.json", indexBuffer),
    pages: chunks,
    sources: provenance?.sources ?? [],
  };
  const manifestBuffer = Buffer.from(JSON.stringify(manifest, null, 2));

  if (checkOnly) {
    const existing = verifyPack(packId, dir);
    if (existing.index.sha256 !== manifest.index.sha256) {
      throw new Error(`${packId}: index.json is stale`);
    }
    for (const [i, chunk] of chunks.entries()) {
      if (existing.pages[i]?.sha256 !== chunk.sha256) {
        throw new Error(`${packId}: ${chunk.path} is stale`);
      }
    }
    return;
  }

  writeFileSync(indexPath, indexBuffer);
  writeFileSync(manifestPath, manifestBuffer);

  // The basmala is pack data, not a guess from 1:1: Warsh 1:1 has no basmala.
  // A pack that knows its own (the Warsh builders write it first) keeps it.
  const bismillahPath = join(dir, "bismillah.json");
  if (!existsSync(bismillahPath)) {
    const pageOne = pages.find((page) => page.pageNumber === 1);
    const words = (pageOne?.lines ?? [])
      .flatMap((line) => line.words)
      .filter((word) => word.surah === 1 && word.verse === 1 && word.charType === "word")
      .slice(0, 4);
    if (words.length === 4) {
      writeFileSync(
        bismillahPath,
        JSON.stringify({ source: "1:1", words }, null, 2),
      );
    }
  }

  if (!keepSource) rmSync(sourcePath);

  console.log(
    `${packId}: ${totals.pages} chunks, ${totals.words} words, ` +
      `${totals.ayahs} ayahs, source sha256 ${sha256(raw).slice(0, 12)}…`,
  );
}

function refreshManifestSources(packId: string, manifestPath: string): void {
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as PackManifest;
  const provenance = PACK_SOURCES[packId];
  manifest.pack = packId;
  manifest.public = provenance?.public ?? true;
  manifest.sources = provenance?.sources ?? [];
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(`${packId}: sources refreshed (${manifest.sources.length})`);
}

function verifyPack(packId: string, dir: string): PackManifest {
  const manifestPath = join(dir, "manifest.json");
  if (!existsSync(manifestPath)) {
    throw new Error(`${packId}: no manifest.json to check`);
  }
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as PackManifest;
  let bytes = 0;
  for (const file of [manifest.index, ...manifest.pages]) {
    const onDisk = join(dir, file.path);
    if (!existsSync(onDisk)) throw new Error(`${packId}: missing ${file.path}`);
    const buffer = readFileSync(onDisk);
    bytes += buffer.length;
    if (buffer.length !== file.bytes) {
      throw new Error(`${packId}: ${file.path} size changed`);
    }
    if (sha256(buffer) !== file.sha256) {
      throw new Error(`${packId}: ${file.path} does not match its hash`);
    }
  }
  console.log(
    `${packId}: ok (${manifest.totals.pages} pages, ` +
      `${(bytes / 1048576).toFixed(2)} MB on disk)`,
  );
  return manifest;
}

const packIds = readdirSync(TEXT_PACKS_DIR).filter((name) =>
  statSync(join(TEXT_PACKS_DIR, name)).isDirectory(),
);

if (docsOnly) {
  writeFileSync(DOCS_OUT, renderSourcesDoc(packIds), "utf8");
  console.log(`Generated ${DOCS_OUT}`);
  process.exit(0);
}

for (const packId of only.length ? only : packIds) buildPack(packId);

if (!checkOnly) {
  writeFileSync(DOCS_OUT, renderSourcesDoc(packIds), "utf8");
  console.log(`Generated ${DOCS_OUT}`);
}
