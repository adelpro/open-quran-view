import type { MushafLayout, Page } from "./types";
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

  const index = getPackIndexFromJson(layout);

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
  const index = getPackIndexFromJson(layout);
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
  const range = getPackIndexFromJson(layout)?.surahs.find(
    (surah) => surah.surah === surahId,
  );
  return range ? [range.startPage, range.endPage] : null;
}

export async function getFirstVerseOfPage(
  pageNumber: number,
  layout: MushafLayout = "hafs-tanzil-unicode",
): Promise<VerseLocation | null> {
  const page = await getPageFromJson(layout, pageNumber);
  return page ? firstVerseLocation(page) : null;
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