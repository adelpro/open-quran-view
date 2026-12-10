import type { Juz, MushafLayout, Page, Surah } from "./types";
import { getMetadataUrl } from "./static/data";
import { getLayoutPageCount } from "../registry/layouts";
import {
  clearPackCache,
  getPageChunkUrl,
  getTextPackId,
  parsePageResponse,
} from "./packs";

type MetadataCache = {
  surahs: Surah[] | null;
  juzs: Juz[] | null;
};

const pageCache = new Map<string, Page>();
const pageInflight = new Map<string, Promise<Page | null>>();

let metadataCache: MetadataCache = {
  surahs: null,
  juzs: null,
};

/**
 * Loads one page from its pack chunk. Bounds come from the layout registry, so
 * a layout with a different page count needs no change here.
 */
export async function loadPage(
  layout: MushafLayout,
  pageNumber: number,
): Promise<Page | null> {
  const pageCount = getLayoutPageCount(layout);
  if (!Number.isInteger(pageNumber)) return null;
  if (pageNumber < 1 || pageNumber > pageCount) return null;

  const key = `${getTextPackId(layout)}:${pageNumber}`;
  const cached = pageCache.get(key);
  if (cached) return cached;

  const inflight = pageInflight.get(key);
  if (inflight) return inflight;

  const url = getPageChunkUrl(layout, pageNumber);
  const pending = (async (): Promise<Page | null> => {
    const response = await fetch(url);
    if (response.status === 404) return null;
    if (!response.ok) {
      throw new Error(
        `Failed to load page ${pageNumber} for ${layout} from ${url}: ` +
          `${response.status} ${response.statusText}`,
      );
    }
    return parsePageResponse(response, layout, pageNumber);
  })();

  pageInflight.set(key, pending);
  try {
    const page = await pending;
    if (page && pageInflight.get(key) === pending) pageCache.set(key, page);
    return page;
  } finally {
    if (pageInflight.get(key) === pending) pageInflight.delete(key);
  }
}

/**
 * Backwards-compatible wrapper. With a page number it behaves like
 * {@link loadPage}; without one it loads the whole pack.
 */
export async function loadPages(
  layout: MushafLayout,
  pageNumber?: number,
): Promise<Page | Page[] | null> {
  if (pageNumber !== undefined) return loadPage(layout, pageNumber);
  return loadAllPages(layout);
}

const DEFAULT_CONCURRENCY = 8;

/**
 * Loads every page of a layout with bounded concurrency. Prefer `loadPage` or
 * `getPageForVerse` (which reads `index.json`); this is for callers that
 * genuinely need the whole mushaf in memory.
 */
export async function loadAllPages(
  layout: MushafLayout,
  concurrency: number = DEFAULT_CONCURRENCY,
): Promise<Page[]> {
  const pageCount = getLayoutPageCount(layout);
  const pages = new Array<Page | undefined>(pageCount);
  const workers = Math.max(1, Math.min(concurrency, pageCount));
  let next = 1;

  const worker = async (): Promise<void> => {
    for (;;) {
      const pageNumber = next++;
      if (pageNumber > pageCount) return;
      const page = await loadPage(layout, pageNumber);
      if (page) pages[pageNumber - 1] = page;
    }
  };

  await Promise.all(Array.from({ length: workers }, worker));

  return pages.filter((page): page is Page => page !== undefined);
}

export async function loadSurahs(): Promise<Surah[]> {
  if (metadataCache.surahs === null) {
    const surahsUrl = getMetadataUrl("surahs");
    const response = await fetch(surahsUrl);
    if (!response.ok) {
      throw new Error(
        `Failed to load surahs from ${surahsUrl}: ${response.status} ${response.statusText}`,
      );
    }
    metadataCache.surahs = await response.json();
  }
  return metadataCache.surahs!;
}

export async function loadJuzs(): Promise<Juz[]> {
  if (metadataCache.juzs === null) {
    const juzsUrl = getMetadataUrl("juz");
    const response = await fetch(juzsUrl);
    if (!response.ok) {
      throw new Error(
        `Failed to load juzs from ${juzsUrl}: ${response.status} ${response.statusText}`,
      );
    }
    metadataCache.juzs = await response.json();
  }
  return metadataCache.juzs!;
}

export async function getSurah(id: number): Promise<Surah | null> {
  const surahs = await loadSurahs();
  return surahs.find((s) => s.id === id) || null;
}

export async function getJuz(id: number): Promise<Juz | null> {
  const juzs = await loadJuzs();
  return juzs.find((j) => j.id === id) || null;
}

export async function getSurahByPage(
  pageNumber: number,
): Promise<Surah | null> {
  const surahs = await loadSurahs();
  return (
    surahs.find((s) => pageNumber >= s.pages[0] && pageNumber <= s.pages[1]) ||
    null
  );
}

export function clearCache(layout?: MushafLayout): void {
  if (layout) {
    const prefix = `${getTextPackId(layout)}:`;
    for (const key of pageCache.keys()) {
      if (key.startsWith(prefix)) pageCache.delete(key);
    }
    for (const key of pageInflight.keys()) {
      if (key.startsWith(prefix)) pageInflight.delete(key);
    }
    clearPackCache(layout);
    return;
  }

  pageCache.clear();
  pageInflight.clear();
  clearPackCache();
  metadataCache = {
    surahs: null,
    juzs: null,
  };
}
