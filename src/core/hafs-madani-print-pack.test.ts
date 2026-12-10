import { readFileSync, readdirSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import type { Word } from "./types";

const dir = join(process.cwd(), "src/data/packs/text/hafs-madani-print-604");
const manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
const pages = readdirSync(join(dir, "pages"))
  .filter((f) => f.endsWith(".json"))
  .sort()
  .map((f) => JSON.parse(readFileSync(join(dir, "pages", f), "utf8")));
const words = pages.flatMap((p) => p.lines).flatMap((l) => l.words as Word[]);

describe("hafs-madani-print-604", () => {
  it("carries the printed grid and the printed text", () => {
    expect(manifest.totals).toEqual({
      pages: 604,
      lines: 9046,
      textLines: 8820,
      words: 77429,
      ayahs: 6236,
    });
  });

  it("ships no ahkam layer", () => {
    expect(words.some((w) => w.tajweed !== undefined)).toBe(false);
  });

  it("keeps the printed spelling where Tanzil differs", () => {
    // The print writes سُكُون as U+06E1 and splits بَعۡدَ مَا.
    const word = words.find((w) => w.surah === 2 && w.verse === 181 && w.position === 3);
    expect(word?.text).toContain("بَعۡدَ مَا");
  });
});
