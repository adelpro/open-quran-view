import { LAYOUT_IDS, isLayoutId, type LayoutId } from "./ids";
import type { LayoutDescriptor } from "./types";

/**
 * The single source of truth for what a layout is.
 *
 * To add a layout: add its id to `LAYOUT_IDS`, add a descriptor here, build
 * its pack, and publish it. Loaders and views read this table; they do not
 * compare layout ids.
 *
 * Every layout now draws real Unicode text from a King Fahd printed grid. The
 * ids differ by the text edition each one ships, not by the font: `tanzil` and
 * `qud` carry the ahkam layer, `madani` carries the printed characters alone.
 */
export const LAYOUTS = {
  "hafs-tanzil-unicode": {
    id: "hafs-tanzil-unicode",
    riwaya: "hafs",
    tariq: "default",
    encoding: "unicode",
    textEdition: "tanzil-uthmani-1.0.2",
    ornamentStyle: "mushaf-hafs-madinah-mumtaza",
    print: "madani-604",
    ayahSpace: "hafs-6236",
    pageCount: 604,
    ayahCount: 6236,
    text: { id: "hafs-tanzil-604", version: "1.0.0" },
    fonts: {
      // KFGQPC Hafs V3 maps the Tanzil silent-letter mark U+06DF to a
      // placeholder outline (a dotted circle with a disc), which paints as a
      // large inline dot. The ahkam edition therefore draws with Scheherazade
      // New; the printed edition keeps KFGQPC because its DOCX characters are
      // designed for that face.
      text: {
        id: "hafs-text",
        version: "1.0.0",
        strategy: "single",
        variant: "scheherazade-new",
        // KFGQPC Hafs V3 carries a placeholder outline for U+06DF, so it can
        // paint a filled disc where the silent-letter mark belongs. The face
        // stays in the pack for the printed layout, which never writes U+06DF.
        exclude: ["kfgqpc-hafs-v30"],
      },
      ayah: { id: "ayah-quran-2", version: "1.0.0" },
    },
    platforms: { web: true, rn: true },
  },
  /**
   * The printed page exactly as King Fahd publishes it, with no ahkam layer.
   * Its characters come from the DOCX, so copy and search return what the page
   * shows rather than the Tanzil spelling.
   */
  "hafs-madani-unicode": {
    id: "hafs-madani-unicode",
    riwaya: "hafs",
    tariq: "default",
    encoding: "unicode",
    textEdition: "kfgqpc-hafs-v30",
    ornamentStyle: "mushaf-hafs-madinah-mumtaza",
    print: "madani-604",
    ayahSpace: "hafs-6236",
    pageCount: 604,
    ayahCount: 6236,
    text: { id: "hafs-madani-print-604", version: "1.0.0" },
    fonts: {
      text: { id: "hafs-text", version: "1.0.0", strategy: "single" },
      ayah: { id: "ayah-quran-2", version: "1.0.0" },
    },
    platforms: { web: true, rn: true },
  },
  /**
   * Warsh 'an Nafi' via al-Azraq: the rebuilt King Fahd edition (Warsh 3.0) on
   * the printed grid, with the QUD ahkam ranges carried over from the V21 text
   * by letter alignment.
   *
   * The id is the one the V21 edition shipped under: the package keeps its Warsh
   * surface unchanged, and the edition behind it moved to V30. Copy and search
   * return the V30 characters, so saved word keys shift with it - see
   * docs/architecture/warsh-v30.md.
   */
  "warsh-azraq-qud-unicode": {
    id: "warsh-azraq-qud-unicode",
    riwaya: "warsh",
    tariq: "azraq",
    encoding: "unicode",
    textEdition: "kfgqpc-warsh-v30",
    ornamentStyle: "mushaf-warsh",
    print: "madani-604",
    ayahSpace: "warsh-6214",
    pageCount: 604,
    ayahCount: 6214,
    text: { id: "warsh-v30-604", version: "1.0.0" },
    fonts: {
      text: { id: "warsh-text", version: "2.0.0", strategy: "single" },
      ayah: { id: "ayah-quran-2", version: "1.0.0" },
    },
    ahkamPrecedence: [
      "taqlil",
      "hamz",
      "lam_raa",
      "qalqalah",
      "iqlab",
      "ikhfa",
      "idgham",
      "ghunnah",
      "madd",
    ],
    platforms: { web: true, rn: true },
  },
  /**
   * The printed page as King Fahd publishes it in Warsh 3.0: the same V30
   * characters, no ahkam layer. Copy and search return what the page shows.
   */
  "warsh-azraq-madani-unicode": {
    id: "warsh-azraq-madani-unicode",
    riwaya: "warsh",
    tariq: "azraq",
    encoding: "unicode",
    textEdition: "kfgqpc-warsh-v30",
    ornamentStyle: "mushaf-warsh",
    print: "madani-604",
    ayahSpace: "warsh-6214",
    pageCount: 604,
    ayahCount: 6214,
    text: { id: "warsh-v30-print-604", version: "1.0.0" },
    fonts: {
      text: { id: "warsh-text", version: "2.0.0", strategy: "single" },
      ayah: { id: "ayah-quran-2", version: "1.0.0" },
    },
    platforms: { web: true, rn: true },
  },
  /**
   * Qalun 'an Nafi' as King Fahd prints it (Qalun 3.0). A printed edition with
   * no ahkam layer: quranic-phonemizer supports Hafs and Warsh only.
   *
   * The pack is opt-in: it lives in the repository and is served from the CDN,
   * never from the npm tarball. Call `setDataBaseUrl()` before rendering it.
   */
  "qalun-madani-unicode": {
    id: "qalun-madani-unicode",
    riwaya: "qalun",
    tariq: "default",
    encoding: "unicode",
    textEdition: "kfgqpc-qalun-v30",
    ornamentStyle: "mushaf-qalon",
    print: "madani-604",
    ayahSpace: "qalun-6214",
    pageCount: 604,
    ayahCount: 6214,
    text: { id: "qalun-v30-604", version: "1.0.0" },
    fonts: {
      text: {
        id: "qalun-text",
        version: "1.0.0",
        strategy: "single",
        variant: "kfgqpc-qalun-v30",
        family: "KFGQPC Qalun V3",
        label: "KFGQPC Qalun V3.0",
      },
      ayah: { id: "ayah-quran-2", version: "1.0.0" },
    },
    bundled: false,
    platforms: { web: true, rn: false },
  },
  /**
   * Susi 'an Abi 'Amr as King Fahd prints it (Susi 3.0), opt-in like Qalun.
   * Its own ayah space: the print numbers al-Mulk as 31 ayat (6,218 total).
   */
  "susi-madani-unicode": {
    id: "susi-madani-unicode",
    riwaya: "susi",
    tariq: "default",
    encoding: "unicode",
    textEdition: "kfgqpc-susi-v30",
    ornamentStyle: "mushaf-sousi",
    print: "madani-604",
    ayahSpace: "susi-6218",
    pageCount: 604,
    ayahCount: 6218,
    text: { id: "susi-v30-604", version: "1.0.0" },
    fonts: {
      text: {
        id: "susi-text",
        version: "1.0.0",
        strategy: "single",
        variant: "kfgqpc-susi-v30",
        family: "KFGQPC Susi V3",
        label: "KFGQPC Susi V3.0",
      },
      ayah: { id: "ayah-quran-2", version: "1.0.0" },
    },
    bundled: false,
    platforms: { web: true, rn: false },
  },
  /** Shubah 'an 'Asim as King Fahd prints it (Shubah 3.0), opt-in. */
  "shubah-madani-unicode": {
    id: "shubah-madani-unicode",
    riwaya: "shubah",
    tariq: "default",
    encoding: "unicode",
    textEdition: "kfgqpc-shubah-v30",
    ornamentStyle: "mushaf-shubah",
    print: "madani-604",
    ayahSpace: "shubah-6236",
    pageCount: 604,
    ayahCount: 6236,
    text: { id: "shubah-v30-604", version: "1.0.0" },
    fonts: {
      text: {
        id: "shubah-text",
        version: "1.0.0",
        strategy: "single",
        variant: "kfgqpc-shubah-v30",
        family: "KFGQPC Shubah V3",
        label: "KFGQPC Shubah V3.0",
      },
      ayah: { id: "ayah-quran-2", version: "1.0.0" },
    },
    bundled: false,
    platforms: { web: true, rn: false },
  },
  /**
   * Bazzi 'an Abi 'Amr as King Fahd prints it (Bazzi 3.0), opt-in. No frame
   * for this print is vendored yet, so `ornamentStyle: "none"` and
   * `getOrnamentStyle()` returns undefined.
   */
  "bazzi-madani-unicode": {
    id: "bazzi-madani-unicode",
    riwaya: "bazzi",
    tariq: "default",
    encoding: "unicode",
    textEdition: "kfgqpc-bazzi-v30",
    ornamentStyle: "none",
    print: "madani-604",
    ayahSpace: "bazzi-6220",
    pageCount: 604,
    ayahCount: 6220,
    text: { id: "bazzi-v30-604", version: "1.0.0" },
    fonts: {
      text: {
        id: "bazzi-text",
        version: "1.0.0",
        strategy: "single",
        variant: "kfgqpc-bazzi-v30",
        family: "KFGQPC Bazzi V3",
        label: "KFGQPC Bazzi V3.0",
      },
      ayah: { id: "ayah-quran-2", version: "1.0.0" },
    },
    bundled: false,
    platforms: { web: true, rn: false },
  },
  /**
   * Duri 'an Abi 'Amr as King Fahd prints it (Duri 2.0), opt-in. The only
   * edition that numbers ayat with bare Arabic-Indic digits instead of U+06DD.
   */
  "duri-madani-unicode": {
    id: "duri-madani-unicode",
    riwaya: "duri",
    tariq: "default",
    encoding: "unicode",
    textEdition: "kfgqpc-duri-v20",
    ornamentStyle: "mushaf-douri",
    print: "madani-604",
    ayahSpace: "duri-6217",
    pageCount: 604,
    ayahCount: 6217,
    text: { id: "duri-v20-604", version: "1.0.0" },
    fonts: {
      text: {
        id: "duri-text",
        version: "1.0.0",
        strategy: "single",
        variant: "kfgqpc-douri-v20",
        family: "KFGQPC Douri Uthmanic Script",
        label: "KFGQPC Douri V2.0",
      },
      ayah: { id: "ayah-quran-2", version: "1.0.0" },
    },
    bundled: false,
    platforms: { web: true, rn: false },
  },
} as const satisfies Record<LayoutId, LayoutDescriptor>;

