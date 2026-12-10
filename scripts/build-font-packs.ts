import { randomUUID } from "crypto";
import { existsSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "fs";
import { join } from "path";
import * as opentypeCmap from "opentype.js/src/tables/cmap.js";
import { pickFontVariant, type FontPackManifest, type FontVariant } from "../src/core/font-packs.shared";
import { listLayouts } from "../src/registry/layouts";
import type { FontRef } from "../src/registry/types";
import { fontReceipt, fontSha256, readFontSource } from "./font-provenance";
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

async function readPinnedFile(
  path: string,
  pin: { url: string; sha256: string; bytes: number },
): Promise<Buffer> {
  const exists = existsSync(path);
  const file = exists ? readFileSync(path) : await downloadFile(pin.url);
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

function wordCodepoints(packId: string): Set<number> {
  const codepoints = new Set<number>();
  for (const { lines } of readTextPackPages(packId)) {
    for (const { words } of lines) {
      for (const { charType, text } of words) {
        if (charType !== "word") continue;
        for (const character of Array.from(text)) codepoints.add(character.codePointAt(0)!);
      }
    }
  }
  return codepoints;
}

function readGlyphIndices(font: Buffer): Record<number, number | undefined> {
  // OpenType.js 1.x cannot parse DigitalKhatt's CFF2 outlines. Read its cmap
  // directly from the SFNT table directory; coverage does not use outlines.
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
  textPackId: string,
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
    const codepoints = role === "text" ? wordCodepoints(textPackId) : undefined;
    const dir = join(FONT_PACKS_DIR, pack);
    const variants: FontVariant[] = [];
    for (const variant of source.variants) {
      const { id, label, family, file, format, license } = variant;
      const path = join(dir, file);
      const font = variant.url === undefined ? readFileSync(path) : await readPinnedFile(path, variant);
      if (variant.url !== undefined) {
        await readPinnedFile(join(dir, "OFL.txt"), {
          url: variant.licenseUrl,
          sha256: variant.licenseSha256,
          bytes: variant.licenseBytes,
        });
      }
      const coverage = codepoints && fontCoverage(font, codepoints);
      variants.push({
        id, label, family, file, format, license, ...fileInfo(font),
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
    // A pack must ship at least one face that renders every word codepoint.
    // The default face may still have gaps (the committed DigitalKhatt Madina
    // predates this text pack and the web stack falls back per glyph), so a
    // deficient default is reported rather than fatal.
    const selectable = variants.filter((variant) => variant.selectable !== false);
    if (selectable.length === 0) {
      throw new Error(`${pack}: no variant covers every codepoint the text pack uses`);
    }
    const defaultVariant = pickFontVariant(manifest);
    if (defaultVariant.selectable === false) {
      console.warn(
        `${pack}: default variant ${defaultVariant.id} is missing ` +
          `${defaultVariant.coverage?.missing.join(", ")}; ` +
          `${selectable.map((variant) => variant.id).join(", ")} is selectable`,
      );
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

for (const layout of layouts) {
  const { text, ayah } = layout.fonts;
  manifests.set(text.id, await buildManifest(text, "text", layout.pages, layout.text.id));
  if (ayah) {
    manifests.set(ayah.id, await buildManifest({ ...ayah, strategy: "single" }, "ayah", layout.pages, layout.text.id));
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
