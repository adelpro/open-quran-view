import { describe, expect, it } from "vitest";
import { TAJWEED_COLORS, rnWordSegments, wordSegments } from "./word-tajweed";
import type { Word } from "./types";

const ZWJ = "\u200D";

const word = (text: string, tajweed?: [number, number, string][]): Word =>
  ({
    id: 1,
    position: 1,
    text,
    pageNumber: 1,
    charType: "word",
    surah: 1,
    verse: 1,
    tajweed,
  }) as Word;

const stripped = (segments: { text: string }[]) =>
  segments.map((segment) => segment.text).join("").split(ZWJ).join("");

describe("rnWordSegments", () => {
  it("leaves an unannotated word as one plain run", () => {
    expect(rnWordSegments(word("بِسْمِ"))).toEqual([
      { text: "بِسْمِ", rule: null, color: null },
    ]);
  });

  it("keeps combining marks attached to their base letter", () => {
    const segments = rnWordSegments(word("مِنْهُمْ", [[2, 4, "ikhfa"]]));
    expect(segments).toEqual([
      { text: `مِ${ZWJ}`, rule: null, color: null },
      {
        text: `${ZWJ}نْ${ZWJ}`,
        rule: "ikhfa",
        color: TAJWEED_COLORS.ikhfa,
      },
      { text: `${ZWJ}هُمْ`, rule: null, color: null },
    ]);
    expect(stripped(segments)).toBe("مِنْهُمْ");
  });

  it("does not split a lam-alif ligature and keeps the coloured rule", () => {
    const segments = rnWordSegments(word("لَا", [[0, 2, "madd_2"]]));
    expect(segments).toEqual([
      { text: "لَا", rule: "madd_2", color: TAJWEED_COLORS.madd_2 },
    ]);
  });

  it("uses precedence to pick the winning rule on a mixed lam-alif", () => {
    const mixed = word("لَا", [
      [0, 1, "ghunnah_mushaddadah"],
      [2, 3, "madd_lazim"],
    ]);
    expect(rnWordSegments(mixed)).toEqual([
      {
        text: "لَا",
        rule: "ghunnah_mushaddadah",
        color: TAJWEED_COLORS.ghunnah_mushaddadah,
      },
    ]);
    expect(rnWordSegments(mixed, ["madd", "ghunnah"])).toEqual([
      { text: "لَا", rule: "madd_lazim", color: TAJWEED_COLORS.madd_lazim },
    ]);
  });

  it("inserts ZWJ on both sides of a joining colour boundary", () => {
    const segments = rnWordSegments(word("بِسْمِ", [[0, 2, "ghunnah"]]));
    expect(segments).toEqual([
      {
        text: `بِ${ZWJ}`,
        rule: "ghunnah",
        color: TAJWEED_COLORS.ghunnah,
      },
      { text: `${ZWJ}سْمِ`, rule: null, color: null },
    ]);
    expect(stripped(segments)).toBe("بِسْمِ");
  });

  it("does not add ZWJ after a right-joining letter", () => {
    const segments = rnWordSegments(word("دَرَسَ", [[0, 2, "ghunnah"]]));
    expect(segments).toEqual([
      {
        text: "دَ",
        rule: "ghunnah",
        color: TAJWEED_COLORS.ghunnah,
      },
      { text: "رَسَ", rule: null, color: null },
    ]);
    expect(segments.map((segment) => segment.text).join("")).not.toContain(ZWJ);
  });

  it("keeps a leading combining mark without crashing", () => {
    expect(rnWordSegments(word("\u064Eب", [[0, 1, "ghunnah"]]))).toEqual([
      {
        text: "\u064E",
        rule: "ghunnah",
        color: TAJWEED_COLORS.ghunnah,
      },
      { text: "ب", rule: null, color: null },
    ]);
  });

  it("leaves wordSegments unchanged for the React and web views", () => {
    expect(wordSegments(word("مِنْهُمْ", [[2, 4, "ikhfa"]]))).toEqual([
      { text: "مِ", rule: null, color: null },
      { text: "نْ", rule: "ikhfa", color: TAJWEED_COLORS.ikhfa },
      { text: "هُمْ", rule: null, color: null },
    ]);
  });
});