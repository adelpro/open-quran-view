// Blanket any for the pre-existing untyped `opentype.load` in scripts/extract-glyph-paths.ts; the cmap subpath type this task uses is declared below.
declare module "opentype.js";

declare module "opentype.js/src/tables/cmap.js" {
  const cmap: {
    parse(data: DataView, start: number): {
      glyphIndexMap: Record<number, number | undefined>;
    };
  };
  export default cmap;
}
