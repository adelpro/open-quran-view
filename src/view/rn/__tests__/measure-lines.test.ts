import { describe, expect, it } from "vitest";
import { scaleFromLineWidths, type FitLineBox } from "../measure-lines";

const lines: FitLineBox[] = [
  { lineNumber: 2, width: 345.4 },
  { lineNumber: 3, width: 345.4 },
];

describe("scaleFromLineWidths", () => {
  it("waits for every line before reporting", () => {
    const widths = new Map([[2, 219.4]]);
    expect(scaleFromLineWidths(lines, widths)).toBeNull();
  });

  it("uses the tightest line with the safety factor", () => {
    // 345.4 / 427.8 is the widest line on page 3 of the Madinah mushaf.
    const widths = new Map([
      [2, 219.4],
      [3, 427.8],
    ]);
    expect(scaleFromLineWidths(lines, widths)).toBeCloseTo(0.799, 3);
  });

  it("never enlarges text and never shrinks past the floor", () => {
    const short = new Map([
      [2, 100],
      [3, 120],
    ]);
    expect(scaleFromLineWidths(lines, short)).toBeCloseTo(0.99, 5);

    const tiny = new Map([
      [2, 3454],
      [3, 3454],
    ]);
    expect(scaleFromLineWidths(lines, tiny)).toBe(0.2);
  });

  it("reports a partial pass only when asked", () => {
    const widths = new Map([[3, 427.8]]);
    expect(scaleFromLineWidths(lines, widths)).toBeNull();
    expect(scaleFromLineWidths(lines, widths, true)).toBeCloseTo(0.799, 3);
  });

  it("reports nothing when no line was measured", () => {
    expect(scaleFromLineWidths(lines, new Map(), true)).toBeNull();
  });
});
