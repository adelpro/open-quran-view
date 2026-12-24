export type VerseRef = { surah: number; verse: number };
export type VerseRun = { startIndex: number; endIndex: number; isStart: boolean; isEnd: boolean };
export type Rect = { left: number; top: number; width: number; height: number };

/** Contiguous runs of words matching a verse, with line-edge flags for rounding. */
export function findVerseRuns<T extends { surah: number; verse: number }>(
  words: readonly T[],
  verse: VerseRef | null | undefined,
): VerseRun[] {
  if (!verse) return [];
  const runs: VerseRun[] = [];
  let index = 0;
  while (index < words.length) {
    const word = words[index];
    if (word.surah !== verse.surah || word.verse !== verse.verse) {
      index += 1;
      continue;
    }
    const startIndex = index;
    while (
      index + 1 < words.length &&
      words[index + 1].surah === verse.surah &&
      words[index + 1].verse === verse.verse
    ) {
      index += 1;
    }
    const endIndex = index;
    runs.push({
      startIndex,
      endIndex,
      isStart: startIndex === 0,
      isEnd: endIndex === words.length - 1,
    });
    index += 1;
  }
  return runs;
}

/** Bounding box of a non-empty list of rects, or null for an empty list. */
export function unionRect(rects: readonly Rect[]): Rect | null {
  if (rects.length === 0) return null;
  let left = rects[0].left;
  let top = rects[0].top;
  let right = left + rects[0].width;
  let bottom = top + rects[0].height;
  for (const rect of rects.slice(1)) {
    left = Math.min(left, rect.left);
    top = Math.min(top, rect.top);
    right = Math.max(right, rect.left + rect.width);
    bottom = Math.max(bottom, rect.top + rect.height);
  }
  return { left, top, width: right - left, height: bottom - top };
}
