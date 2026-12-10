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
//   tsx scripts/build-page-chunks.ts --sources  # rewrite only the manifest sources
//   tsx scripts/build-page-chunks.ts hafs-v2    # one pack only
//
// Output layout (per layout):
//   src/data/pages/<layout>/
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
} from "../src/core/packs";
import { getLayout } from "../src/registry/layouts";
import { PACK_SOURCES } from "./pack-sources";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const PAGES_DIR = join(ROOT, "src/data/pages");
const DOCS_OUT = join(ROOT, "docs/data-sources.md");

const args = process.argv.slice(2);
const checkOnly = args.includes("--check");
const keepSource = args.includes("--keep");
// Rewrite only the sources block of existing manifests (no pages.json needed).
const refreshSources = args.includes("--sources");
const only = args.filter((arg) => !arg.startsWith("--"));

type Totals = {
  pages: number;
  lines: number;
  textLines: number;
  words: number;
  ayahs: number;
};

/** Counts that must not move silently. Update them in the same commit as the data. */
const EXPECTED: Record<string, Totals> = {
  "hafs-v2": { pages: 604, lines: 9028, textLines: 8820, words: 77429, ayahs: 6236 },
  "hafs-v4": { pages: 604, lines: 9028, textLines: 8820, words: 77429, ayahs: 6236 },
  "hafs-unicode": { pages: 604, lines: 9028, textLines: 8820, words: 77429, ayahs: 6236 },
};

const sha256 = (buffer: Buffer | string) =>
  createHash("sha256").update(buffer).digest("hex");

const chunkPath = (page: number) => `pages/${String(page).padStart(3, "0")}.json`;

function isTextLine(line: { lineType?: string }): boolean {
  return (line.lineType ?? "text") === "text";
}

function computeTotals(pages: Page[]): Totals {
  let lines = 0;
  let textLines = 0;
  let words = 0;
  let ayahs = 0;
  for (const page of pages) {
    for (const line of page.lines) {
      lines++;
      if (isTextLine(line)) textLines++;
      for (const word of line.words) {
        // Ayah markers are word entries in the data but not words; the docs
        // count 77,429 words + 6,236 markers, so keep that split explicit.
        if (word.charType === "end") ayahs++;
        else words++;
      }
    }
  }
  return { pages: pages.length, lines, textLines, words, ayahs };
}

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

function validate(layout: string, pages: Page[]): void {
  if (!Array.isArray(pages) || pages.length === 0) {
    throw new Error(`${layout}: pages.json is not a non-empty array`);
  }
  pages.forEach((page, index) => {
    if (page.pageNumber !== index + 1) {
      throw new Error(
        `${layout}: page ${index + 1} has pageNumber ${page.pageNumber}`,
      );
    }
    if (!Array.isArray(page.lines) || page.lines.length === 0) {
      throw new Error(`${layout}: page ${page.pageNumber} has no lines`);
    }
  });

  const expected = EXPECTED[layout];
  if (!expected) return;
  const totals = computeTotals(pages);
  for (const key of Object.keys(expected) as (keyof Totals)[]) {
    if (totals[key] !== expected[key]) {
      throw new Error(
        `${layout}: expected ${key}=${expected[key]}, found ${totals[key]}. ` +
          "Update EXPECTED in scripts/build-page-chunks.ts together with the data.",
      );
    }
  }
}

function fileRecord(path: string, buffer: Buffer | string): PackFile {
  return { path, sha256: sha256(buffer), bytes: Buffer.byteLength(buffer) };
}

function buildPack(layout: string): void {
  const dir = join(PAGES_DIR, layout);
  const sourcePath = join(dir, "pages.json");
  const manifestPath = join(dir, "manifest.json");
  const indexPath = join(dir, "index.json");
  const pagesOut = join(dir, "pages");

  if (!existsSync(sourcePath)) {
    if (existsSync(manifestPath)) {
      if (refreshSources) {
        refreshManifestSources(layout, manifestPath);
        return;
      }
      verifyPack(layout, dir);
      return;
    }
    throw new Error(
      `${layout}: neither pages.json nor manifest.json exists in ${dir}`,
    );
  }

  const raw = readFileSync(sourcePath);
  const pages = JSON.parse(raw.toString("utf8")) as Page[];
  validate(layout, pages);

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
    pack: layout,
    version: "1.0.0",
    format: 1,
    generatedAt: new Date().toISOString(),
    totals,
    index: fileRecord("index.json", indexBuffer),
    pages: chunks,
    sources: PACK_SOURCES[layout] ?? [],
  };
  const manifestBuffer = Buffer.from(JSON.stringify(manifest, null, 2));

  if (checkOnly) {
    const existing = JSON.parse(readFileSync(manifestPath, "utf8")) as PackManifest;
    if (existing.index.sha256 !== manifest.index.sha256) {
      throw new Error(`${layout}: index.json is stale`);
    }
    for (const chunk of chunks) {
      const onDisk = join(dir, chunk.path);
      if (!existsSync(onDisk)) {
        throw new Error(`${layout}: missing ${chunk.path}`);
      }
      if (sha256(readFileSync(onDisk)) !== chunk.sha256) {
        throw new Error(`${layout}: ${chunk.path} does not match its hash`);
      }
    }
    console.log(`${layout}: ok (${totals.pages} pages, ${totals.words} words)`);
    return;
  }

  writeFileSync(indexPath, indexBuffer);
  writeFileSync(manifestPath, manifestBuffer);

  if (!keepSource) rmSync(sourcePath);

  console.log(
    `${layout}: ${totals.pages} chunks, ${totals.words} words, ` +
      `${totals.ayahs} ayahs, source sha256 ${sha256(raw).slice(0, 12)}…`,
  );
}

