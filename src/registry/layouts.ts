import { LAYOUT_IDS, isLayoutId, type LayoutId } from "./ids";
import type { LayoutDescriptor } from "./types";

/**
 * The single source of truth for what a layout is.
 *
 * To add a layout: add its id to `LAYOUT_IDS`, add a descriptor here, build
 * its pack, and publish it. Loaders and views read this table; they do not
 * compare layout ids.
 */
export const LAYOUTS = {
  "hafs-v2": {
    id: "hafs-v2",
    riwaya: "hafs",
    tariq: "default",
    encoding: "qcf-v2",
    print: "madani-604",
    ayahSpace: "hafs-6236",
    pageCount: 604,
    ayahCount: 6236,
    text: { id: "hafs-madani-604", version: "1.0.0" },
    fonts: {
      text: { id: "hafs-qcf-v2-pages", version: "1.0.0", strategy: "per-page" },
    },
    platforms: { web: true, rn: true },
  },
  "hafs-v4": {
    id: "hafs-v4",
    riwaya: "hafs",
    tariq: "default",
    encoding: "qcf-v4",
    print: "madani-604",
    ayahSpace: "hafs-6236",
    pageCount: 604,
    ayahCount: 6236,
    text: { id: "hafs-madani-604", version: "1.0.0" },
    fonts: {
      text: { id: "hafs-qcf-v4-pages", version: "1.0.0", strategy: "per-page" },
    },
    tajweed: { kind: "baked", profile: "hafs-v4-colrv1" },
    platforms: { web: true, rn: true },
  },
  "hafs-unicode": {
    id: "hafs-unicode",
    riwaya: "hafs",
    tariq: "default",
    encoding: "unicode",
    print: "madani-604",
    ayahSpace: "hafs-6236",
    pageCount: 604,
    ayahCount: 6236,
    text: { id: "hafs-madani-604-unicode", version: "1.0.0" },
    fonts: {
      text: { id: "hafs-unicode-text", version: "1.0.0", strategy: "single" },
      ayah: { id: "ayah-quran-2", version: "1.0.0" },
    },
    platforms: { web: true, rn: true },
  },
  /**
   * Uthmani text on the printed page grid. Text and ahkam come from the same
   * pinned Tanzil string, so the ranges need no alignment; colour is part of
   * the data, not a consumer switch.
   */
  "hafs-uthmani": {
    id: "hafs-uthmani",
    riwaya: "hafs",
    tariq: "default",
    encoding: "uthmani",
    print: "madani-604",
    ayahSpace: "hafs-6236",
    pageCount: 604,
    ayahCount: 6236,
    text: { id: "hafs-uthmani-604", version: "1.0.0" },
    fonts: {
      text: { id: "hafs-unicode-text", version: "1.0.0", strategy: "single" },
      ayah: { id: "ayah-quran-2", version: "1.0.0" },
    },
    platforms: { web: true, rn: true },
  },
  /**
   * Warsh 'an Nafi' via al-Azraq: the QUD corpus on the KFGQPC Madina Warsh
   * print. Its own verse space (6,214 ayat) and its own text face, because the
   * Warsh orthography is not Hafs with a different font.
   *
   * The ahkam ranges overlap on 4,041 covering pairs, so the precedence order
   * decides the colour instead of "later range wins": a taqlil read of a madd
   * letter must read as taqlil, not as madd.
   */
  "warsh-azraq-unicode": {
    id: "warsh-azraq-unicode",
    riwaya: "warsh",
    tariq: "azraq",
    encoding: "unicode",
    print: "madani-604",
    ayahSpace: "warsh-6214",
    pageCount: 604,
    ayahCount: 6214,
    text: { id: "warsh-madani-604-unicode", version: "1.0.0" },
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
} as const satisfies Record<LayoutId, LayoutDescriptor>;

export type KnownLayout = keyof typeof LAYOUTS;

export function listLayouts(): LayoutDescriptor[] {
  return LAYOUT_IDS.map((id) => LAYOUTS[id] as LayoutDescriptor);
}

/**
 * Looks a layout up at runtime; returns undefined when unknown.
 */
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
