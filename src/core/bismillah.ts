import { getTextPackId } from "../registry/layouts";
import type { Word, MushafLayout } from "./types";
import { loadPage } from "./data-loader";

const bismillahCache = new Map<string, Word[]>();

export async function getBismillahWords(layout: MushafLayout): Promise<Word[]> {
  const packId = getTextPackId(layout);
  const cached = bismillahCache.get(packId);
  if (cached) return cached;

  const page1 = await loadPage(layout, 1);
  const bismillahWords = (page1?.lines ?? [])
    .flatMap((line) => line.words)
    .filter((word) => word.surah === 1 && word.verse === 1 && word.charType !== "end")
    .slice(0, 4);
  bismillahCache.set(packId, bismillahWords);
  return bismillahWords;
}

export function clearBismillahCache(layout?: MushafLayout): void {
  if (layout) {
    bismillahCache.delete(getTextPackId(layout));
  } else {
    bismillahCache.clear();
  }
}
