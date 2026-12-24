import type { WordLocation } from "./types";

export type MatchableWord = {
  id?: number;
  surah: number;
  verse: number;
  position: number;
};

/** Match by pack-unique id when the location carries one, else by the position key. */
export function matchesWordLocation(word: MatchableWord, location: WordLocation): boolean {
  if (location.id != null) return word.id === location.id;
  return (
    word.surah === location.surah &&
    word.verse === location.verse &&
    word.position === location.position
  );
}

/** A word is highlighted by selectedWordId or by any highlightedWords entry. */
export function isWordHighlighted(
  word: MatchableWord,
  highlightedWords: readonly WordLocation[] | undefined,
  selectedWordId?: number | null,
): boolean {
  if (selectedWordId != null && word.id === selectedWordId) return true;
  return highlightedWords?.some((location) => matchesWordLocation(word, location)) ?? false;
}
