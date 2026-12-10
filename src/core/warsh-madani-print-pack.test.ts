import { readFileSync, readdirSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import type { Word } from "./types";

const dir = join(process.cwd(), "src/data/packs/text/warsh-madani-print-604");
const manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
const words = readdirSync(join(dir, "pages"))
  .filter((f) => f.endsWith(".json"))
  .sort()
  .flatMap((f) => JSON.parse(readFileSync(join(dir, "pages", f), "utf8")).lines)
  .flatMap((l) => l.words as Word[]);

describe("warsh-madani-print-604", () => {
  it("carries the printed page", () => {
    expect(manifest.totals).toEqual({
      pages: 604,
      lines: 9046,
      textLines: 8819,
      words: 77425,
      ayahs: 6214,
    });
  });

  it("ships no ahkam layer", () => {
    expect(words.some((w) => w.tajweed !== undefined)).toBe(false);
  });
});
