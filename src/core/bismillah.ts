import type { Word, MushafLayout } from "./types";
import { loadPage } from "./data-loader";
import { getTextPackRoot } from "./packs";

const bismillahCache = new Map<string, Promise<Word[]>>();

export async function getBismillahWords(layout: MushafLayout): Promise<Word[]> {
  const root = getTextPackRoot(layout);
  const cached = bismillahCache.get(root);
  if (cached) return cached;

  const pending = loadPage(layout, 1).then((page) =>
    (page?.lines ?? [])
      .flatMap((line) => line.words)
      .filter((word) => word.surah === 1 && word.verse === 1 && word.charType !== "end")
      .slice(0, 4),
  );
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
