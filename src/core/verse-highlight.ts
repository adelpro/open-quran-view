export type VerseRef = { surah: number; verse: number };
export type VerseRange = { from: VerseRef; to: VerseRef };
export type VerseRangeHighlight = VerseRange | "page";
export type VerseRun = { startIndex: number; endIndex: number; isStart: boolean; isEnd: boolean };
export type Rect = { left: number; top: number; width: number; height: number };

/** Compares two verse references in reading order (surah first, then verse). */
export function compareVerseRef(a: VerseRef, b: VerseRef): number {
  if (a.surah !== b.surah) return a.surah - b.surah;
  return a.verse - b.verse;
}

/**
 * Checks whether a word's verse falls inside a `VerseRangeHighlight`.
 * Reversed range bounds are normalized automatically so order does not matter.
 */
export function isVerseInRange(
  word: VerseRef,
  range: VerseRangeHighlight | null | undefined,
): boolean {
  if (!range) return false;
  if (range === "page") return true;
  const [start, end] =
    compareVerseRef(range.from, range.to) <= 0
      ? [range.from, range.to]
      : [range.to, range.from];
  return compareVerseRef(word, start) >= 0 && compareVerseRef(word, end) <= 0;
}

/** Contiguous runs of words matching a predicate, with line-edge flags for rounding. */
export function findWordRuns<T>(
  words: readonly T[],
  predicate: (word: T) => boolean,
): VerseRun[] {
  const runs: VerseRun[] = [];
  let index = 0;
  while (index < words.length) {
    if (!predicate(words[index])) {
      index += 1;
      continue;
    }
    const startIndex = index;
    while (index + 1 < words.length && predicate(words[index + 1])) {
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

/** Contiguous runs of words matching a verse, with line-edge flags for rounding. */
export function findVerseRuns<T extends VerseRef>(
  words: readonly T[],
  verse: VerseRef | null | undefined,
): VerseRun[] {
  if (!verse) return [];
  return findWordRuns(
    words,
    (word) => word.surah === verse.surah && word.verse === verse.verse,
  );
}

/** Contiguous runs of words falling inside a verse range or full page. */
export function findVerseRangeRuns<T extends VerseRef>(
  words: readonly T[],
  range: VerseRangeHighlight | null | undefined,
): VerseRun[] {
  if (!range) return [];
  return findWordRuns(words, (word) => isVerseInRange(word, range));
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
