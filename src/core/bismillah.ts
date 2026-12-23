import type { Word, MushafLayout } from "./types";
import { loadPage } from "./data-loader";
import { getTextPackRoot, loadPackArchive } from "./packs";

const bismillahCache = new Map<string, Promise<Word[]>>();

/**
 * The basmala is pack data: Warsh 1:1 is "الحمد لله", not the basmala, so
 * guessing from 1:1 puts Al-Fatiha's opening under a Baqarah header. Each
 * pack ships `bismillah.json`; older Hafs packs fell back to 1:1, which is
 * correct there.
 */
async function readBismillah(layout: MushafLayout, root: string): Promise<Word[]> {
  try {
    const archive = await loadPackArchive(layout);
    if (archive) {
      const file = archive.readJson<{ words?: Word[] }>("bismillah.json");
      if (file?.words?.length === 4) return file.words;
    }
  } catch {
    // Fall through to loose fetch / page-1 heuristic.
  }

  try {
    const response = await fetch(`${root}bismillah.json`);
    if (response.ok) {
      const file = (await response.json()) as { words?: Word[] };
      if (file.words?.length === 4) return file.words;
    }
  } catch {
    // Fall through to the page-1 heuristic.
  }

  const page = await loadPage(layout, 1);
  return (page?.lines ?? [])
    .flatMap((line) => line.words)
    .filter((word) => word.surah === 1 && word.verse === 1 && word.charType !== "end")
    .slice(0, 4);
}

export async function getBismillahWords(layout: MushafLayout): Promise<Word[]> {
  const root = getTextPackRoot(layout);
  const cached = bismillahCache.get(root);
  if (cached) return cached;

  const pending = readBismillah(layout, root);
  bismillahCache.set(root, pending);

  let words: Word[] | undefined;
  try {
    words = await pending;
    return words;
  } finally {
    if (!words?.length && bismillahCache.get(root) === pending) {
      bismillahCache.delete(root);
    }
  }
}

export function clearBismillahCache(layout?: MushafLayout): void {
  if (layout) {
    bismillahCache.delete(getTextPackRoot(layout));
  } else {
    bismillahCache.clear();
  }
}
