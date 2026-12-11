import { describe, expect, it } from "vitest";
import { fitSurahName } from "./surah-name-fit";

const REF = 100;
const box = { width: 100, height: 100 };
const maxFontSize = 100;

const metrics = (overrides: Partial<Parameters<typeof fitSurahName>[0]> = {}) => ({
  width: 100,
  ascent: 50,
  descent: 50,
  fontAscent: 80,
  fontDescent: 20,
  ...overrides,
});

describe("fitSurahName", () => {
  it("centres the glyph ink, not the font line box", () => {
    const layout = fitSurahName(metrics(), REF, box, maxFontSize);

    // With equal ink above and below the baseline, and a font box that sits
    // 80/20, the text box must move up 30px for the ink to be centred.
    expect(layout.fontSize).toBe(100);
    expect(layout.offsetY).toBeCloseTo(-30, 6);
  });

  it("lifts a name with a deep descender further than a shallow one", () => {
    const shallow = fitSurahName(metrics({ ascent: 60, descent: 40 }), REF, box, maxFontSize);
    const deep = fitSurahName(metrics({ ascent: 40, descent: 60 }), REF, box, maxFontSize);

    expect(deep.offsetY).toBeLessThan(shallow.offsetY);
  });

  it("shrinks a name that is too wide for the slot", () => {
    const layout = fitSurahName(metrics({ width: 300 }), REF, box, maxFontSize);

    expect(layout.fontSize).toBeCloseTo(100 / 3, 6);
  });

  it("shrinks a name whose ink is taller than the slot", () => {
    const layout = fitSurahName(
      metrics({ ascent: 80, descent: 80 }),
      REF,
      box,
      maxFontSize,
    );

    expect(layout.fontSize).toBeCloseTo(100 / 1.6, 6);
  });

  it("keeps the requested vertical padding around the ink", () => {
    const layout = fitSurahName(metrics(), REF, box, maxFontSize, {
      paddingY: 10,
    });

    expect(layout.fontSize).toBe(80);
  });

  it("never grows past the requested maximum", () => {
    const layout = fitSurahName(metrics({ width: 10, ascent: 10, descent: 10 }), REF, box, 30);

    expect(layout.fontSize).toBe(30);
  });

  it("falls back to the maximum when the font gives no metrics", () => {
    const layout = fitSurahName(
      { width: 0, ascent: 0, descent: 0, fontAscent: 0, fontDescent: 0 },
      REF,
      box,
      maxFontSize,
    );

    expect(layout).toEqual({ fontSize: maxFontSize, offsetY: 0 });
  });
});
