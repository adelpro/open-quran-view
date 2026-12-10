import fs from "node:fs";
import path from "node:path";
import { LAYOUTS } from "../src/registry/layouts";
import { LAYOUT_IDS, type LayoutId } from "../src/registry/ids";
import type { LayoutDescriptor } from "../src/registry/types";
import { FONT_PACKS_DIR, readFontPackManifests } from "./read-font-pack-manifests";

// Types for glyph path extraction
type GlyphPath = {
  advanceWidth: number;
  leftSideBearing: number;
  path: string; // SVG path d attribute
};

type GlyphMap = Record<number, GlyphPath>; // codepoint -> path data

const OUTPUT_DIR = path.resolve("src/data/glyph-paths");

const packs = new Map(readFontPackManifests().map((manifest) => [manifest.pack, manifest]));

async function extractGlyphPaths(fontPath: string): Promise<GlyphMap> {
  const opentype = await import("opentype.js");
  const font = opentype.load(fontPath);

  const glyphMap: GlyphMap = {};

  for (const glyph of font.glyphs) {
    if (glyph.unicode === undefined) continue;

    const codepoint = glyph.unicode;
    const glyphPath = glyph.getPath(0, 0, 1);

    glyphMap[codepoint] = {
      advanceWidth: glyph.advanceWidth ?? 0,
      leftSideBearing: glyph.leftSideBearing ?? 0,
      path: glyphPath.toSVG(2),
    };
  }

  return glyphMap;
}

async function processLayout(layout: LayoutId): Promise<void> {
  const descriptor: LayoutDescriptor = LAYOUTS[layout];
  const { text, ayah } = descriptor.fonts;
  const fontPaths = [text.id, ayah?.id].flatMap((packId) => {
    if (!packId) return [];
    const manifest = packs.get(packId);
    if (!manifest) throw new Error(`Missing font pack: ${packId}`);
    const files = manifest.strategy === "single"
      ? manifest.variants
      : manifest.files.filter(({ platform }) => platform === "web");
    return files.map(({ file }) => path.join(FONT_PACKS_DIR, packId, file));
  });
  const outputDir = path.join(OUTPUT_DIR, layout);

  fs.mkdirSync(outputDir, { recursive: true });
  for (const fontPath of fontPaths) {
    const baseName = path.basename(fontPath, path.extname(fontPath));
    const outputPath = path.join(outputDir, `${baseName}-glyphs.json`);

    console.log(`Extracting glyph paths from ${fontPath}...`);

    try {
      const glyphMap = await extractGlyphPaths(fontPath);
      fs.writeFileSync(outputPath, JSON.stringify(glyphMap, null, 2));
      console.log(`  -> ${outputPath} (${Object.keys(glyphMap).length} glyphs)`);
    } catch (err) {
      console.error(`  Failed to extract ${fontPath}: ${err}`);
    }
  }
}

async function main() {
  console.log("Starting glyph path extraction...\n");

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  for (const layout of LAYOUT_IDS) {
    console.log(`Processing layout: ${layout}`);
    await processLayout(layout);
    console.log("");
  }

  console.log("Glyph path extraction complete.");
}

main().catch(console.error);