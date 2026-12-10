declare module "opentype.js";

declare module "opentype.js/src/tables/cmap.js" {
  const cmap: {
    parse(data: DataView, start: number): {
      glyphIndexMap: Record<number, number | undefined>;
    };
  };
  export default cmap;
}
