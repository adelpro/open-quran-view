import { describe, expect, it } from "vitest";
import { findVerseRuns, unionRect } from "./verse-highlight";

const words = [
  { surah: 2, verse: 5 },
  { surah: 2, verse: 6 },
  { surah: 2, verse: 6 },
  { surah: 3, verse: 6 },
  { surah: 2, verse: 6 },
];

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

describe("unionRect", () => {
  it("returns null for no rects and the bounding box otherwise", () => {
    expect(unionRect([])).toBeNull();
    expect(unionRect([
      { left: 10, top: 5, width: 20, height: 10 },
      { left: 50, top: 7, width: 10, height: 12 },
    ])).toEqual({ left: 10, top: 5, width: 50, height: 14 });
  });
});
