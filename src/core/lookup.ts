import type { MushafLayout, Page, Surah } from "./types";
import { loadPage, loadAllPages, getSurahByPage, getSurah } from "./data-loader";
import { loadPackIndex } from "./packs";
import { getLayoutPageCount } from "../registry/layouts";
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
 * Finds the page a verse starts on.
 *
 * Uses the layout's text pack index (`surah:verse` -> page) so only one page
 * is fetched. Falls back to a full scan for a pack that ships no index.
 */
export async function getPageForVerse(
  verseKey: string,
  layout: MushafLayout = "hafs-tanzil-unicode",
): Promise<{ page: Page | null; verseLocation: VerseLocation | null }> {
  const [chapter, verse] = verseKey.split(":").map(Number);

  if (!chapter || !verse) {
    return { page: null, verseLocation: null };
  }

  const index = await loadPackIndex(layout);

  if (!index) {
    const pages = await loadAllPages(layout);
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
  if (pageNumber === undefined) {
    return { page: null, verseLocation: null };
  }

  const page = await loadPage(layout, pageNumber);
  if (!page) {
    return { page: null, verseLocation: null };
  }

  const hit = findVerseLine(page, chapter, verse);
  if (!hit) {
    return { page, verseLocation: null };
  }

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

/**
 * Page neighbours and the current surah's page span.
 *
 * The page count and surah spans come from the layout's own pack, so a layout
 * with a different division (or ayah space) is correct without a special case.
 * Shared metadata is only a fallback for packs without `index.json`.
 */
export async function getNavigation(
  pageNumber: number,
  layout: MushafLayout = "hafs-tanzil-unicode",
): Promise<NavigationInfo> {
  const totalPages = getLayoutPageCount(layout);

  const prevPage = pageNumber > 1 ? pageNumber - 1 : null;
  const nextPage = pageNumber < totalPages ? pageNumber + 1 : null;

  const index = await loadPackIndex(layout);
  const range = index?.surahs.find(
    (surah) => pageNumber >= surah.startPage && pageNumber <= surah.endPage,
  );

  let currentSurah: Surah | null = null;
  let surahStartPage = pageNumber;
  let surahEndPage = pageNumber;

  if (range) {
    currentSurah = await getSurah(range.surah);
    surahStartPage = range.startPage;
    surahEndPage = range.endPage;
  } else {
    currentSurah = await getSurahByPage(pageNumber);
    if (currentSurah) {
      surahStartPage = currentSurah.pages[0];
      surahEndPage = currentSurah.pages[1];
    }
  }

  return {
    prevPage,
    nextPage,
    currentSurah,
    surahStartPage,
    surahEndPage,
  };
}

export async function getPageRangeForSurah(
  surahId: number,
  layout: MushafLayout = "hafs-tanzil-unicode",
): Promise<[number, number] | null> {
  const index = await loadPackIndex(layout);
  const range = index?.surahs.find((surah) => surah.surah === surahId);
  if (range) return [range.startPage, range.endPage];

  const surah = await getSurah(surahId);
  return surah ? (surah.pages as [number, number]) : null;
}

export async function getFirstVerseOfPage(
  pageNumber: number,
  layout: MushafLayout = "hafs-tanzil-unicode",
): Promise<VerseLocation | null> {
  const page = await loadPage(layout, pageNumber);
  if (!page) return null;
  const loc = firstVerseLocation(page);
  if (!loc) return null;

  const index = await loadPackIndex(layout);
  const startPage = index?.versePages[`${loc.surah}:${loc.verse}`];
  if (startPage !== undefined && startPage < pageNumber) {
    const firstLine = page.lines.find((line) => line.words.length > 0);
    const firstWord = firstLine?.words.find((w) => w.charType === "word");
    if (firstWord) {
      let ayahPos = 0;
      for (let p = startPage; p <= pageNumber; p++) {
        const scanPage = p === pageNumber ? page : await loadPage(layout, p);
        if (!scanPage) break;
        for (const line of scanPage.lines) {
          for (const word of line.words) {
            if (
              word.surah !== loc.surah ||
              word.verse !== loc.verse ||
              word.charType !== "word"
            ) {
              continue;
            }
            ayahPos += 1;
            if (word.id === firstWord.id) {
              return { ...loc, wordPosition: ayahPos };
            }
          }
        }
      }
    }
  }

  return loc;
}

export async function getLastVerseOfPage(
  pageNumber: number,
  layout: MushafLayout = "hafs-tanzil-unicode",
): Promise<VerseLocation | null> {
  const page = await loadPage(layout, pageNumber);
  return page ? lastVerseLocation(page) : null;
}

export function getWordLocation(
  word: Parameters<typeof wordLocation>[0],
  verseKey?: string,
): VerseLocation {
  return wordLocation(word, verseKey);
}
