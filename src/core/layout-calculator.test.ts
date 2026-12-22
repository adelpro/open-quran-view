import { describe, expect, it } from "vitest";
import { createLayoutCalculator } from "./layout-calculator";
import type { Line, LineType, Page } from "./types";

const calculator = createLayoutCalculator({ pageWidth: 500, pageHeight: 700 });
const metrics = calculator.getMetrics();

function textLine(lineNumber: number, lineType: LineType = "text"): Line {
  return {
    lineNumber,
    lineType,
    isCentered: lineType !== "text",
    words: [],
    metadata: { verseId: 1, verseKey: "1:1", chapterId: 1 },
  };
}

function page(pageNumber: number, lines: Line[], isVerticallyCentered?: boolean): Page {
  return {
    pageNumber,
    lines,
    ...(isVerticallyCentered === undefined ? {} : { isVerticallyCentered }),
  };
}

function top(line: { y: number; height: number }) {
  return line.y - line.height / 2;
}
function bottom(line: { y: number; height: number }) {
  return line.y + line.height / 2;
}

describe("nav bar reservation", () => {
  it("reserves room for a nav bar drawn inside the page", () => {
    expect(metrics.pagePadding.bottom).toBe(
      Math.max(700 * 0.05, 80),
    );
  });

  it("gives the room back to the text when the host draws the nav bar", () => {
    const host = createLayoutCalculator({
      pageWidth: 500,
      pageHeight: 700,
      reserveNavBar: false,
    });
    const hostMetrics = host.getMetrics();
    expect(hostMetrics.pagePadding.bottom).toBeCloseTo(700 * 0.05, 6);

    const layout = host.calculatePageLayout(
      page(3, Array.from({ length: 15 }, (_, i) => textLine(i + 1))),
    );
    const last = layout.lines[layout.lines.length - 1];
    expect(hostMetrics.pageHeight - bottom(last)).toBeCloseTo(
      700 * 0.05,
      6,
    );
  });
});

describe("vertical centering", () => {
  it("centres the text of page 1 below the surah header, keeping the header at the top", () => {
    const layout = calculator.calculatePageLayout(
      page(1, [
        textLine(1, "header"),
        textLine(2),
        textLine(3),
        textLine(4),
        textLine(5),
        textLine(6),
        textLine(7),
        textLine(8),
      ]),
    );

    const header = layout.lines[0];
    const firstText = layout.lines[1];
    const lastText = layout.lines[layout.lines.length - 1];

    expect(top(header)).toBeCloseTo(metrics.pagePadding.top, 6);
    expect(top(firstText)).toBeGreaterThan(bottom(header));
    expect(top(firstText) - bottom(header)).toBeCloseTo(
      metrics.pageHeight - metrics.pagePadding.bottom - bottom(lastText),
      6,
    );
  });

  it("centres the text of page 2 below the surah header and bismillah", () => {
    const layout = calculator.calculatePageLayout(
      page(2, [
        textLine(1, "header"),
        textLine(2, "bismillah"),
        textLine(3),
        textLine(4),
        textLine(5),
        textLine(6),
        textLine(7),
        textLine(8),
      ]),
    );

    const header = layout.lines[0];
    const firstText = layout.lines[1];
    const lastText = layout.lines[layout.lines.length - 1];

    expect(top(header)).toBeCloseTo(metrics.pagePadding.top, 6);
    expect(top(firstText) - bottom(header)).toBeCloseTo(
      metrics.pageHeight - metrics.pagePadding.bottom - bottom(lastText),
      6,
    );
  });

  it("centres pages 1 and 2 even when the pack omits isVerticallyCentered", () => {
    const layout = calculator.calculatePageLayout(
      page(2, [textLine(1, "header"), textLine(2), textLine(3)]),
    );
    const header = layout.lines[0];
    const firstText = layout.lines[1];
    const lastText = layout.lines[2];

    expect(top(header)).toBeCloseTo(metrics.pagePadding.top, 6);
    expect(top(firstText) - bottom(header)).toBeCloseTo(
      metrics.pageHeight - metrics.pagePadding.bottom - bottom(lastText),
      6,
    );
  });

  it("still centres a pack page that explicitly asks for it", () => {
    const layout = calculator.calculatePageLayout(
      page(31, [textLine(1), textLine(2), textLine(3)], true),
    );
    const first = layout.lines[0];
    const last = layout.lines[layout.lines.length - 1];

    expect(top(first) - metrics.pagePadding.top).toBeCloseTo(
      metrics.pageHeight - metrics.pagePadding.bottom - bottom(last),
      6,
    );
  });

  it("leaves a normal page top-aligned", () => {
    const layout = calculator.calculatePageLayout(
      page(3, [textLine(1), textLine(2), textLine(3)]),
    );
    const first = layout.lines[0];
    const last = layout.lines[layout.lines.length - 1];

    expect(top(first)).toBeCloseTo(metrics.pagePadding.top, 6);
    expect(metrics.pageHeight - metrics.pagePadding.bottom - bottom(last)).not.toBeCloseTo(
      top(first),
      1,
    );
  });
});

describe("page padding and header proportions", () => {
  it("uses 6.5% horizontal padding on each side", () => {
    expect(metrics.pagePadding.left).toBe(Math.round(500 * 0.065));
    expect(metrics.pagePadding.right).toBe(Math.round(500 * 0.065));
  });

  it("gives surah headers 1.35 lines of height", () => {
    const layout = calculator.calculatePageLayout(
      page(1, [textLine(1, "header"), textLine(2), textLine(3)]),
    );
    expect(layout.lines[0].height).toBeCloseTo(metrics.lineHeight * 1.35, 6);
  });
});
