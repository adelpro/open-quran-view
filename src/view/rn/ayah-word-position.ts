import type { Word } from "../../core/types";

type LineLike = { words: Word[] };

/**
 * Number every `word` of each ayah continuously across the lines of a page.
 *
 * Some packs restart `Word.position` on every line, so a word on the second line
 * of an ayah reports 1 again. The tafsir dataset, audio word timings and
 * `highlightedWords` all key on the index inside the ayah, so count in reading
 * order. A page that opens mid-ayah continues from the pack's own position when
 * the pack numbers continuously.
 */
export function assignAyahWordPositions(lines: readonly LineLike[]): void {
  const counts = new Map<string, number>();
  for (const line of lines) {
    for (const word of line.words) {
      if (word.charType !== "word") {
        word.ayahWordPosition = 0;
        continue;
      }
      const key = `${word.surah}:${word.verse}`;
      const previous = counts.get(key);
      const next =
        previous === undefined
          ? word.position > 1
            ? word.position
            : 1
          : previous + 1;
      counts.set(key, next);
      word.ayahWordPosition = next;
    }
  }
}
