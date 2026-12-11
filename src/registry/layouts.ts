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
    print: "madani-604",
    ayahSpace: "hafs-6236",
    pageCount: 604,
    ayahCount: 6236,
    text: { id: "hafs-tanzil-604", version: "1.0.0" },
    fonts: {
      text: { id: "hafs-text", version: "1.0.0", strategy: "single" },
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
   * Warsh 'an Nafi' via al-Azraq: the QUD corpus on the KFGQPC Warsh print.
   * Its own verse space (6,214 ayat) and its own text face, because the Warsh
   * orthography is not Hafs with a different font.
   *
   * The ahkam ranges overlap on 4,041 covering pairs, so the precedence order
   * decides the colour instead of "later range wins": a taqlil read of a madd
   * letter must read as taqlil, not as madd.
   */
  "warsh-azraq-qud-unicode": {
    id: "warsh-azraq-qud-unicode",
    riwaya: "warsh",
    tariq: "azraq",
    encoding: "unicode",
    textEdition: "qud-phonemizer-3.0.5",
    print: "madani-604",
    ayahSpace: "warsh-6214",
    pageCount: 604,
    ayahCount: 6214,
    text: { id: "warsh-qud-604", version: "1.0.0" },
    fonts: {
      text: { id: "warsh-text", version: "1.0.0", strategy: "single" },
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
  "warsh-azraq-madani-unicode": {
    id: "warsh-azraq-madani-unicode",
    riwaya: "warsh",
    tariq: "azraq",
    encoding: "unicode",
    textEdition: "kfgqpc-warsh-v21",
    print: "madani-604",
    ayahSpace: "warsh-6214",
    pageCount: 604,
    ayahCount: 6214,
    text: { id: "warsh-madani-print-604", version: "1.0.0" },
    fonts: {
      text: { id: "warsh-text", version: "1.0.0", strategy: "single" },
      ayah: { id: "ayah-quran-2", version: "1.0.0" },
    },
    platforms: { web: true, rn: true },
  },
} as const satisfies Record<LayoutId, LayoutDescriptor>;

export type KnownLayout = keyof typeof LAYOUTS;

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
