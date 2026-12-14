import type { LayoutId } from "../registry/ids";

/**
 * A compiled mushaf layout. Derived from the registry so adding a layout is a
 * compile-time event and every exhaustive switch gets revisited.
 */
export type MushafLayout = LayoutId;

/** @deprecated Layout metadata lives in `src/registry`. Kept for the legacy
 * adapter, which reads its own folder-based data. */
export type Riwaya = "hafs-digitalkhatt";

export type CharType = "word" | "end" | "pause" | "rub" | "sajdah";

export type LineType = "text" | "header" | "bismillah" | "empty";

export type WordLocation = {
  surah: number;
  verse: number;
  position: number;
  /** Optional pack-unique word id. When supplied, RN matches the exact word by id across multi-line/multi-page ayahs. */
  id?: number;
};

export type TajweedRun = readonly [start: number, end: number, rule: string];

export type Word = {
  id: number;
  position: number;
  text: string;
  code_v2?: string;
  pageNumber: number;
  charType: CharType;
  /** Ahkam ranges into `text`, only present on packs that ship them. */
  tajweed?: readonly TajweedRun[];
} & WordLocation;

export type WordClickedData = {
  id: number;
  surahNumber: number;
  ayahNumber: number;
  position: number;
  text: string;
  charType: CharType;
};

/**
 * Verse identity for a text line. Header and basmala lines carry only the
 * chapter they open, so every field is optional: the packs have always stored
 * the partial shape.
 */
export type LineMetadata = {
  verseId?: number;
  verseKey?: string;
  chapterId?: number;
};

export type Line = {
  lineNumber: number;
  words: Word[];
  metadata: LineMetadata;
  isCentered?: boolean;
  lineType?: LineType;
  /** The surah a header line opens. Present on header lines only. */
  surahNumber?: number;
};

export type PageLine = {
  line_number: number;
  line_type: LineType;
  is_centered: boolean;
  words: Word[];
  surah_number?: number;
};

export type Page = {
  pageNumber: number;
  lines: Line[];
  isVerticallyCentered?: boolean;
};

export type QuranPage = {
  page_number: number;
  font_url: string;
  lines: PageLine[];
};

export type TranslatedName = {
  languageName: string;
  name: string;
};

export type Surah = {
  id: number;
  nameSimple: string;
  nameComplex: string;
  nameArabic: string;
  versesCount: number;
  revelationPlace: "makkah" | "madinah";
  revelationOrder: number;
  bismillahPre: boolean;
  pages: [number, number];
  translatedName: TranslatedName;
};

export type Juz = {
  id: number;
  juzNumber: number;
  firstVerseId: number;
  lastVerseId: number;
  versesCount: number;
  verseMapping: Record<string, string>;
};

export function parseVerseKey(verseKey: string): {
  surah: number;
  verse: number;
} {
  const parts = verseKey.split(":");
  if (parts.length !== 2) {
    return { surah: NaN, verse: NaN };
  }
  const surah = Number(parts[0]);
  const verse = Number(parts[1]);
  const surahValid = parts[0] !== "" && !isNaN(surah);
  const verseValid = parts[1] !== "" && !isNaN(verse);
  return {
    surah: surahValid ? surah : NaN,
    verse: verseValid ? verse : NaN,
  };
}

export function createVerseKey(surah: number, verse: number): string {
  return `${surah}:${verse}`;
}
