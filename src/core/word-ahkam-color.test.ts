import { describe, expect, it } from "vitest";
import { TAJWEED_COLORS, wordAhkamColor } from "./word-tajweed";
import type { Word } from "./types";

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

describe("wordAhkamColor", () => {
  it("leaves an unannotated word uncoloured", () => {
    expect(wordAhkamColor(word("بِسْمِ"))).toBeNull();
  });

  it("uses the rule that covers the whole word", () => {
    expect(wordAhkamColor(word("بِسْمِ", [[0, 4, "iqlab"]]))).toBe(
      TAJWEED_COLORS.iqlab,
    );
  });

  it("picks the rule covering most of the letters", () => {
    // 3 codepoints of madd against 1 of ghunnah.
    expect(wordAhkamColor(word("بِسْمِ", [
      [0, 3, "madd_6"],
      [3, 4, "ghunnah"],
    ]))).toBe(TAJWEED_COLORS.madd_6);
  });

  it("breaks a tie with the pack's precedence order", () => {
    const ties: [number, number, string][] = [
      [0, 2, "madd_lazim"],
      [2, 4, "taqlil"],
    ];
    // Without precedence every rule ranks the same, so the first one counted
    // keeps the word.
    expect(wordAhkamColor(word("بِسْمِ", ties))).toBe(
      TAJWEED_COLORS.madd_lazim,
    );
    // Warsh ranks taqlil above madd.
    expect(
      wordAhkamColor(word("بِسْمِ", ties), [
        "taqlil",
        "hamz",
        "lam_raa",
        "qalqalah",
        "iqlab",
        "ikhfa",
        "idgham",
        "ghunnah",
        "madd",
      ]),
    ).toBe(TAJWEED_COLORS.taqlil);
  });

  it("returns null for a rule the palette leaves uncoloured", () => {
    expect(wordAhkamColor(word("بِسْمِ", [[0, 4, "hamzat_wasl"]]))).toBeNull();
  });
});
