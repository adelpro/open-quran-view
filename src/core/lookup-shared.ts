import type { Line, Page, Surah, Word } from "./types";

export type VerseLocation = {
  surah: number;
  verse: number;
  pageNumber: number;
  lineNumber: number;
  wordPosition: number;
};

export type NavigationInfo = {
  prevPage: number | null;
  nextPage: number | null;
  currentSurah: Surah | null;
  surahStartPage: number;
  surahEndPage: number;
};

export function parseVerseKeyFromLine(line: {
  metadata?: { verseKey?: string };
}): { surah: number; verse: number } {
  // Header and bismillah lines carry no verse key, so callers must tolerate
  // NaN rather than assume every line has one.
  const key = line.metadata?.verseKey;
  if (!key) return { surah: NaN, verse: NaN };
  const [surah, verse] = key.split(":").map(Number);
  return { surah, verse };
}

/** First line of `page` that belongs to `surah:verse`, with its first word. */
export function findVerseLine(
  page: Page,
  surah: number,
  verse: number,
): { line: Line; wordPosition: number } | null {
  for (const line of page.lines) {
    const parsed = parseVerseKeyFromLine(line);
    if (parsed.surah === surah && parsed.verse === verse) {
      return { line, wordPosition: line.words[0]?.position ?? 0 };
    }
  }
  return null;
}

/** Location of the first word of a page. */
export function firstVerseLocation(page: Page): VerseLocation | null {
  const firstLine = page.lines.find((line) => line.words.length > 0);
  if (!firstLine) return null;
  // `metadata.verseKey` names the line's closing verse in some packs, so the
  // first word carries the verse the page really opens with.
  const firstWord =
    firstLine.words.find((word) => word.charType === "word") ??
    firstLine.words[0];
  const fallback = parseVerseKeyFromLine(firstLine);
  const surah = Number.isInteger(firstWord.surah) ? firstWord.surah : fallback.surah;
  const verse = Number.isInteger(firstWord.verse) ? firstWord.verse : fallback.verse;
  return {
    surah,
    verse,
    pageNumber: page.pageNumber,
    lineNumber: firstLine.lineNumber,
    wordPosition: firstWord.position > 1 ? firstWord.position : 1,
  };
}

/** Location of the last ayah marker on a page, falling back to its last word. */
export function lastVerseLocation(page: Page): VerseLocation | null {
  if (page.lines.length === 0) return null;
  const lastLine = page.lines[page.lines.length - 1];
  const endWord = lastLine.words.find((word) => word.charType === "end");
  const word = endWord ?? lastLine.words[lastLine.words.length - 1];
  if (!word) return null;
  const { surah, verse } = parseVerseKeyFromLine(lastLine);
  return {
    surah,
    verse,
    pageNumber: page.pageNumber,
    lineNumber: lastLine.lineNumber,
    wordPosition: word.position,
  };
}

export function wordLocation(word: Word, verseKey?: string): VerseLocation {
  if (verseKey) {
    const [surah, verse] = verseKey.split(":").map(Number);
    return {
      surah,
      verse,
      pageNumber: word.pageNumber,
      lineNumber: 0,
      wordPosition: word.position,
    };
  }
  return {
    surah: 0,
    verse: 0,
    pageNumber: word.pageNumber,
    lineNumber: 0,
    wordPosition: word.position,
  };
}
