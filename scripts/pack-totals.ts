import type { PackTotals } from "../src/core/packs";
import type { Page } from "../src/core/types";

/**
 * Counts a pack's pages, lines, text lines, words and ayahs.
 *
 * Ayah markers are word entries in the data but not words; the docs count
 * 77,429 words + 6,236 markers, so the split is explicit here and in
 * `scripts/text-pack-totals.ts`.
 */
export function computeTotals(pages: Page[]): PackTotals {
  let lines = 0;
  let textLines = 0;
  let words = 0;
  let ayahs = 0;
  for (const page of pages) {
    for (const line of page.lines) {
      lines++;
      if ((line.lineType ?? "text") === "text") textLines++;
      for (const word of line.words) {
        if (word.charType === "end") ayahs++;
        else words++;
      }
    }
  }
  return { pages: pages.length, lines, textLines, words, ayahs };
}
