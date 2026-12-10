import type { PackTotals } from "../src/core/packs";

/** Counts that must not move silently. Update them in the same commit as the data. */
export const EXPECTED: Record<string, PackTotals | undefined> = {
  "hafs-madani-604": { pages: 604, lines: 9028, textLines: 8820, words: 77429, ayahs: 6236 },
  "hafs-madani-604-unicode": { pages: 604, lines: 9028, textLines: 8820, words: 77429, ayahs: 6236 },
  "hafs-madani-604-tajweed": { pages: 604, lines: 9028, textLines: 8820, words: 77429, ayahs: 6236 },
};

export function assertTextPackTotals(packId: string, totals: PackTotals | undefined): void {
  const expected = EXPECTED[packId];
  if (!expected) return;
  for (const key of Object.keys(expected) as (keyof PackTotals)[]) {
    if (totals?.[key] !== expected[key]) {
      throw new Error(
        `${packId}: expected ${key}=${expected[key]}, found ${totals?.[key]}. ` +
          "Update EXPECTED in scripts/text-pack-totals.ts together with the data.",
      );
    }
  }
}
