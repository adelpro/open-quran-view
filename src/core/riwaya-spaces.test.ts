import { readFileSync } from "fs";
import { expect, it } from "vitest";
import { LAYOUT_IDS, type LayoutId } from "../registry/ids";
import { LAYOUTS } from "../registry/layouts";
import type { PackIndex } from "./packs";

function index(layout: LayoutId): PackIndex {
  return JSON.parse(
    readFileSync(
      `src/data/packs/text/${LAYOUTS[layout].text.id}/index.json`,
      "utf8",
    ),
  ) as PackIndex;
}

it("keeps Susi's split verse out of Hafs", () => {
  expect(index("susi-madani-unicode").versePages["67:31"]).toBeDefined();
  expect(index("hafs-madani-unicode").versePages["67:31"]).toBeUndefined();
  expect(index("hafs-madani-unicode").versePages["67:30"]).toBeDefined();
});

it("gives every layout one consistent ayah space", () => {
  for (const id of LAYOUT_IDS) {
    const layout = LAYOUTS[id];
    const data = index(id);
    expect(data.ayahCount, id).toBe(layout.ayahCount);
    expect(data.pageCount, id).toBe(layout.pageCount);
    expect(data.surahs, id).toHaveLength(114);
    expect(
      data.surahs.reduce((total, surah) => total + surah.ayahCount, 0),
      id,
    ).toBe(layout.ayahCount);
    for (const [key, page] of Object.entries(data.versePages)) {
      const [surah, verse] = key.split(":").map(Number);
      expect(surah, `${id} ${key}`).toBeGreaterThanOrEqual(1);
      expect(surah, `${id} ${key}`).toBeLessThanOrEqual(114);
      expect(verse, `${id} ${key}`).toBeGreaterThanOrEqual(1);
      expect(page, `${id} ${key}`).toBeGreaterThanOrEqual(1);
      expect(page, `${id} ${key}`).toBeLessThanOrEqual(layout.pageCount);
    }
  }
  // Nine packs x ~6,200 verse keys: asserting them all is slower than the
  // 5 s default once the suite runs in parallel.
}, 30_000);
