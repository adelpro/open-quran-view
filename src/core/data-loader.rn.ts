import { staticData } from "./static/data.rn";
import { isLayoutId } from "../registry/ids";
import type { Page, Word } from "./types";
import type { PackIndex } from "./packs";

type PageMap = Record<string, () => unknown>;

type LayoutEntry = {
  pageCount: number;
  index: () => unknown;
  pages: PageMap;
  bismillah?: () => unknown;
};

const pageCache = new Map<string, Page>();
const indexCache = new Map<string, PackIndex | null>();
const bismillahCache = new Map<string, Word[]>();

function entryFor(layout: string): LayoutEntry | undefined {
  if (!isLayoutId(layout)) return undefined;
  // The static map only carries bundled packs; an opt-in layout is a valid id
  // with no bundled data, so look it up defensively instead of calling through
  // a missing key.
  const layouts = staticData.layouts as unknown as Record<
    string,
    (() => LayoutEntry) | undefined
  >;
  const load = layouts[layout];
  return load ? load() : undefined;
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
 * Loads the pack's basmala words (`bismillah.json`) synchronously. The RN view
 * draws the bismillah row from these words so the text face shapes them, the
 * same way the web view does; the legacy ﷽ ligature is absent from the KFGQPC
 * faces.
 */
export function getBismillahFromJson(layout: string): Word[] | null {
  const entry = entryFor(layout);
  if (!entry?.bismillah) return null;
  const cached = bismillahCache.get(layout);
  if (cached) return cached;
  const raw = entry.bismillah() as { words?: Word[] } | Word[];
  const words = Array.isArray(raw) ? raw : raw.words;
  if (!words?.length) return null;
  bismillahCache.set(layout, words);
  return words;
}

/**
 * Loads one page (1-indexed) from its bundled chunk. Returns null when the
 * page is out of range or the layout ships no data.
 */
export async function getPageFromJson(
  layout: string,
  pageNumber: number,
): Promise<Page | null> {
  const entry = entryFor(layout);
  if (!entry || !Number.isInteger(pageNumber)) return null;
  if (pageNumber < 1 || pageNumber > entry.pageCount) return null;

  const key = `${layout}:${pageNumber}`;
  const cached = pageCache.get(key);
  if (cached) return cached;

  const load = entry.pages[pageKey(pageNumber)];
  if (!load) return null;

  const page = load() as Page;
  pageCache.set(key, page);
  return page;
}

/** Loads every page of a layout. Prefer `getPageFromJson` for a single page. */
export async function getPagesJson(layout: string): Promise<Page[]> {
  const pageCount = entryFor(layout)?.pageCount ?? 0;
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
    bismillahCache.delete(layout);
    return;
  }
  pageCache.clear();
  indexCache.clear();
  bismillahCache.clear();
}
