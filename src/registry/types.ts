import type { LayoutId } from "./ids";

/** Reading (recitation) of the Quran. Open on purpose: new riwayat ship as data. */
export type Riwaya =
  | "hafs"
  | "warsh"
  | "qalun"
  | "duri"
  | "susi"
  | "shubah"
  | "bazzi"
  | "douri"
  | "shoubah"
  | (string & {});

/** Transmission path within a riwaya. Warsh has al-Azraq and al-Asbahani. */
export type Tariq =
  | "default"
  | "azraq"
  | "asbahani"
  | (string & {});

/** How the text is encoded for the renderer. */
export type Encoding = "qcf-v2" | "qcf-v4" | "unicode";

/** Printed page division. `madani-604` is the 604-page Madinah mushaf. */
export type PrintEdition = "madani-604" | "indopak-16" | (string & {});

/**
 * Verse numbering space. Hafs and Warsh do not agree on the total nor on
 * every verse boundary, so verse props are always interpreted in the
 * layout's own space.
 */
export type AyahSpace =
  | "hafs-6236"
  | "warsh-6214"
  | "qalun-6214"
  | "duri-6217"
  | "susi-6218"
  | "shubah-6236"
  | "bazzi-6220"
  | (string & {});

/**
 * How a layout's colour is produced. There is no data-driven layer any more:
 * a layout either paints colour with its own COLRv1 font or ships none.
 */
export type TajweedStrategy = {
  /** Colours are painted by the font itself (COLRv1). */
  kind: "baked";
  profile: string;
};

export type PackRef = {
  /** Pack identifier, stable across versions. */
  id: string;
  version: string;
};

export type FontRef = PackRef & {
  strategy: "per-page" | "single";
  /**
   * The face family a layout draws with when its pack is not bundled, so the
   * renderer can name the family before the manifest is fetched. Bundled packs
   * read it from the generated manifest instead.
   */
  family?: string;
  /** Picker label for `family`, used when the pack has no bundled manifest. */
  label?: string;
  /**
   * A specific face in a single-face pack. Absent means the pack default.
   * A layout names one only when the default cannot draw its text correctly.
   */
  variant?: string;
  /**
   * Faces this layout must not offer. A pack is shared by editions whose
   * characters differ, and a face can cover a codepoint yet draw it as a
   * placeholder glyph, which coverage cannot detect.
   */
  exclude?: readonly string[];
};

/**
 * A vendored mushaf ornament: the SVG plus the geometry its live text needs.
 * Geometry is in the SVG's own viewBox units.
 */
export type OrnamentAsset = {
  url: string;
  /** viewBox width and height. */
  viewBox: readonly [width: number, height: number];
  /** x, y, width and height of the transparent slot live text sits in. */
  slot: readonly [x: number, y: number, width: number, height: number];
};

export type LayoutDescriptor = {
  id: LayoutId;
  riwaya: Riwaya;
  tariq: Tariq;
  encoding: Encoding;
  /** Which published text this layout carries; the encoding is only `unicode`. */
  textEdition: string;
  /**
   * Which printed mushaf's ornaments this layout draws. A style name from
   * quran-ws/quran-assets, e.g. `mushaf-hafs-madinah-mumtaza`.
   */
  ornamentStyle: string;
  print: PrintEdition;
  ayahSpace: AyahSpace;
  pageCount: number;
  ayahCount: number;
  text: PackRef;
  fonts: { text: FontRef; ayah?: PackRef };
  /** Absent when the layout ships no colour at all. Never a data layer. */
  tajweed?: TajweedStrategy;
  /**
   * Rule groups in colour order (highest first) for packs whose word-level
   * ahkam ranges overlap. Absent means the pack does not overlap and the
   * renderer can take the later range, which is how the Hafs packs emit them.
   */
  ahkamPrecedence?: readonly string[];
  /**
   * Whether this layout's data ships inside the npm package. Default true.
   * A layout that sets false must be served from a CDN through
   * `setDataBaseUrl()`; the bundled pack sets and the publish gate read it.
   */
  bundled?: boolean;
  platforms: { web: boolean; rn: boolean };
};
