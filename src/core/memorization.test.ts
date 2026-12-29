import { describe, expect, it } from "vitest";
import { isHeaderHidden, isWordHidden } from "./memorization";

const word1 = { id: 10, surah: 2, verse: 1, position: 1, charType: "word" as const };
const word2 = { id: 11, surah: 2, verse: 2, position: 1, charType: "word" as const };
const marker = { id: 12, surah: 2, verse: 2, position: 2, charType: "end" as const };
const word3 = { id: 20, surah: 2, verse: 5, position: 1, charType: "word" as const };

describe("isWordHidden", () => {
  it("returns false when hidden is disabled", () => {
    expect(isWordHidden(word1, 3, undefined)).toBe(false);
    expect(isWordHidden(word1, 3, null)).toBe(false);
    expect(isWordHidden(word1, 3, false)).toBe(false);
  });

  it("hides full page for true and 'page' while preserving ayah markers by default", () => {
    expect(isWordHidden(word1, 3, true)).toBe(true);
    expect(isWordHidden(word1, 3, "page")).toBe(true);
    expect(isWordHidden(marker, 3, true)).toBe(false);
    expect(isWordHidden(marker, 3, true, { hideAyahMarkers: true })).toBe(true);
  });

  it("hides line ranges including reversed bounds", () => {
    expect(isWordHidden(word1, 5, { lines: [4, 6] })).toBe(true);
    expect(isWordHidden(word1, 5, { lines: [6, 4] })).toBe(true);
    expect(isWordHidden(word1, 3, { lines: [4, 6] })).toBe(false);
  });

  it("hides verse ranges and explicit verse lists", () => {
    const range = { from: { surah: 2, verse: 1 }, to: { surah: 2, verse: 3 } };
    expect(isWordHidden(word1, 1, range)).toBe(true);
    expect(isWordHidden(word2, 1, range)).toBe(true);
    expect(isWordHidden(word3, 1, range)).toBe(false);

    const list = [
      { surah: 2, verse: 1 },
      { surah: 2, verse: 5 },
    ];
    expect(isWordHidden(word1, 1, list)).toBe(true);
    expect(isWordHidden(word2, 1, list)).toBe(false);
    expect(isWordHidden(word3, 1, list)).toBe(true);
  });

  it("supports arrays of mixed hidden targets", () => {
    const targets = [
      { lines: [1, 2] as const },
      { from: { surah: 2, verse: 5 }, to: { surah: 2, verse: 6 } },
    ];
    expect(isWordHidden(word1, 2, targets)).toBe(true);
    expect(isWordHidden(word2, 4, targets)).toBe(false);
    expect(isWordHidden(word3, 4, targets)).toBe(true);
  });

  it("lets revealedWords and revealedVerses punch through hidden", () => {
    expect(
      isWordHidden(word1, 1, "page", {
        revealedWords: [{ surah: 2, verse: 1, position: 1, id: 10 }],
      }),
    ).toBe(false);
    expect(
      isWordHidden(word2, 1, "page", {
        revealedWords: [{ surah: 2, verse: 1, position: 1 }],
      }),
    ).toBe(true);
    expect(
      isWordHidden(word2, 1, "page", {
        revealedVerses: [{ surah: 2, verse: 2 }],
      }),
    ).toBe(false);
    expect(
      isWordHidden(word3, 1, "page", {
        revealedVerses: [{ surah: 2, verse: 2 }],
      }),
    ).toBe(true);
  });
});

describe("isHeaderHidden", () => {
  it("stays false unless hideHeaders is true", () => {
    expect(isHeaderHidden(1, "page")).toBe(false);
    expect(isHeaderHidden(1, "page", false)).toBe(false);
  });

  it("hides headers for full page or matching line range only", () => {
    expect(isHeaderHidden(1, "page", true)).toBe(true);
    expect(isHeaderHidden(1, true, true)).toBe(true);
    expect(isHeaderHidden(2, { lines: [1, 3] }, true)).toBe(true);
    expect(isHeaderHidden(4, { lines: [1, 3] }, true)).toBe(false);
    expect(
      isHeaderHidden(1, { from: { surah: 2, verse: 1 }, to: { surah: 2, verse: 5 } }, true),
    ).toBe(false);
    expect(isHeaderHidden(1, [{ surah: 2, verse: 1 }], true)).toBe(false);
  });
});
