import { readFileSync } from "fs";
import { describe, expect, it } from "vitest";
import type { PackIndex } from "../core/packs";
import { getLayout } from "./layouts";

function index(packId: string): PackIndex {
  return JSON.parse(
    readFileSync(`src/data/packs/text/${packId}/index.json`, "utf8"),
  ) as PackIndex;
}

describe("Qalun", () => {
  it("describes the printed edition", () => {
    const layout = getLayout("qalun-madani-unicode")!;
    expect(layout).toMatchObject({
      riwaya: "qalun",
      tariq: "default",
      encoding: "unicode",
      textEdition: "kfgqpc-qalun-v30",
      print: "madani-604",
      ayahSpace: "qalun-6214",
      pageCount: 604,
      ayahCount: 6214,
      bundled: false,
      platforms: { web: true, rn: false },
    });
    expect(layout.tajweed).toBeUndefined();
    expect(layout.text.id).toBe("qalun-v30-604");
    expect(layout.fonts.text.id).toBe("qalun-text");
  });

  it("indexes 6,214 ayat across 114 surahs", () => {
    const data = index("qalun-v30-604");
    expect(data.ayahCount).toBe(6214);
    expect(data.pageCount).toBe(604);
    expect(data.surahs).toHaveLength(114);
    expect(data.surahs.reduce((total, surah) => total + surah.ayahCount, 0)).toBe(
      6214,
    );
    expect(data.versePages["1:1"]).toBe(1);
  });
});
