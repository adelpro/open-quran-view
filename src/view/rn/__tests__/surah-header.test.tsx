import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { Line } from "../line";
import { getSurahNameInkOffset } from "../surah-header-metrics";
import { SurahHeader } from "../surah-header";

describe("SurahHeader", () => {
  it("draws the given family and code when there is no ornament asset", () => {
    const { getByText } = render(
      <SurahHeader
        styleId="no-such-style"
        surahNumber={2}
        height={40}
        fontFamily="SurahNameQul"
        code="surah-002"
      />,
    );
    expect(getByText("surah-002").style.fontFamily).toBe("SurahNameQul");
  });

  it("defaults to the legacy family and plain code", () => {
    const { getByText } = render(
      <SurahHeader styleId="no-such-style" surahNumber={1} height={40} />,
    );
    expect(getByText("surah001").style.fontFamily).toBe("SurahNameFont");
  });

  it("keeps the ornament slot transparent and themes the name ink", () => {
    const { getByText, rerender } = render(
      <SurahHeader
        styleId="mushaf-hafs-madinah-mumtaza"
        surahNumber={2}
        height={80}
      />,
    );
    const lightText = getByText("surah002");
    const slot = lightText.parentElement as HTMLElement;
    expect(slot.style.backgroundColor).toBe("");
    expect(slot.style.borderRadius).toBe("");
    expect(lightText.style.color).toMatch(/37, 49, 61|#25313d/i);

    rerender(
      <SurahHeader
        styleId="mushaf-hafs-madinah-mumtaza"
        surahNumber={2}
        height={80}
        theme="dark"
      />,
    );
    expect(getByText("surah002").style.color).toMatch(/245, 245, 245|#f5f5f5/i);
  });

  it("themes the bare-name fallback", () => {
    const { getByText } = render(
      <SurahHeader
        styleId="no-such-style"
        surahNumber={1}
        height={40}
        theme="dark"
      />,
    );
    const text = getByText("surah001");
    expect(text.style.color).toMatch(/245, 245, 245|#f5f5f5/i);
    expect(text.style.textAlign).toBe("center");
    expect(text.style.lineHeight).toBe("16");
  });

  it("forwards the page theme from Line to the header", () => {
    const { getByText } = render(
      <Line
        line={{
          lineNumber: 1,
          x: 0,
          y: 20,
          width: 100,
          height: 20,
          isCentered: true,
          lineType: "header",
          surahNumber: 2,
          words: [],
        }}
        fontSize={16}
        theme="dark"
        ornamentStyle="mushaf-hafs-madinah-mumtaza"
        mushafLayout="hafs-tanzil-unicode"
        selectedWordId={null}
      />,
    );
    expect(getByText("surah002").style.color).toMatch(/245, 245, 245|#f5f5f5/i);
  });

  it("exposes the per-face optical ink offsets", () => {
    expect(getSurahNameInkOffset("SurahNameFont", 2)).toEqual([0, -0.0425]);
    expect(getSurahNameInkOffset("SurahNameV2", 2)).toEqual([-0.0015, 0.0249]);
    expect(getSurahNameInkOffset("SurahNameQul", 2)).toEqual([0.018, 0.0266]);
    expect(getSurahNameInkOffset("SurahNameQul", 1)).toBeUndefined();
    expect(getSurahNameInkOffset("Unknown", 2)).toBeUndefined();
  });
});