export type KnownLayout = keyof typeof LAYOUTS;

/**
 * Decoration sets vendored from quran-ws/quran-assets: an ayah marker and a
 * surah-header ornament traced from each printed mushaf. A layout starts with
 * the set of the mushaf it ships, and a consumer may pick another.
 */
export const ORNAMENT_STYLES = [
  { id: "mushaf-hafs-madinah-mumtaza", label: "Madinah (Mumtaza)", riwaya: "hafs" },
  { id: "mushaf-hafs-madinah-kabir", label: "Madinah (Kabir)", riwaya: "hafs" },
  { id: "mushaf-hafs-adi", label: "Hafs (al-'Adi)", riwaya: "hafs" },
  { id: "mushaf-warsh", label: "Warsh", riwaya: "warsh" },
  { id: "mushaf-qalon", label: "Qalun", riwaya: "qalun" },
  { id: "mushaf-douri", label: "al-Duri", riwaya: "douri" },
  { id: "mushaf-sousi", label: "al-Susi", riwaya: "sousi" },
  { id: "mushaf-shubah", label: "Shu'bah", riwaya: "shoubah" },
] as const;

export type OrnamentStyle = (typeof ORNAMENT_STYLES)[number]["id"];

export type OrnamentChoice = OrnamentStyle | "auto" | "none";

