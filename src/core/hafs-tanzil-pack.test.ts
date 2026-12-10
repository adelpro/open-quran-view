import { readFileSync, readdirSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import type { Word } from "./types";

const root = process.cwd();
const dir = join(root, "src/data/packs/text/hafs-tanzil-604");

function pages() {
  const pagesDir = join(dir, "pages");
  return readdirSync(pagesDir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => JSON.parse(readFileSync(join(pagesDir, f), "utf8")));
}

describe("hafs-tanzil-604", () => {
  const manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
  const all = pages();
  const lines = all.flatMap((p) => p.lines);

  it("carries the King Fahd printed grid", () => {
    expect(manifest.totals).toEqual({
      pages: 604,
      lines: 9046,
      textLines: 8820,
      words: 77429,
      ayahs: 6236,
    });
    expect(lines.filter((l) => l.lineType === "header")).toHaveLength(114);
    expect(lines.filter((l) => l.lineType === "bismillah")).toHaveLength(112);
  });

  it("keeps every ahkam range inside its word", { timeout: 30_000 }, () => {
    let runs = 0;
    for (const line of lines) {
      for (const word of line.words as Word[]) {
        if (!word.tajweed) continue;
        const length = Array.from(word.text).length;
        let cursor = 0;
        for (const [start, end, rule] of word.tajweed) {
          expect(rule.length).toBeGreaterThan(0);
          expect(start).toBeGreaterThanOrEqual(cursor);
          expect(end).toBeGreaterThan(start);
          expect(end).toBeLessThanOrEqual(length);
          cursor = start;
          runs++;
        }
      }
    }
    expect(runs).toBe(70_085);
  });
});
