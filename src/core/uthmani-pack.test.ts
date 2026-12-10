import { readFileSync, readdirSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import type { Word } from "./types";
import { wordSegments } from "./word-tajweed";

const root = process.cwd();
const packDir = join(root, "src/data/packs/text/hafs-uthmani-604");

function pages() {
  const dir = join(packDir, "pages");
  return readdirSync(dir)
    .filter((file) => file.endsWith(".json"))
    .sort()
    .map((file) => JSON.parse(readFileSync(join(dir, file), "utf8")));
}

describe("committed Uthmani pack", () => {
  const manifest = JSON.parse(readFileSync(join(packDir, "manifest.json"), "utf8"));
  const all = pages();

  it("ships the printed grid", () => {
    expect(manifest.pack).toBe("hafs-uthmani-604");
    expect(manifest.totals).toEqual({
      pages: 604,
      lines: 9028,
      textLines: 8820,
      words: 77429,
      ayahs: 6236,
    });
    expect(all).toHaveLength(604);
  });

  it("keeps every ahkam run inside its word", { timeout: 30_000 }, () => {
    let runs = 0;
    for (const page of all) {
      for (const line of page.lines) {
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
    }
    expect(runs).toBeGreaterThan(60_000);
  });

  it("keeps the merged 37:130 box readable", () => {
    const word = (all
      .flatMap((page) => page.lines)
      .flatMap((line) => line.words as Word[])
      .find((w) => w.surah === 37 && w.verse === 130 && w.position === 3));
    expect(word?.text).toBe("إِلْ يَاسِينَ");
    expect(word?.tajweed?.length).toBeGreaterThan(0);
  });
});

describe("wordSegments", () => {
  const word = (text: string, tajweed?: [number, number, string][]): Word => ({
    id: 1,
    position: 1,
    text,
    pageNumber: 1,
    charType: "word",
    surah: 1,
    verse: 1,
    ...(tajweed ? { tajweed } : {}),
  });

  it("returns one plain segment without ahkam", () => {
    expect(wordSegments(word("بِسۡمِ"))).toEqual([
      { text: "بِسۡمِ", rule: null, color: null },
    ]);
  });

  it("splits on rule boundaries and colours known rules", () => {
    const segments = wordSegments(word("abcde", [[1, 3, "ghunnah"]]));
    expect(segments.map((s) => s.text)).toEqual(["a", "bc", "de"]);
    expect(segments[1].color).toBeTruthy();
    expect(segments[0].color).toBeNull();
  });

  it("lets the later range win where two overlap", () => {
    const segments = wordSegments(
      word("abcd", [
        [0, 3, "madd_2"],
        [1, 2, "iqlab"],
      ]),
    );
    expect(segments.map((s) => [s.text, s.rule])).toEqual([
      ["a", "madd_2"],
      ["b", "iqlab"],
      ["c", "madd_2"],
      ["d", null],
    ]);
  });
});
