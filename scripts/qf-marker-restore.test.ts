import { describe, expect, it } from "vitest";
import type { QfApiWord, QfPageResponse } from "./qf-api";
import {
  restoreMarkers,
  SAJDAH_MARK,
  type SlotPlan,
} from "./qf-marker-restore";

const word = (
  id: number,
  position: number,
  charType: "word" | "end",
  textUthmani: string,
  textUthmaniTajweed = textUthmani,
): QfApiWord => ({
  id,
  position,
  page_number: 1,
  line_number: 1,
  char_type_name: charType,
  text_uthmani: textUthmani,
  text_uthmani_tajweed: textUthmaniTajweed,
});

const page = (words: QfApiWord[]): QfPageResponse => ({
  verses: [{ id: 1, verse_key: "1:1", chapter_id: 1, words }],
});

describe("restoreMarkers", () => {
  it("leaves a numeric marker alone", () => {
    const plans = new Map<number, SlotPlan>([
      [1, { text: "بِسْمِ", ranges: [] }],
      [2, { text: "١", ranges: [] }],
    ]);
    const corrections = restoreMarkers(
      page([word(1, 1, "word", "بِسْمِ"), word(2, 2, "end", "١")]),
      1,
      plans,
    );
    expect(corrections).toEqual([]);
    expect(plans.get(2)).toEqual({ text: "١", ranges: [] });
  });

  it("joins a sajdah sign to the word and restores the number", () => {
    const plans = new Map<number, SlotPlan>([
      [1, { text: "وَٱقۡتَرِب", ranges: [] }],
      [2, { text: SAJDAH_MARK, ranges: [] }],
    ]);
    const corrections = restoreMarkers(
      page([
        word(1, 1, "word", "وَٱقْتَرِب ۩", "وَٱقۡتَرِب"),
        word(2, 2, "end", "١٩", SAJDAH_MARK),
      ]),
      1,
      plans,
    );
    expect(plans.get(1)?.text).toBe("وَٱقۡتَرِب۩");
    expect(plans.get(2)).toEqual({ text: "١٩", ranges: [] });
    expect(corrections).toEqual([
      { ayah: "1:1", position: 1, token: SAJDAH_MARK, marker: "١٩" },
    ]);
  });

  it("joins a stray word with a space and shifts its runs", () => {
    const plans = new Map<number, SlotPlan>([
      [1, { text: "وَهُمۡ", ranges: [{ start: 3, end: 5, rule: "ghunnah" }] }],
      [2, { text: "يَنظُرُونَ", ranges: [{ start: 1, end: 3, rule: "ikhafa" }] }],
    ]);
    const corrections = restoreMarkers(
      page([
        word(1, 1, "word", "وَهُمْ", "وَهُمۡ"),
        word(2, 2, "end", "٦", "يَنظُرُونَ"),
      ]),
      1,
      plans,
    );
    expect(plans.get(1)?.text).toBe("وَهُمۡ يَنظُرُونَ");
    // "وَهُمۡ" is six codepoints, plus the joining space.
    expect(plans.get(1)?.ranges).toEqual([
      { start: 3, end: 5, rule: "ghunnah" },
      { start: 8, end: 10, rule: "ikhafa" },
    ]);
    expect(plans.get(2)).toEqual({ text: "٦", ranges: [] });
    expect(corrections[0]?.position).toBe(1);
  });

  it("throws when the join has no previous word on the page", () => {
    const plans = new Map<number, SlotPlan>([[2, { text: SAJDAH_MARK, ranges: [] }]]);
    expect(() =>
      restoreMarkers(
        page([word(2, 1, "end", "١٩", SAJDAH_MARK)]),
        1,
        plans,
      ),
    ).toThrow(/no word to join/);
  });

  it("throws when text_uthmani has no numeric marker either", () => {
    const plans = new Map<number, SlotPlan>([
      [1, { text: "نَ", ranges: [] }],
      [2, { text: SAJDAH_MARK, ranges: [] }],
    ]);
    expect(() =>
      restoreMarkers(
        page([word(1, 1, "word", "نَ"), word(2, 2, "end", "?", SAJDAH_MARK)]),
        1,
        plans,
      ),
    ).toThrow(/usable/);
  });

  it("ignores words on another page", () => {
    const plans = new Map<number, SlotPlan>([[1, { text: SAJDAH_MARK, ranges: [] }]]);
    const other = word(1, 1, "end", "١٩", SAJDAH_MARK);
    other.page_number = 2;
    expect(restoreMarkers(page([other]), 1, plans)).toEqual([]);
  });
});
