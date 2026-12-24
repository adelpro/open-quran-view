import { describe, expect, it } from "vitest";
import { isWordHighlighted, matchesWordLocation } from "./word-location";

const word = { id: 42, surah: 2, verse: 255, position: 4 };

describe("matchesWordLocation", () => {
  it("matches by id when the location carries one, ignoring the key", () => {
    expect(matchesWordLocation(word, { surah: 9, verse: 9, position: 9, id: 42 })).toBe(true);
    expect(matchesWordLocation(word, { surah: 2, verse: 255, position: 4, id: 7 })).toBe(false);
  });

  it("falls back to surah/verse/position when id is omitted", () => {
    expect(matchesWordLocation(word, { surah: 2, verse: 255, position: 4 })).toBe(true);
    expect(matchesWordLocation(word, { surah: 2, verse: 255, position: 5 })).toBe(false);
  });
});

describe("isWordHighlighted", () => {
  it("matches a selected word id and ignores null/undefined", () => {
    expect(isWordHighlighted(word, [], 42)).toBe(true);
    expect(isWordHighlighted(word, [], null)).toBe(false);
    expect(isWordHighlighted(word, undefined, undefined)).toBe(false);
  });

  it("matches any highlightedWords entry by the shared rule", () => {
    expect(isWordHighlighted(word, [{ surah: 1, verse: 1, position: 1, id: 42 }])).toBe(true);
    expect(isWordHighlighted(word, [{ surah: 2, verse: 255, position: 4 }])).toBe(true);
    expect(isWordHighlighted(word, [{ surah: 2, verse: 255, position: 5 }])).toBe(false);
  });
});
