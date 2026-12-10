import { randomUUID } from "crypto";
import { gunzipSync } from "zlib";
import { existsSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "fs";
import { join } from "path";
import * as opentypeCmap from "opentype.js/src/tables/cmap.js";
import type { FontPackManifest, FontVariant } from "../src/core/font-packs.shared";
import { listLayouts } from "../src/registry/layouts";
import type { FontRef } from "../src/registry/types";
import { fontReceipt, fontSha256, readFontSource } from "./font-provenance";
import { unzipEntry } from "./zip-entry";
import { FONT_SOURCES } from "./font-sources";
import { FONT_PACKS_DIR, readFontPackManifest } from "./read-font-pack-manifests";
import { assertTextPackPageFiles, readTextPackManifest, readTextPackPages } from "./read-text-pack-pages";
import { assertTextPackTotals, EXPECTED } from "./text-pack-totals";

type CmapTable = typeof opentypeCmap.default;
// tsx loads opentype.js's ESM-syntax sources as CommonJS and wraps their
// default export twice; Vite/vitest keeps the single default. Accept either.
const cmapExport = opentypeCmap.default as unknown as CmapTable | { default: CmapTable };
const cmap: CmapTable = "parse" in cmapExport ? cmapExport : cmapExport.default;

function fileInfo(file: Buffer) {
  return { sha256: fontSha256(file), bytes: file.length };
}

async function downloadFile(url: string): Promise<Buffer> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed to download ${url}: HTTP ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

/** Reads one entry out of an uncompressed tar, without a dependency. */
function tarEntry(archive: Buffer, entry: string): Buffer {
  const tar = gunzipSync(archive);
  let offset = 0;
  while (offset + 512 <= tar.length) {
    const rawName = tar.toString("utf8", offset, offset + 100);
    const name = rawName.replace(/\0.*$/, "").replace(/^\.\//, "");
    if (!name) break;
    const size = parseInt(tar.toString("ascii", offset + 124, offset + 136).trim() || "0", 8);
    const start = offset + 512;
    if (name === entry) return tar.subarray(start, start + size);
    offset = start + Math.ceil(size / 512) * 512;
  }
  throw new Error(`Archive does not contain ${entry}`);
}

async function downloadPinned(pin: PinnedFont): Promise<Buffer> {
  const archive = await downloadFile(pin.url);
  if (pin.zip) return unzipEntry(archive, pin.zip.path);
  return pin.archive ? tarEntry(archive, pin.archive.path) : archive;
}

type PinnedFont = {
  url: string;
  /** Entry to extract from the npm-style .tgz before hashing. */
  archive?: { path: string };
  /** Entry to extract from the ZIP before hashing. */
  zip?: { path: string };
  sha256: string;
  bytes: number;
  licenseUrl?: string;
  licenseSha256?: string;
  licenseBytes?: number;
};

async function readPinnedFile(path: string, pin: PinnedFont): Promise<Buffer> {
  const exists = existsSync(path);
  const file = exists ? readFileSync(path) : await downloadPinned(pin);
  const { sha256, bytes } = fileInfo(file);
  if (sha256 !== pin.sha256 || bytes !== pin.bytes) {
    throw new Error(`${path}: expected SHA-256 ${pin.sha256} (${pin.bytes} bytes), got ${sha256} (${bytes} bytes)`);
  }
  if (!exists) {
    const temporary = `${path}.${randomUUID()}.tmp`;
    try {
      writeFileSync(temporary, file, { flag: "wx" });
      renameSync(temporary, path);
    } finally {
      rmSync(temporary, { force: true });
    }
  }
  return file;
}

const codepointCache = new Map<string, Set<number>>();

function wordCodepoints(packId: string): Set<number> {
  const cached = codepointCache.get(packId);
  if (cached) return cached;
  const codepoints = new Set<number>();
  for (const { lines } of readTextPackPages(packId)) {
    for (const { words } of lines) {
      for (const { charType, text } of words) {
        if (charType !== "word") continue;
        for (const character of Array.from(text)) codepoints.add(character.codePointAt(0)!);
      }
    }
  }
  codepointCache.set(packId, codepoints);
  return codepoints;
}

/**
 * The codepoints a single face has to draw: every text pack that renders with
 * it, not just the last layout that named it.
 */
function unionCodepoints(packIds: string[]): Set<number> {
  const codepoints = new Set<number>();
  for (const packId of packIds) {
    for (const codepoint of wordCodepoints(packId)) codepoints.add(codepoint);
  }
  return codepoints;
}

function readGlyphIndices(font: Buffer): Record<number, number | undefined> {
  // Coverage only needs the character map, and OpenType.js 1.x cannot parse
  // every outline format (CFF2 in particular). Read the cmap directly from the
  // SFNT table directory instead of loading the whole font.
  const data = new DataView(font.buffer, font.byteOffset, font.byteLength);
  const tableCount = data.getUint16(4);
  for (let index = 0; index < tableCount; index++) {
    const record = 12 + index * 16;
    if (font.toString("ascii", record, record + 4) === "cmap") {
      return cmap.parse(data, data.getUint32(record + 8)).glyphIndexMap;
    }
  }
  throw new Error("Font does not contain a cmap table");
}

function fontCoverage(file: Buffer, codepoints: Set<number>): NonNullable<FontVariant["coverage"]> {
  const glyphIndices = readGlyphIndices(file);
  const missing = [...codepoints]
    .filter((codepoint) => !glyphIndices[codepoint]) // Glyph index 0 is .notdef.
    .sort((a, b) => a - b)
    .map((codepoint) => `U+${codepoint.toString(16).toUpperCase().padStart(4, "0")}`);
  return { required: codepoints.size, present: codepoints.size - missing.length, missing };
}

async function buildManifest(
  ref: FontRef,
  role: "text" | "ayah",
  pages: number,
  textPackIds: string[],
): Promise<FontPackManifest> {
  const pack = ref.id;
  const source = FONT_SOURCES[pack];
  if (!source) throw new Error(`No source entry for font pack ${pack}`);
  if (source.strategy !== ref.strategy || (source.strategy === "single" && source.role !== role)) {
    throw new Error(`Font pack ${pack} does not match its registry descriptor`);
  }
  const base = { pack, version: ref.version, format: 1 as const, public: true, sources: source.sources };
  if (source.strategy === "single") {
    // Ayah marker faces do not render word text.
    const codepoints = role === "text" ? unionCodepoints(textPackIds) : undefined;
    const dir = join(FONT_PACKS_DIR, pack);
    const variants: FontVariant[] = [];
    for (const variant of source.variants) {
      const { id, label, family, file, format, license } = variant;
      const path = join(dir, file);
      const font = variant.url === undefined ? readFileSync(path) : await readPinnedFile(path, variant);
      let licenseUrl: string | undefined;
      if (variant.licenseUrl) {
        const { licenseSha256, licenseBytes } = variant;
        if (!licenseSha256 || !licenseBytes) {
          throw new Error(`${id}: a licence URL is declared but its file is not pinned`);
        }
        await readPinnedFile(join(dir, "licenses", `${id}-OFL.txt`), {
          url: variant.licenseUrl,
          sha256: licenseSha256,
          bytes: licenseBytes,
        });
        licenseUrl = variant.licenseUrl;
      }
      const coverage = codepoints && fontCoverage(font, codepoints);
      variants.push({
        id, label, family, file, format, license, ...(licenseUrl && { licenseUrl }), ...fileInfo(font),
        ...(coverage && { coverage, selectable: coverage.missing.length === 0 }),
      });
    }
    const manifest = {
      ...base,
      strategy: source.strategy,
      role: source.role,
      default: source.default,
      variants,
    };
    // A face ships only when it renders 100% of the text it will draw. There
    // is no "unselectable" fallback: a gap means the face is not shipped.
    // Missing a glyph is silent at runtime - the browser substitutes another
    // typeface per character - so the build is the only place this can fail.
    const gaps = variants.filter((variant) => (variant.coverage?.missing.length ?? 0) > 0);
    if (role === "text" && gaps.length > 0) {
      throw new Error(
        `${pack}: ${gaps
          .map((variant) => `${variant.id} is missing ${variant.coverage!.missing.join(", ")}`)
          .join("; ")} against ${textPackIds.join(", ")}`,
      );
    }
    if (variants.every((variant) => variant.selectable === false)) {
      throw new Error(`${pack}: no variant covers every codepoint the text pack uses`);
    }
    return manifest;
  }
  const previous = existsSync(join(FONT_PACKS_DIR, pack, "manifest.json"))
    ? readFontPackManifest(pack)
    : undefined;
  const priorFiles = new Map(
    previous?.strategy === "per-page" ? previous.files.map((file) => [file.file, file]) : [],
  );
  const files = (["web", "rn"] as const).flatMap((platform) =>
    Array.from({ length: pages }, (_, index) => {
      const page = index + 1;
      const file = source.files[platform](page);
      const info = fileInfo(readFileSync(join(FONT_PACKS_DIR, pack, file)));
      const origin = readFontSource(fontReceipt(pack, file), info.sha256, priorFiles.get(file));
      return { page, platform, file, ...info, source: origin };
    }),
  );
  return { ...base, strategy: source.strategy, files };
}

const manifests = new Map<string, FontPackManifest>();
const layouts = listLayouts().map((layout) => {
  const expected = EXPECTED[layout.text.id];
  if (!expected) throw new Error(`No expected text pack totals for ${layout.text.id}`);
  assertTextPackTotals(layout.text.id, readTextPackManifest(layout.text.id).totals);
  assertTextPackPageFiles(layout.text.id, expected.pages);
  return { ...layout, pages: expected.pages };
});

const textPacksByFontPack = new Map<string, string[]>();
for (const layout of layouts) {
  const ref = layout.fonts.text;
  if (ref.strategy !== "single") continue;
  const ids = textPacksByFontPack.get(ref.id) ?? [];
  if (!ids.includes(layout.text.id)) ids.push(layout.text.id);
  textPacksByFontPack.set(ref.id, ids);
}

for (const layout of layouts) {
  const { text, ayah } = layout.fonts;
  const drawn = textPacksByFontPack.get(text.id) ?? [layout.text.id];
  manifests.set(text.id, await buildManifest(text, "text", layout.pages, drawn));
  if (ayah) {
    manifests.set(ayah.id, await buildManifest({ ...ayah, strategy: "single" }, "ayah", layout.pages, drawn));
  }
}

for (const dir of readdirSync(FONT_PACKS_DIR, { withFileTypes: true })) {
  if (dir.isDirectory() && !FONT_SOURCES[dir.name]) {
    throw new Error(`No source entry for font pack ${dir.name}`);
  }
}

for (const [pack, manifest] of manifests) {
  writeFileSync(join(FONT_PACKS_DIR, pack, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  console.log(`Generated font pack ${pack}`);
}
