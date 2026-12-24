/**
 * Turns measured word widths into the single font scale a page may use.
 *
 * The measurement lives in the view (canvas/API text metrics); this module is
 * pure so the same rule is testable and usable by every renderer. Text widths
 * scale with the font, while a word's padding, the row gap and an ayah marker
 * keep their fixed pixel size.
 */
export const BASE_FONT_SIZE_DIVISOR = 1.42;

/** Base font size for a line box before the page fit scale is applied. */
export function baseFontSizeForLineHeight(
  lineHeight: number | null | undefined,
  fallback = 24,
): number {
  const height = lineHeight != null && lineHeight > 0 ? lineHeight : fallback;
  return height / BASE_FONT_SIZE_DIVISOR;
}

export type FitLineBox = { lineNumber: number; width: number };

/** The single page scale from measured line widths at the base font size. */
export function scaleFromLineWidths(
  lines: readonly FitLineBox[],
  widths: ReadonlyMap<number, number>,
  allowPartial = false,
): number | null {
  let min = 1;
  let found = 0;
  for (const line of lines) {
    const measured = widths.get(line.lineNumber);
    if (measured === undefined || measured <= 0) {
      if (allowPartial) continue;
      return null;
    }
    found += 1;
    min = Math.min(min, line.width / measured);
  }
  if (found === 0) return null;
  return Math.max(0.2, Math.min(1, min * 0.96));
}

export type FitWord = {
  /** Rendered width at the current font size. */
  width: number;
  /** Horizontal padding that does not scale with the font. */
  padding: number;
  /** True for an ayah marker, whose ornament keeps its current width. */
  fixed?: boolean;
};

export type FitLine = {
  /** Content width available to the word row. */
  width: number;
  /** Gap between words in CSS px. */
  gap: number;
  words: readonly FitWord[];
  /** The line box height; omit for a line that is not a text line. */
  height?: number;
  /** Tallest glyph ink (ascent + descent) at the current font size. */
  inkHeight?: number;
};

export type FitOptions = {
  /** Leave a little room for subpixel rounding. */
  safety?: number;
  /**
   * Never shrink more than this just to fit tall glyph ink. A page whose
   * diacritics only just exceed the line box would otherwise lose a fifth of
   * its text size; a small, even clip reads better than tiny text.
   */
  minHeightScale?: number;
};

function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

/** The largest scale at which one line fits both its width and its height. */
export function lineFitScale(line: FitLine, options: FitOptions = {}): number {
  if (line.words.length === 0 || line.width <= 0) return 1;

  const safety = options.safety ?? 0.995;
  const fixedWidth =
    sum(line.words.map((word) => word.padding + (word.fixed ? word.width : 0))) +
    line.gap * Math.max(0, line.words.length - 1);
  const scalableWidth = sum(
    line.words.map((word) => (word.fixed ? 0 : word.width)),
  );

  const widthScale =
    scalableWidth > 0
      ? (line.width * safety - fixedWidth) / scalableWidth
      : 1;
  const rawHeightScale =
    line.height && line.inkHeight
      ? (line.height * safety) / line.inkHeight
      : 1;
  const heightScale = Math.min(
    1,
    Math.max(options.minHeightScale ?? 0, rawHeightScale),
  );

  return Math.max(0, Math.min(1, widthScale, heightScale));
}

/** The smallest line scale on the page; every text line uses it. */
export function pageFitScale(lines: readonly FitLine[], options: FitOptions = {}): number {
  let scale = 1;
  for (const line of lines) {
    scale = Math.min(scale, lineFitScale(line, options));
  }
  return scale;
}
