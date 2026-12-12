import { describe, expect, it } from "vitest";
import { filterSurahs, normalizeSearchText, type SurahListItem } from "../surah-search";

const list: SurahListItem[] = [
  {
    id: 1,
    nameArabic: "الفَاتِحَة",
    nameSimple: "Al-Fatihah",
    versesCount: 7,
    startPage: 1,
  },
  {
    id: 18,
    nameArabic: "الكَهْف",
    nameSimple: "Al-Kahf",
    versesCount: 110,
    startPage: 293,
  },
];

describe("normalizeSearchText", () => {
  it("strips diacritics and unifies alef forms", () => {
    expect(normalizeSearchText("الْفَاتِحَة")).toBe(normalizeSearchText("الفاتحه"));
    expect(normalizeSearchText("أَحْمَد")).toBe("احمد");
  });

  it("ignores Latin case, spaces, hyphens and apostrophes", () => {
    expect(normalizeSearchText("Ali-'Imran")).toBe("aliimran");
  });
});

describe("filterSurahs", () => {
  it("finds a surah by Arabic name without the article", () => {
    expect(filterSurahs(list, "فاتحة").map((s) => s.id)).toEqual([1]);
  });

  it("finds a surah by Arabic name with diacritics", () => {
    expect(filterSurahs(list, "الكهف").map((s) => s.id)).toEqual([18]);
  });

  it("finds a surah by transliteration", () => {
    expect(filterSurahs(list, "kahf").map((s) => s.id)).toEqual([18]);
  });

  it("finds a surah by number", () => {
    expect(filterSurahs(list, "18").map((s) => s.id)).toEqual([18]);
    expect(filterSurahs(list, "1").map((s) => s.id)).toEqual([1]);
  });

  it("returns every surah for an empty query", () => {
    expect(filterSurahs(list, "")).toHaveLength(2);
  });
});
