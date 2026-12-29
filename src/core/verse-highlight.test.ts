import { describe, expect, it } from "vitest";
import {
  compareVerseRef,
  findVerseRangeRuns,
  findVerseRuns,
  findWordRuns,
  isVerseInRange,
  unionRect,
} from "./verse-highlight";

const words = [
  { surah: 2, verse: 5 },
  { surah: 2, verse: 6 },
  { surah: 2, verse: 6 },
  { surah: 3, verse: 6 },
  { surah: 2, verse: 6 },
];

describe("compareVerseRef", () => {
  it("orders by surah then verse", () => {
    expect(compareVerseRef({ surah: 2, verse: 5 }, { surah: 2, verse: 6 })).toBeLessThan(0);
    expect(compareVerseRef({ surah: 2, verse: 6 }, { surah: 2, verse: 6 })).toBe(0);
    expect(compareVerseRef({ surah: 2, verse: 286 }, { surah: 3, verse: 1 })).toBeLessThan(0);
    expect(compareVerseRef({ surah: 3, verse: 1 }, { surah: 2, verse: 286 })).toBeGreaterThan(0);
  });
});

describe("isVerseInRange", () => {
  it("returns false for null/undefined and true for 'page'", () => {
    expect(isVerseInRange({ surah: 1, verse: 1 }, null)).toBe(false);
    expect(isVerseInRange({ surah: 1, verse: 1 }, undefined)).toBe(false);
    expect(isVerseInRange({ surah: 114, verse: 6 }, "page")).toBe(true);
  });

  it("matches single-surah and cross-surah inclusive ranges", () => {
    const single = { from: { surah: 2, verse: 2 }, to: { surah: 2, verse: 4 } };
    expect(isVerseInRange({ surah: 2, verse: 1 }, single)).toBe(false);
    expect(isVerseInRange({ surah: 2, verse: 2 }, single)).toBe(true);
    expect(isVerseInRange({ surah: 2, verse: 3 }, single)).toBe(true);
    expect(isVerseInRange({ surah: 2, verse: 4 }, single)).toBe(true);
    expect(isVerseInRange({ surah: 2, verse: 5 }, single)).toBe(false);

    const cross = { from: { surah: 112, verse: 3 }, to: { surah: 114, verse: 2 } };
    expect(isVerseInRange({ surah: 112, verse: 2 }, cross)).toBe(false);
    expect(isVerseInRange({ surah: 112, verse: 4 }, cross)).toBe(true);
    expect(isVerseInRange({ surah: 113, verse: 1 }, cross)).toBe(true);
    expect(isVerseInRange({ surah: 114, verse: 2 }, cross)).toBe(true);
    expect(isVerseInRange({ surah: 114, verse: 3 }, cross)).toBe(false);
  });

  it("normalizes reversed bounds", () => {
    const reversed = { from: { surah: 2, verse: 5 }, to: { surah: 2, verse: 2 } };
    expect(isVerseInRange({ surah: 2, verse: 3 }, reversed)).toBe(true);
    expect(isVerseInRange({ surah: 2, verse: 1 }, reversed)).toBe(false);
    expect(isVerseInRange({ surah: 2, verse: 6 }, reversed)).toBe(false);
  });
});

describe("findWordRuns", () => {
  it("groups arbitrary contiguous matches", () => {
    expect(findWordRuns([1, 2, 3, 4, 5], (n) => n % 2 === 1)).toEqual([
      { startIndex: 0, endIndex: 0, isStart: true, isEnd: false },
      { startIndex: 2, endIndex: 2, isStart: false, isEnd: false },
      { startIndex: 4, endIndex: 4, isStart: false, isEnd: true },
    ]);
  });
});

describe("findVerseRuns", () => {
  it("finds contiguous matching runs with line-edge flags", () => {
    expect(findVerseRuns(words, { surah: 2, verse: 6 })).toEqual([
      { startIndex: 1, endIndex: 2, isStart: false, isEnd: false },
      { startIndex: 4, endIndex: 4, isStart: false, isEnd: true },
    ]);
  });

  it("flags a run that starts at the first word", () => {
    expect(findVerseRuns(words, { surah: 2, verse: 5 })).toEqual([
      { startIndex: 0, endIndex: 0, isStart: true, isEnd: false },
    ]);
  });

  it("returns [] for null or missing verse and does not bridge a different surah", () => {
    expect(findVerseRuns(words, null)).toEqual([]);
    expect(findVerseRuns([{ surah: 2, verse: 6 }, { surah: 3, verse: 6 }], { surah: 2, verse: 6 }))
      .toEqual([{ startIndex: 0, endIndex: 0, isStart: true, isEnd: false }]);
  });
});

describe("findVerseRangeRuns", () => {
  it("returns [] for null/undefined and full span for 'page'", () => {
    expect(findVerseRangeRuns(words, null)).toEqual([]);
    expect(findVerseRangeRuns(words, "page")).toEqual([
      { startIndex: 0, endIndex: 4, isStart: true, isEnd: true },
    ]);
  });

  it("groups contiguous words inside a range and splits gaps", () => {
    expect(
      findVerseRangeRuns(words, {
        from: { surah: 2, verse: 5 },
        to: { surah: 2, verse: 6 },
      }),
    ).toEqual([
      { startIndex: 0, endIndex: 2, isStart: true, isEnd: false },
      { startIndex: 4, endIndex: 4, isStart: false, isEnd: true },
    ]);
  });
});

describe("unionRect", () => {
  it("returns null for no rects and the bounding box otherwise", () => {
    expect(unionRect([])).toBeNull();
    expect(unionRect([
      { left: 10, top: 5, width: 20, height: 10 },
      { left: 50, top: 7, width: 10, height: 12 },
    ])).toEqual({ left: 10, top: 5, width: 50, height: 14 });
  });
});
