import { isVerticallyCenteredPage } from "./centered-pages";
import type { Line, LineType, Page, Word } from "./types";

export type LineLayout = {
  lineNumber: number;
  x: number;
  y: number;
  width: number;
  height: number;
  words: WordLayout[];
  isCentered: boolean;
  lineType: LineType;
  surahNumber?: number;
};

export type WordLayout = Word & {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type PageMetrics = {
  lineHeight: number;
  baselineOffset: number;
  pageWidth: number;
  pageHeight: number;
  pagePadding: {
    top: number;
    bottom: number;
    left: number;
    right: number;
  };
};

export type PageLayout = {
  pageNumber: number;
  lines: LineLayout[];
  metrics: PageMetrics;
};

export type LayoutCalculatorOptions = {
  pageWidth: number;
  pageHeight: number;
  fontSize?: number;
  lineHeight?: number;
  /**
   * Whether the page itself draws a navigation bar under the text (the React
   * view does). React Native draws it in the host, so it opts out and the
   * bottom padding shrinks to the ordinary page margin.
   */
  reserveNavBar?: boolean;
  /**
   * Breathing room above and below the text as a fraction of page height.
   * Defaults to the printed page's 5%; 0 makes the text start on the page's
   * top edge and end on its bottom edge.
   */
  verticalPadding?: number;
};

const NAV_BAR_MIN_HEIGHT = 80;
const HEADER_LINE_HEIGHT_MULTIPLIER = 1.35;

export function createLayoutCalculator(options: LayoutCalculatorOptions): {
  calculatePageLayout: (page: Page) => PageLayout;
  getMetrics: () => PageMetrics;
} {
  const pageWidth = options.pageWidth;
  const pageHeight = options.pageHeight;

  const reserveNavBar = options.reserveNavBar ?? true;
  const verticalPadding = options.verticalPadding ?? 0.05;
  const paddingTop = pageHeight * verticalPadding;
  const paddingBottom = reserveNavBar
    ? Math.max(pageHeight * verticalPadding, NAV_BAR_MIN_HEIGHT)
    : pageHeight * verticalPadding;
  const paddingLeft = pageWidth * 0.065;
  const paddingRight = pageWidth * 0.065;

  const availableHeight = Math.max(0, pageHeight - paddingTop - paddingBottom);
  // Al-Madinah Mushaf standard is 15 lines per page
  const computedLineHeight = availableHeight / 15;
  const lineHeight = options.lineHeight || computedLineHeight;

  // Calculate font size from height (original approach)
  const fontSizeFromHeight = lineHeight / 1.5;

  // Calculate font size from width constraint
  // Estimate ~80 chars per line (accounting for word spacing)
  const availableWidth = pageWidth - paddingLeft - paddingRight;
  const avgCharsPerLine = 80;
  const fontSizeFromWidth = availableWidth / (avgCharsPerLine * 0.5);

  // Use the minimum to ensure text fits both constraints
  const fontSize = options.fontSize || Math.min(fontSizeFromHeight, fontSizeFromWidth);

  const metrics: PageMetrics = {
    lineHeight,
    baselineOffset: Math.round(lineHeight / 2),
    pageWidth,
    pageHeight,
    pagePadding: {
      top: Math.round(paddingTop),
      bottom: Math.round(paddingBottom),
      left: Math.round(paddingLeft),
      right: Math.round(paddingRight),
    },
  };

  function calculateLineLayout(
    line: Line,
    y: number,
    lineHeightForLine: number,
  ): LineLayout {
    const words: WordLayout[] = [];
    let currentX = metrics.pagePadding.left;

    for (const word of line.words) {
      const textWidth = word.text.length * (fontSize * 0.5);
      const wordLayout: WordLayout = {
        ...word,
        x: currentX,
        y,
        width: textWidth,
        height: fontSize,
      };
      words.push(wordLayout);
      currentX += textWidth + 8;
    }

    const isCentered = line.isCentered ?? false;

    return {
      lineNumber: line.lineNumber,
      x: metrics.pagePadding.left,
      y,
      width: pageWidth - metrics.pagePadding.left - metrics.pagePadding.right,
      height: lineHeightForLine,
      words,
      isCentered,
      lineType: line.lineType || "text",
      surahNumber:
        line.lineType === "header" ? line.metadata?.chapterId : undefined,
    };
  }

  function calculatePageLayout(page: Page): PageLayout {
    const lines: LineLayout[] = [];
    const lineHeights = page.lines.map((line) =>
      line.lineType === "header"
        ? metrics.lineHeight * HEADER_LINE_HEIGHT_MULTIPLIER
        : metrics.lineHeight,
    );
    const contentHeight = lineHeights.reduce((total, height) => total + height, 0);

    // Calculate available vertical space for content
    const availableHeight = Math.max(
      0,
      pageHeight - metrics.pagePadding.top - metrics.pagePadding.bottom,
    );

    // Pages 1 and 2 have a short body. Their printed page keeps the surah
    // header at the top and centres the text below it; the same rule applies
    // to both riwayat, whether or not the pack carries the flag.
    const isVerticallyCentered =
      page.isVerticallyCentered === true ||
      isVerticallyCenteredPage(page.pageNumber);

    if (!isVerticallyCentered) {
      // Normal pages keep the existing top-aligned flow. If the text is taller
      // than the page it is scaled down to fit.
      const scale =
        contentHeight > 0 ? Math.min(1, availableHeight / contentHeight) : 1;
      let currentTop = metrics.pagePadding.top;

      for (let i = 0; i < page.lines.length; i++) {
        const height = lineHeights[i] * scale;
        lines.push(
          calculateLineLayout(page.lines[i], currentTop + height / 2, height),
        );
        currentTop += height;
      }

      return { pageNumber: page.pageNumber, lines, metrics };
    }

    // Leading headers stay pinned to the top of the page. Only the lines
    // below them participate in centring, so the surah name and ornament never
    // move with the body text.
    let leadingHeaderCount = 0;
    while (
      leadingHeaderCount < page.lines.length &&
      page.lines[leadingHeaderCount].lineType === "header"
    ) {
      leadingHeaderCount++;
    }

    const headerHeight = lineHeights
      .slice(0, leadingHeaderCount)
      .reduce((total, height) => total + height, 0);
    const bodyHeights = lineHeights.slice(leadingHeaderCount);
    const bodyContentHeight = bodyHeights.reduce(
      (total, height) => total + height,
      0,
    );
    const bodyAvailableHeight = Math.max(
      0,
      pageHeight - metrics.pagePadding.top - metrics.pagePadding.bottom - headerHeight,
    );
    const bodyScale =
      bodyContentHeight > 0
        ? Math.min(1, bodyAvailableHeight / bodyContentHeight)
        : 1;
    const effectiveBodyHeight = bodyContentHeight * bodyScale;
    const verticalOffset = Math.max(
      0,
      (bodyAvailableHeight - effectiveBodyHeight) / 2,
    );

    let currentTop = metrics.pagePadding.top;

    for (let i = 0; i < leadingHeaderCount; i++) {
      const height = lineHeights[i];
      lines.push(
        calculateLineLayout(page.lines[i], currentTop + height / 2, height),
      );
      currentTop += height;
    }

    currentTop += verticalOffset;

    for (let i = leadingHeaderCount; i < page.lines.length; i++) {
      const height = lineHeights[i] * bodyScale;
      lines.push(
        calculateLineLayout(page.lines[i], currentTop + height / 2, height),
      );
      currentTop += height;
    }

    return {
      pageNumber: page.pageNumber,
      lines,
      metrics,
    };
  }

  return {
    calculatePageLayout,
    getMetrics: () => ({ ...metrics }),
  };
}
