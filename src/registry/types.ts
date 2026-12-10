import type { LayoutId } from "./ids";

/** Reading (recitation) of the Quran. Open on purpose: new riwayat ship as data. */
export type Riwaya =
  | "hafs"
  | "warsh"
  | "qalun"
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
  | (string & {});

export type FontStrategy =
  | {
      kind: "per-page";
      format: "woff2" | "ttf";
      /** Family name the renderer uses for word text. */
      family: string;
    }
  | {
      kind: "single";
      /** Faces loaded once and shared by every page. */
      faces: { family: string; file: string }[];
    };

export type TajweedStrategy =
  /** Per-letter annotations loaded from a dataset at runtime. */
  | { kind: "data"; profile: string }
  /** Colours are painted by the font itself (COLRv1); the prop is a no-op. */
  | { kind: "baked"; profile: string };

export type PackRef = {
  /** Pack identifier, stable across versions. */
  id: string;
  version: string;
  /** Directory under `src/data`, e.g. `pages/hafs-v2`. */
  path: string;
};

export type LayoutDescriptor = {
  id: LayoutId;
  riwaya: Riwaya;
  tariq: Tariq;
  encoding: Encoding;
  print: PrintEdition;
  ayahSpace: AyahSpace;
  pageCount: number;
  ayahCount: number;
  pack: PackRef;
  fonts: FontStrategy;
  /** Absent when the layout ships no tajweed layer at all. */
  tajweed?: TajweedStrategy;
  platforms: { web: boolean; rn: boolean };
};
