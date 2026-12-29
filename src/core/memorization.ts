import type { CharType, WordLocation } from "./types";
import { isVerseInRange, type VerseRange, type VerseRef } from "./verse-highlight";
import { matchesWordLocation, type MatchableWord } from "./word-location";

export type MaskStyle = "blank" | "underline" | "blur";

export type HiddenTarget =
  | boolean
  | "page"
  | VerseRange
  | { lines: readonly [number, number] }
  | readonly VerseRef[];

export type HiddenInput = HiddenTarget | readonly HiddenTarget[] | null | undefined;

export type HiddenOptions = {
  revealedWords?: readonly WordLocation[];
  revealedVerses?: readonly VerseRef[];
  hideAyahMarkers?: boolean;
};

function isVerseRefObject(value: unknown): value is VerseRef {
  return (
    typeof value === "object" &&
    value !== null &&
    !("from" in value) &&
    !("to" in value) &&
    !("lines" in value) &&
    typeof (value as VerseRef).surah === "number" &&
    typeof (value as VerseRef).verse === "number"
  );
}

function isVerseRangeObject(value: unknown): value is VerseRange {
  return (
    typeof value === "object" &&
    value !== null &&
    "from" in value &&
    "to" in value &&
    isVerseRefObject((value as VerseRange).from) &&
    isVerseRefObject((value as VerseRange).to)
  );
}

function isLinesTarget(value: unknown): value is { lines: readonly [number, number] } {
  return (
    typeof value === "object" &&
    value !== null &&
    "lines" in value &&
    Array.isArray((value as { lines: unknown }).lines) &&
    (value as { lines: unknown[] }).lines.length === 2
  );
}

function isVerseRefArray(value: readonly unknown[]): value is readonly VerseRef[] {
  return value.length > 0 && value.every(isVerseRefObject);
}

function matchesTarget(
  word: VerseRef,
  lineNumber: number,
  target: HiddenTarget,
): boolean {
  if (target === false) return false;
  if (target === true || target === "page") return true;
  if (Array.isArray(target)) {
    return target.some(
      (item) =>
        isVerseRefObject(item) &&
        word.surah === item.surah &&
        word.verse === item.verse,
    );
  }
  if (isLinesTarget(target)) {
    const [a, b] = target.lines;
    const min = Math.min(a, b);
    const max = Math.max(a, b);
    return lineNumber >= min && lineNumber <= max;
  }
  if (isVerseRangeObject(target)) {
    return isVerseInRange(word, target);
  }
  return false;
}

/**
 * Returns whether a word on `lineNumber` should be masked for memorisation.
 * Ayah markers (`charType === "end"`) remain visible unless `hideAyahMarkers`
 * is true. `revealedWords` and `revealedVerses` punch through `hidden`.
 */
export function isWordHidden(
  word: MatchableWord & { charType?: CharType },
  lineNumber: number,
  hidden: HiddenInput,
  options?: HiddenOptions,
): boolean {
  if (hidden == null || hidden === false) return false;
  if (word.charType === "end" && !options?.hideAyahMarkers) return false;

  let matched = false;
  if (Array.isArray(hidden)) {
    if (isVerseRefArray(hidden)) {
      matched = matchesTarget(word, lineNumber, hidden);
    } else {
      matched = (hidden as readonly HiddenTarget[]).some((target) =>
        matchesTarget(word, lineNumber, target),
      );
    }
  } else {
    matched = matchesTarget(word, lineNumber, hidden as HiddenTarget);
  }

  if (!matched) return false;

  if (
    options?.revealedWords?.some((loc) => matchesWordLocation(word, loc))
  ) {
    return false;
  }
  if (
    options?.revealedVerses?.some(
      (v) => v.surah === word.surah && v.verse === word.verse,
    )
  ) {
    return false;
  }
  return true;
}

function headerMatchesTarget(lineNumber: number, target: HiddenTarget): boolean {
  if (target === true || target === "page") return true;
  if (isLinesTarget(target)) {
    const [a, b] = target.lines;
    return lineNumber >= Math.min(a, b) && lineNumber <= Math.max(a, b);
  }
  return false;
}

/**
 * Returns whether a header or bismillah line should be masked.
 * Only masks when `hideHeaders` is explicitly true and `hidden` covers the
 * full page or a `{ lines }` range containing `lineNumber`.
 */
export function isHeaderHidden(
  lineNumber: number,
  hidden: HiddenInput,
  hideHeaders?: boolean,
): boolean {
  if (!hideHeaders || hidden == null || hidden === false) return false;
  if (Array.isArray(hidden)) {
    if (isVerseRefArray(hidden)) return false;
    return (hidden as readonly HiddenTarget[]).some((target) =>
      headerMatchesTarget(lineNumber, target),
    );
  }
  return headerMatchesTarget(lineNumber, hidden as HiddenTarget);
}
