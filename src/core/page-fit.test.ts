import { describe, expect, it } from "vitest";
import { lineFitScale, pageFitScale, type FitLine } from "./page-fit";

const text = (width: number, padding = 4): FitLine["words"][number] => ({
  width,
  padding,
  fixed: false,
});
const marker = (width: number): FitLine["words"][number] => ({
  width,
  padding: 0,
  fixed: true,
});

const line = (overrides: Partial<FitLine> = {}): FitLine => ({
  width: 150,
  gap: 1,
  words: [text(40), text(50), text(20)],
  ...overrides,
});

describe("lineFitScale", () => {
  it("leaves a line at scale 1 when the words and padding fit", () => {
    expect(lineFitScale(line(), { safety: 1 })).toBe(1);
  });

  it("scales the text, not the per-word padding or gaps", () => {
    // 110px of text, 12px of padding and 2px of gap need 14px.
    expect(lineFitScale(line({ width: 100 }), { safety: 1 })).toBeCloseTo(0.7818, 4);
  });

  it("keeps an ayah marker at its fixed width", () => {
    // Marker 30px + text padding 4px + gap 1px = 35px fixed.
    const withMarker = line({ width: 130, words: [text(100), marker(30)] });
    expect(lineFitScale(withMarker, { safety: 1 })).toBeCloseTo(0.95, 6);
  });

  it("scales down when the tallest glyph ink cannot fit the line box", () => {
    const tallInk = line({ width: 1000, height: 40, inkHeight: 50 });
    expect(lineFitScale(tallInk, { safety: 1 })).toBeCloseTo(0.8, 6);
  });

  it("honours the minimum height scale when the ink is very tall", () => {
    const tallInk = line({ width: 1000, height: 40, inkHeight: 80 });
    expect(
      lineFitScale(tallInk, { safety: 1, minHeightScale: 0.9 }),
    ).toBeCloseTo(0.9, 6);
  });

  it("never returns more than 1", () => {
    expect(lineFitScale(line({ width: 1000 }), { safety: 1 })).toBe(1);
  });

  it("ignores a line with no words", () => {
    expect(lineFitScale(line({ words: [] }), { safety: 1 })).toBe(1);
  });
});

describe("pageFitScale", () => {
  it("uses the smallest line scale on the page", () => {
    const lines = [
      line({ width: 100 }),
      line({ width: 80 }),
      line({ width: 140 }),
    ];
    expect(pageFitScale(lines, { safety: 1 })).toBeCloseTo(
      lineFitScale(lines[1], { safety: 1 }),
      6,
    );
  });

  it("is 1 when the page has no measurable lines", () => {
    expect(pageFitScale([], { safety: 1 })).toBe(1);
  });
});