function refreshManifestSources(layout: string, manifestPath: string): void {
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as PackManifest;
  manifest.sources = PACK_SOURCES[layout] ?? [];
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(`${layout}: sources refreshed (${manifest.sources.length})`);
}

function verifyPack(layout: string, dir: string): void {
  const manifestPath = join(dir, "manifest.json");
  if (!existsSync(manifestPath)) {
    throw new Error(`${layout}: no manifest.json to check`);
  }
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as PackManifest;
  let bytes = 0;
  for (const file of [manifest.index, ...manifest.pages]) {
    const onDisk = join(dir, file.path);
    if (!existsSync(onDisk)) throw new Error(`${layout}: missing ${file.path}`);
    const stat = statSync(onDisk);
    bytes += stat.size;
    if (stat.size !== file.bytes) {
      throw new Error(`${layout}: ${file.path} size changed`);
    }
  }
  console.log(
    `${layout}: ok (${manifest.totals.pages} pages, ` +
      `${(bytes / 1048576).toFixed(2)} MB on disk)`,
  );
}

function readManifest(layout: string): PackManifest | null {
  const manifestPath = join(PAGES_DIR, layout, "manifest.json");
  if (!existsSync(manifestPath)) return null;
  return JSON.parse(readFileSync(manifestPath, "utf8")) as PackManifest;
}

function renderSourcesDoc(layouts: string[]): string {
  const lines: string[] = [
    "# Data sources",
    "",
    "<!-- AUTO-GENERATED by scripts/build-page-chunks.ts - do not edit by hand. -->",
    "",
    "Each page pack ships the same source list inside its own `manifest.json`.",
    "This page is the human-readable mirror, regenerated whenever a pack is",
    "rebuilt. Licensing status and the reasoning behind it live in",
    "[THIRD-PARTY-NOTICES.md](../THIRD-PARTY-NOTICES.md).",
    "",
    "## Packs",
    "",
    "| Pack | Riwaya | Tariq | Encoding | Pages | Ayahs | Words | Version |",
    "| --- | --- | --- | --- | --- | --- | --- | --- |",
  ];

  const manifests: { layout: string; manifest: PackManifest }[] = [];
  for (const layout of layouts) {
    const manifest = readManifest(layout);
    if (!manifest) continue;
    manifests.push({ layout, manifest });
    const descriptor = getLayout(layout);
    lines.push(
      `| \`${layout}\` | ${descriptor?.riwaya ?? "?"} | ${
        descriptor?.tariq ?? "?"
      } | ${descriptor?.encoding ?? "?"} | ${manifest.totals.pages} | ${
        manifest.totals.ayahs
      } | ${manifest.totals.words} | ${manifest.version} |`,
    );
  }

  for (const { layout, manifest } of manifests) {
    lines.push("", `## \`${layout}\``, "");
    if (manifest.sources.length === 0) {
      lines.push("_No sources recorded for this pack yet._");
      continue;
    }
    lines.push(
      "| Layer | Source | Version | Licence | Link |",
      "| --- | --- | --- | --- | --- |",
    );
    for (const source of manifest.sources) {
      const hash = source.sha256 ? ` \`sha256:${source.sha256.slice(0, 12)}…\`` : "";
      lines.push(
        `| ${source.layer} | ${source.name}${hash} | ${
          source.version ?? "—"
        } | ${source.license} | <${source.url}> |`,
      );
    }
    const notes = manifest.sources.filter((source) => source.notes);
    if (notes.length > 0) {
      lines.push("");
      for (const source of notes) {
        lines.push(`- **${source.name}**: ${source.notes}`);
      }
    }
  }

  return lines.join("\n") + "\n";
}

const layouts = only.length
  ? only
  : readdirSync(PAGES_DIR).filter((name) =>
      statSync(join(PAGES_DIR, name)).isDirectory(),
    );

for (const layout of layouts) buildPack(layout);

if (!checkOnly) {
  writeFileSync(DOCS_OUT, renderSourcesDoc(layouts), "utf8");
  console.log(`Generated ${DOCS_OUT}`);
}