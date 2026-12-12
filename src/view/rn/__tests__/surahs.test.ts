import { describe, expect, it, vi } from "vitest";
import { getPackIndexFromJson } from "../../../core/data-loader.rn";
import { getPageRangeForSurah, listSurahs } from "../../../core/lookup.rn";

vi.mock("../../../core/data-loader.rn", () => ({ getPackIndexFromJson: vi.fn() }));

describe("listSurahs", () => {
  it("returns the 114 surahs in order", () => {
    const surahs = listSurahs();
    expect(surahs).toHaveLength(114);
    expect(surahs.map((s) => s.id)).toEqual(
      Array.from({ length: 114 }, (_, i) => i + 1),
    );
    expect(surahs[0]).toMatchObject({ id: 1, nameSimple: "Al-Fatihah" });
    expect(surahs[113].id).toBe(114);
  });
});

describe("getPageRangeForSurah", () => {
  it("reads the layout's pack index", async () => {
    vi.mocked(getPackIndexFromJson).mockReturnValue({
      surahs: [{ surah: 2, startPage: 2, endPage: 49 }],
    } as never);
    await expect(
      getPageRangeForSurah(2, "hafs-tanzil-unicode"),
    ).resolves.toEqual([2, 49]);
    await expect(
      getPageRangeForSurah(999, "hafs-tanzil-unicode"),
    ).resolves.toBeNull();
  });
});
