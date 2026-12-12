/**
 * Reads a font's character map without parsing its outlines.
 *
 * OpenType.js 1.x cannot parse every outline format (CFF2 in particular), and
 * coverage only needs the cmap, so the SFNT table directory is walked directly.
 */
import * as opentypeCmap from "opentype.js/src/tables/cmap.js";

type CmapTable = typeof opentypeCmap.default;
// tsx loads opentype.js's ESM-syntax sources as CommonJS and wraps their
// default export twice; Vite/vitest keeps the single default. Accept either.
const cmapExport = opentypeCmap.default as unknown as CmapTable | { default: CmapTable };
const cmap: CmapTable = "parse" in cmapExport ? cmapExport : cmapExport.default;

/** Codepoint -> glyph index. Index 0 is .notdef, so it draws nothing. */
export function readGlyphIndices(font: Buffer): Record<number, number | undefined> {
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

/** Every codepoint the face maps to a real glyph. */
export function cmapCodepoints(font: Buffer): Set<number> {
  const glyphIndices = readGlyphIndices(font);
  return new Set(
    Object.keys(glyphIndices)
      .map(Number)
      .filter((codepoint) => glyphIndices[codepoint]),
  );
}

/** Required codepoints the face does not draw, ascending. */
export function missingCodepoints(
  font: Buffer,
  required: ReadonlySet<number>,
): number[] {
  const glyphIndices = readGlyphIndices(font);
  return [...required]
    .filter((codepoint) => !glyphIndices[codepoint])
    .sort((a, b) => a - b);
}
