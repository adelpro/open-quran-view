import { staticData } from "./static/data.rn";
import { isLayoutId } from "../registry/ids";
import { getLayoutPageCount } from "../registry/layouts";
import type { Page } from "./types";
import type { PackIndex } from "./packs";

type PageMap = Record<string, () => unknown>;

type LayoutEntry = {
  index: () => unknown;
  pages: PageMap;
};

const pageCache = new Map<string, Page>();
const indexCache = new Map<string, PackIndex | null>();

function entryFor(layout: string): LayoutEntry | undefined {
  return isLayoutId(layout) ? staticData.layouts[layout]() : undefined;
}

function pageKey(page: number): string {
  return String(page).padStart(3, "0");
}

/**
 * Loads the pack index bundled with the app (`index.json`). Synchronous
 * because Metro resolves `require` at bundle time; declared async to mirror the
 * web loader.
 */
export function getPackIndexFromJson(layout: string): PackIndex | null {
  if (indexCache.has(layout)) return indexCache.get(layout) ?? null;

  const load = entryFor(layout)?.index;
  const index = load ? (load() as PackIndex) : null;
  indexCache.set(layout, index);
  return index;
}

/**
 * Loads one page (1-indexed) from its bundled chunk. Returns null when the
 * page is out of range or the layout ships no data.
 */
export async function getPageFromJson(
  layout: string,
  pageNumber: number,
): Promise<Page | null> {
  const pageCount = getLayoutPageCount(layout);
  if (!Number.isInteger(pageNumber)) return null;
  if (pageNumber < 1 || pageNumber > pageCount) return null;

  const key = `${layout}:${pageNumber}`;
  const cached = pageCache.get(key);
  if (cached) return cached;

  const load = entryFor(layout)?.pages[pageKey(pageNumber)];
  if (!load) return null;

  const page = load() as Page;
  pageCache.set(key, page);
  return page;
}

/** Loads every page of a layout. Prefer `getPageFromJson` for a single page. */
export async function getPagesJson(layout: string): Promise<Page[]> {
  const pageCount = getLayoutPageCount(layout);
  const pages: Page[] = [];
  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber++) {
    const page = await getPageFromJson(layout, pageNumber);
    if (page) pages.push(page);
  }
  return pages;
}

export function clearPageCache(layout?: string): void {
  if (layout) {
    const prefix = `${layout}:`;
    for (const key of pageCache.keys()) {
      if (key.startsWith(prefix)) pageCache.delete(key);
    }
    indexCache.delete(layout);
    return;
  }
  pageCache.clear();
  indexCache.clear();
}
