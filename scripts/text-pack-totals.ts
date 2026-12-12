import type { PackTotals } from "../src/core/packs";

/** Counts that must not move silently. Update them in the same commit as the data. */
export const EXPECTED: Record<string, PackTotals | undefined> = {
  "hafs-tanzil-604": { pages: 604, lines: 9046, textLines: 8820, words: 77429, ayahs: 6236 },
  "hafs-madani-print-604": { pages: 604, lines: 9046, textLines: 8820, words: 77429, ayahs: 6236 },
  // same 604-page grid.
  "warsh-v30-604": { pages: 604, lines: 9046, textLines: 8819, words: 77427, ayahs: 6214 },
  // The printed twin: same characters, no ahkam layer.
  "warsh-v30-print-604": { pages: 604, lines: 9046, textLines: 8819, words: 77427, ayahs: 6214 },
  // Qalun shares Warsh's 6,214 ayah space but not its words.
  "qalun-v30-604": { pages: 604, lines: 9046, textLines: 8819, words: 77427, ayahs: 6214 },
  "susi-v30-604": { pages: 604, lines: 9046, textLines: 8819, words: 77427, ayahs: 6218 },
  "shubah-v30-604": { pages: 604, lines: 9046, textLines: 8820, words: 77432, ayahs: 6236 },
  "bazzi-v30-604": { pages: 604, lines: 9046, textLines: 8820, words: 77429, ayahs: 6220 },
  "duri-v20-604": { pages: 604, lines: 9046, textLines: 8819, words: 77425, ayahs: 6217 },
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
