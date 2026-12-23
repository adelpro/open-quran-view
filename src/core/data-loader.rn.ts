import { Platform } from "react-native";
import { Asset } from "expo-asset";
import { File } from "expo-file-system";
import { staticData } from "./static/data.rn";
import { isLayoutId } from "../registry/ids";
import { parseZip, type ZipArchive } from "./zip-reader";
import type { Page, Word } from "./types";
import type { PackIndex } from "./packs";

type LayoutEntry = {
  pageCount: number;
  archive: () => unknown;
  bismillah?: () => unknown;
};

const pageCache = new Map<string, Page>();
const indexCache = new Map<string, PackIndex | null>();
const bismillahCache = new Map<string, Word[]>();
const archiveCache = new Map<string, Promise<ZipArchive | null>>();

function entryFor(layout: string): LayoutEntry | undefined {
  if (!isLayoutId(layout)) return undefined;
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

async function readAssetBytes(assetModule: unknown): Promise<Uint8Array> {
  if (assetModule instanceof Uint8Array) return assetModule;
  if (assetModule instanceof ArrayBuffer) return new Uint8Array(assetModule);

  const asset = Asset.fromModule(assetModule as number | string);
  if (!asset.localUri && !asset.uri) await asset.downloadAsync();
  if (Platform.OS === "web") {
    const targetUri = asset.localUri ?? asset.uri;
    const response = await fetch(targetUri);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} loading pack archive`);
    }
    return new Uint8Array(await response.arrayBuffer());
  }
  if (!asset.localUri) await asset.downloadAsync();
  const uri = asset.localUri ?? asset.uri;
  if (
    uri.startsWith("http://") ||
    uri.startsWith("https://") ||
    uri.startsWith("/")
  ) {
    const response = await fetch(uri);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} loading pack archive`);
    }
    return new Uint8Array(await response.arrayBuffer());
  }
  const buffer = await new File(uri).arrayBuffer();
  return new Uint8Array(buffer);
}

function loadArchive(layout: string): Promise<ZipArchive | null> {
  const cached = archiveCache.get(layout);
  if (cached) return cached;

  const entry = entryFor(layout);
  if (!entry) return Promise.resolve(null);

  const pending = (async (): Promise<ZipArchive | null> => {
    const bytes = await readAssetBytes(entry.archive());
    return parseZip(bytes);
  })().catch((error) => {
    if (archiveCache.get(layout) === pending) archiveCache.delete(layout);
    throw error;
  });

  archiveCache.set(layout, pending);
  return pending;
}

/**
 * Loads the pack index (`index.json`) from the bundled compressed archive.
 * Mirrors the web loader's `loadPackIndex`.
 */
export async function getPackIndexFromJson(
  layout: string,
): Promise<PackIndex | null> {
  if (indexCache.has(layout)) return indexCache.get(layout) ?? null;

  const archive = await loadArchive(layout);
  const index = archive ? archive.readJson<PackIndex>("index.json") : null;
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
 * Synchronously returns a previously loaded page from `pageCache`, or null.
 */
export function getCachedPageFromJson(
  layout: string,
  pageNumber: number,
): Page | null {
  return pageCache.get(`${layout}:${pageNumber}`) ?? null;
}

/**
 * Loads one page (1-indexed) from the bundled `pack.zip` archive, inflating
 * only that single page entry on demand. Returns null when the page is out of
 * range or the layout ships no data.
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

  const archive = await loadArchive(layout);
  if (!archive) return null;

  const page = archive.readJson<Page>(`pages/${pageKey(pageNumber)}.json`);
  if (!page) return null;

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
    archiveCache.delete(layout);
    return;
  }
  pageCache.clear();
  indexCache.clear();
  bismillahCache.clear();
  archiveCache.clear();
}
