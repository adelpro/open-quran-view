import surahsData from "../data/metadata/surahs.json";
import type { MushafLayout, Page, Surah } from "./types";
import { getLayoutPageCount } from "../registry/layouts";
import { getPackIndexFromJson, getPageFromJson, getPagesJson } from "./data-loader.rn";
import {
  findVerseLine,
  firstVerseLocation,
  lastVerseLocation,
  wordLocation,
  type NavigationInfo,
  type VerseLocation,
} from "./lookup-shared";

export type { NavigationInfo, VerseLocation } from "./lookup-shared";

/**
 * The reader-facing part of the shared surah metadata: enough to list and
 * search surahs without carrying the full record (verse counts, revelation
 * order and the Hafs-only page span, which a non-Hafs layout must not use).
 */
export type SurahSummary = Pick<
  Surah,
  | "id"
  | "nameSimple"
  | "nameComplex"
  | "nameArabic"
  | "versesCount"
  | "revelationPlace"
>;

const SURAH_SUMMARIES: SurahSummary[] = (surahsData as Surah[]).map((surah) => ({
  id: surah.id,
  nameSimple: surah.nameSimple,
  nameComplex: surah.nameComplex,
  nameArabic: surah.nameArabic,
  versesCount: surah.versesCount,
  revelationPlace: surah.revelationPlace,
}));

/**
 * The 114 surahs in mushaf order. Bundled with the app rather than fetched, so
 * a reader can jump by name offline; page spans still come from the active
 * layout's pack index via `getPageRangeForSurah`.
 */
export function listSurahs(): SurahSummary[] {
  return SURAH_SUMMARIES;
}

/**
 * RN twin of `lookup.ts`. Same API, but the pack index and pages come from
 * bundled `require(...)` thunks instead of HTTP. Surah names are not bundled
 * for RN yet, so `getNavigation` reports page spans only.
 */
export async function getPageForVerse(
  verseKey: string,
  layout: MushafLayout = "hafs-tanzil-unicode",
): Promise<{ page: Page | null; verseLocation: VerseLocation | null }> {
  const [chapter, verse] = verseKey.split(":").map(Number);
  if (!chapter || !verse) {
    return { page: null, verseLocation: null };
  }

  const index = await getPackIndexFromJson(layout);

  if (!index) {
    const pages = await getPagesJson(layout);
    for (const page of pages) {
      const hit = findVerseLine(page, chapter, verse);
      if (hit) {
        return {
          page,
          verseLocation: {
            surah: chapter,
            verse,
            pageNumber: page.pageNumber,
            lineNumber: hit.line.lineNumber,
            wordPosition: hit.wordPosition,
          },
        };
      }
    }
    return { page: null, verseLocation: null };
  }

  const pageNumber = index.versePages[verseKey];
  if (pageNumber === undefined) return { page: null, verseLocation: null };

  const page = await getPageFromJson(layout, pageNumber);
  if (!page) return { page: null, verseLocation: null };

  const hit = findVerseLine(page, chapter, verse);
  if (!hit) return { page, verseLocation: null };

  return {
    page,
    verseLocation: {
      surah: chapter,
      verse,
      pageNumber: page.pageNumber,
      lineNumber: hit.line.lineNumber,
      wordPosition: hit.wordPosition,
    },
  };
}

export async function getVerseLocation(
  chapter: number,
  verse: number,
  layout: MushafLayout = "hafs-tanzil-unicode",
): Promise<VerseLocation | null> {
  const { verseLocation } = await getPageForVerse(
    `${chapter}:${verse}`,
    layout,
  );
  return verseLocation;
}

export async function getNavigation(
  pageNumber: number,
  layout: MushafLayout = "hafs-tanzil-unicode",
): Promise<NavigationInfo> {
  const totalPages = getLayoutPageCount(layout);
  const index = await getPackIndexFromJson(layout);
  const range = index?.surahs.find(
    (surah) => pageNumber >= surah.startPage && pageNumber <= surah.endPage,
  );

  return {
    prevPage: pageNumber > 1 ? pageNumber - 1 : null,
    nextPage: pageNumber < totalPages ? pageNumber + 1 : null,
    currentSurah: null,
    surahStartPage: range?.startPage ?? pageNumber,
    surahEndPage: range?.endPage ?? pageNumber,
  };
}

