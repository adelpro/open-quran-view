import { LAYOUT_IDS, type LayoutId } from "./ids";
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
    pack: { id: "hafs-v2", version: "1.0.0", path: "pages/hafs-v2" },
    fonts: { kind: "per-page", format: "woff2", family: "QuranFont" },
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
    pack: { id: "hafs-v4", version: "1.0.0", path: "pages/hafs-v4" },
    fonts: { kind: "per-page", format: "woff2", family: "QuranFont" },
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
    pack: { id: "hafs-unicode", version: "1.0.0", path: "pages/hafs-unicode" },
    fonts: {
      kind: "single",
      faces: [
        { family: "DigitalKhatt", file: "digitalkhatt" },
        { family: "AyatMarker", file: "ayatquran" },
      ],
    },
    tajweed: { kind: "data", profile: "hafs-cpfair-v1" },
    platforms: { web: true, rn: true },
  },
} as const satisfies Record<LayoutId, LayoutDescriptor>;

export type KnownLayout = keyof typeof LAYOUTS;

export function listLayouts(): LayoutDescriptor[] {
  return LAYOUT_IDS.map((id) => LAYOUTS[id] as LayoutDescriptor);
}

/**
 * Looks a layout up at runtime. Accepts any string so a pack installed
 * outside this build still resolves; returns undefined when unknown.
 */
export function getLayout(id: string): LayoutDescriptor | undefined {
  return (LAYOUTS as Record<string, LayoutDescriptor | undefined>)[id];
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

/** True when word text is real Unicode and can be split per letter. */
export function isTextLayout(id: string): boolean {
  return getLayout(id)?.encoding === "unicode";
}

/** True when the layout draws from one global font instead of per-page fonts. */
export function usesGlobalFont(id: string): boolean {
  return getLayout(id)?.fonts.kind === "single";
}

/** Family name the renderer should use for word text. */
export function getTextFontFamily(id: string): string {
  const fonts = getLayout(id)?.fonts;
  if (!fonts) return "QuranFont";
  return fonts.kind === "single" ? fonts.faces[0].family : fonts.family;
}

/** True when the opt-in tajweed layer has per-letter data to apply. */
export function hasTajweedData(id: string): boolean {
  return getLayout(id)?.tajweed?.kind === "data";
}
