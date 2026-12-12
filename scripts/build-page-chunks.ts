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
import { readFontPackManifests } from "./read-font-pack-manifests";

const DOCS_OUT = join(ROOT, "docs/data-sources.md");

const args = process.argv.slice(2);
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

function readManifest(packId: string): PackManifest | null {
  const manifestPath = join(TEXT_PACKS_DIR, packId, "manifest.json");
  if (!existsSync(manifestPath)) return null;
  return JSON.parse(readFileSync(manifestPath, "utf8")) as PackManifest;
}

function renderSourcesDoc(packIds: string[]): string {
  const lines: string[] = [
    "# Data sources",
    "",
    "<!-- AUTO-GENERATED by scripts/build-page-chunks.ts - do not edit by hand. -->",
    "",
    "Each text pack records its sources in its `manifest.json`.",
    "This page is the human-readable mirror, regenerated whenever a pack is",
    "rebuilt. Licensing status and the reasoning behind it live in",
    "[THIRD-PARTY-NOTICES.md](../THIRD-PARTY-NOTICES.md).",
    "",
    "## Packs",
    "",
    "| Pack | Riwaya | Tariq | Encoding | Pages | Ayahs | Words | Version |",
    "| --- | --- | --- | --- | --- | --- | --- | --- |",
  ];

  const manifests: { packId: string; manifest: PackManifest }[] = [];
  const layouts = listLayouts();
  for (const packId of packIds) {
    const manifest = readManifest(packId);
    if (!manifest) continue;
    manifests.push({ packId, manifest });
    const matchingLayouts = layouts.filter((layout) => layout.text.id === packId);
    const descriptor = matchingLayouts[0];
    const encodings = matchingLayouts.map((layout) => layout.encoding).join(", ");
    lines.push(
      `| \`${packId}\` | ${descriptor?.riwaya ?? "?"} | ${
        descriptor?.tariq ?? "?"
      } | ${encodings || "?"} | ${manifest.totals.pages} | ${
        manifest.totals.ayahs
      } | ${manifest.totals.words} | ${manifest.version} |`,
    );
  }

  for (const { packId, manifest } of manifests) {
    lines.push("", `## \`${packId}\``, "");
    if (manifest.sources.length === 0) {
      lines.push("_No sources recorded for this pack yet._");
      continue;
    }
    lines.push(
      "| Layer | Source | Version | Licence | Link |",
      "| --- | --- | --- | --- | --- |",
    );
    for (const source of manifest.sources) {
      const hash = source.sha256 ? ` \`sha256:${source.sha256}…\`` : "";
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

  lines.push(
    "",
    "## Font packs",
    "",
    "Every face is committed unmodified and hashed in its pack manifest.",
    "Alternative faces (Amiri, Scheherazade New, Noto Naskh Arabic) are SIL OFL 1.1;",
    "the King Fahd faces keep the EULA recorded in the pack table above.",
    "",
    "| Pack | Face | File | SHA-256 | Licence |",
    "| --- | --- | --- | --- | --- |",
  );
  for (const manifest of readFontPackManifests()) {
    if (manifest.strategy !== "single") {
      lines.push(`| \`${manifest.pack}\` | per-page | - | - | - |`);
      continue;
    }
    for (const variant of manifest.variants) {
      lines.push(
        `| \`${manifest.pack}\` | ${variant.label} | \`${variant.file}\` | \`${variant.sha256}\` | ${variant.license} |`,
      );
    }
  }

  return lines.join("\n") + "\n";
}

const packIds = readdirSync(TEXT_PACKS_DIR).filter((name) =>
  statSync(join(TEXT_PACKS_DIR, name)).isDirectory(),
);

for (const packId of only.length ? only : packIds) buildPack(packId);

if (!checkOnly) {
  writeFileSync(DOCS_OUT, renderSourcesDoc(packIds), "utf8");
  console.log(`Generated ${DOCS_OUT}`);
}