export async function getPageRangeForSurah(
  surahId: number,
  layout: MushafLayout = "hafs-tanzil-unicode",
): Promise<[number, number] | null> {
  const range = (await getPackIndexFromJson(layout))?.surahs.find(
    (surah) => surah.surah === surahId,
  );
  return range ? [range.startPage, range.endPage] : null;
}

async function scanAyahWords<T>(
  surah: number,
  verse: number,
  layout: MushafLayout,
  visitor: (wordId: number, ayahWordPosition: number) => T | undefined,
): Promise<T | null> {
  const startPage = (await getPackIndexFromJson(layout))?.versePages[
    `${surah}:${verse}`
  ];
  if (!startPage) return null;

  const totalPages = getLayoutPageCount(layout);
  let position = 0;
  let started = false;

  for (let pageNumber = startPage; pageNumber <= totalPages; pageNumber++) {
    const page = await getPageFromJson(layout, pageNumber);
    if (!page) break;

    let sawVerse = false;
    for (const line of page.lines) {
      for (const word of line.words) {
        if (word.surah !== surah || word.verse !== verse) continue;
        sawVerse = true;
        if (word.charType !== "word") continue;
        position += 1;
        started = true;
        const result = visitor(word.id, position);
        if (result !== undefined) return result;
      }
    }

    // A verse may continue onto the next page; the first page without it ends
    // the verse. Before it starts, keep looking (the index names the start).
    if (started && !sawVerse) break;
  }

  return null;
}

/**
 * The word's index inside its ayah, which is what the tafsir dataset keys on.
 * A pack's own `Word.position` restarts on every line, so a word on the second
 * line of an ayah reports 1 again; counting the ayah's words in reading order
 * from the verse's start page gives the dataset's position.
 */
export async function getAyahWordPosition(
  surah: number,
  verse: number,
  wordId: number,
  layout: MushafLayout = "hafs-tanzil-unicode",
): Promise<number | null> {
  return scanAyahWords(surah, verse, layout, (id, position) =>
    id === wordId ? position : undefined,
  );
}

/**
 * Resolves the pack-unique `Word.id` from a 1-based ayah word position
 * (inverse of `getAyahWordPosition`), used by audio word follow-along so
 * `highlightedWords` can target the exact word on multi-line ayahs.
 */
export async function getWordIdForAyahPosition(
  surah: number,
  verse: number,
  ayahWordPosition: number,
  layout: MushafLayout = "hafs-tanzil-unicode",
): Promise<number | null> {
  if (ayahWordPosition < 1) return null;
  return scanAyahWords(surah, verse, layout, (id, position) =>
    position === ayahWordPosition ? id : undefined,
  );
}

export async function getFirstVerseOfPage(
  pageNumber: number,
  layout: MushafLayout = "hafs-tanzil-unicode",
): Promise<VerseLocation | null> {
  const page = await getPageFromJson(layout, pageNumber);
  if (!page) return null;
  const loc = firstVerseLocation(page);
  if (!loc) return null;

  const index = await getPackIndexFromJson(layout);
  const startPage = index?.versePages[`${loc.surah}:${loc.verse}`];
  if (startPage !== undefined && startPage < pageNumber) {
    const firstLine = page.lines.find((line) => line.words.length > 0);
    const firstWord = firstLine?.words.find((w) => w.charType === "word");
    if (firstWord) {
      const ayahPos = await getAyahWordPosition(
        loc.surah,
        loc.verse,
        firstWord.id,
        layout,
      );
      if (ayahPos !== null) {
        return { ...loc, wordPosition: ayahPos };
      }
    }
  }

  return loc;
}

export async function getLastVerseOfPage(
  pageNumber: number,
  layout: MushafLayout = "hafs-tanzil-unicode",
): Promise<VerseLocation | null> {
  const page = await getPageFromJson(layout, pageNumber);
  return page ? lastVerseLocation(page) : null;
}

export function getWordLocation(
  word: Parameters<typeof wordLocation>[0],
  verseKey?: string,
): VerseLocation {
  return wordLocation(word, verseKey);
}