export function isOrnamentStyle(value: string): value is OrnamentStyle {
  return ORNAMENT_STYLES.some((style) => style.id === value);
}

export function listOrnamentStyles(): readonly (typeof ORNAMENT_STYLES)[number][] {
  return ORNAMENT_STYLES;
}

/** Resolves a layout's `auto` decoration to a concrete style, if it has one. */
export function getOrnamentStyle(layout: string): OrnamentStyle | undefined {
  const style = getLayout(layout)?.ornamentStyle;
  return style && isOrnamentStyle(style) ? style : undefined;
}

export function listLayouts(): LayoutDescriptor[] {
  return LAYOUT_IDS.map((id) => LAYOUTS[id] as LayoutDescriptor);
}

/** Looks a layout up at runtime; returns undefined when unknown. */
export function getLayout(id: string): LayoutDescriptor | undefined {
  return isLayoutId(id) ? LAYOUTS[id] : undefined;
}

export function requireLayout(id: string): LayoutDescriptor {
  const layout = getLayout(id);
  if (!layout) {
    throw new Error(
      `Unknown mushaf layout: ${id}. Known layouts: ${LAYOUT_IDS.join(", ")}`,
    );
  }
  return layout;
}

export function getLayoutPageCount(id: string): number {
  return getLayout(id)?.pageCount ?? 604;
}

export function getTextPackId(layout: string): string {
  return requireLayout(layout).text.id;
}

/** True when word text is real Unicode and can be split per letter. */
export function isTextLayout(id: string): boolean {
  return getLayout(id)?.encoding === "unicode";
}

/** True when the layout draws from one global font instead of per-page fonts. */
export function usesGlobalFont(id: string): boolean {
  return getLayout(id)?.fonts.text.strategy === "single";
}
