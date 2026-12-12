import { describe, expect, it } from "vitest";
import {
  DEFAULT_SURAH_NAME_FONT,
  getSurahNameFont,
  listSurahNameFonts,
  resolveSurahName,
  surahNameCode,
} from "./surah-name-fonts";

describe("surah-name font registry", () => {
  it("defaults to v4 under the legacy family", () => {
    expect(DEFAULT_SURAH_NAME_FONT).toBe("v4");
    expect(getSurahNameFont().id).toBe("v4");
    expect(getSurahNameFont().family).toBe("SurahNameFont");
  });

  it("falls back to v4 for an unknown or empty id", () => {
    expect(getSurahNameFont("nope").id).toBe("v4");
    expect(getSurahNameFont(null).id).toBe("v4");
  });

  it("lists the three faces in v4, v2, qul order", () => {
    expect(listSurahNameFonts().map((font) => font.id)).toEqual([
      "v4",
      "v2",
      "qul",
    ]);
  });

  it("pads plain codes to three digits", () => {
    expect(surahNameCode("v4", 1)).toBe("surah001");
    expect(surahNameCode("v2", 10)).toBe("surah010");
    expect(surahNameCode("v4", 114)).toBe("surah114");
  });

  it("hyphenates QUL codes", () => {
    expect(surahNameCode("qul", 2)).toBe("surah-002");
    expect(surahNameCode("qul", 114)).toBe("surah-114");
  });

  it("falls back to v4 for QUL surah 1", () => {
    expect(resolveSurahName("qul", 1)).toEqual({
      family: "SurahNameFont",
      code: "surah001",
    });
  });

  it("keeps QUL for surahs it has", () => {
    expect(resolveSurahName("qul", 2)).toEqual({
      family: "SurahNameQul",
      code: "surah-002",
    });
  });

  it("resolves v2 normally", () => {
    expect(resolveSurahName("v2", 3)).toEqual({
      family: "SurahNameV2",
      code: "surah003",
    });
  });
});
