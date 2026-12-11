/**
 * Fits a surah name's glyph ink into its ornament slot.
 *
 * The browser centres a text line box, not the ink: a descender such as the
 * raa in "البقرة" then sits on the frame while a tall name gets cramped at the
 * top. This pure helper sizes the text and offsets its box so the ink itself
 * is centred with equal breathing room.
 */
export type SurahNameMetrics = {
  /** Text advance width at the reference font size. */
  width: number;
  /** Glyph ink above the baseline at the reference font size. */
  ascent: number;
  /** Glyph ink below the baseline at the reference font size. */
  descent: number;
  /** Font box ascent at the reference font size. */
  fontAscent: number;
  /** Font box descent at the reference font size. */
  fontDescent: number;
};

export type SurahNameBox = { width: number; height: number };

export type SurahNameOptions = {
  /** Horizontal breathing room kept on each side. */
  paddingX?: number;
  /** Vertical breathing room kept above and below the ink. */
  paddingY?: number;
};

export type SurahNameLayout = {
  fontSize: number;
  /** Move the text box by this many px so the ink sits in the middle. */
  offsetY: number;
};

export function fitSurahName(
  metrics: SurahNameMetrics,
  referenceSize: number,
  box: SurahNameBox,
  maxFontSize: number,
  options: SurahNameOptions = {},
): SurahNameLayout {
  const paddingX = Math.max(0, options.paddingX ?? 0);
  const paddingY = Math.max(0, options.paddingY ?? 0);
  const availableWidth = box.width - paddingX * 2;
  const availableHeight = box.height - paddingY * 2;
  const usable =
    referenceSize > 0 &&
    availableWidth > 0 &&
    availableHeight > 0 &&
    metrics.width > 0 &&
    metrics.ascent + metrics.descent > 0;

  if (!usable) return { fontSize: maxFontSize, offsetY: 0 };

  const inkWidth = metrics.width / referenceSize;
  const inkHeight = (metrics.ascent + metrics.descent) / referenceSize;
  const widthFit = availableWidth / inkWidth;
  const heightFit = availableHeight / inkHeight;
  const fontSize = Math.min(maxFontSize, widthFit, heightFit);
  if (!Number.isFinite(fontSize) || fontSize <= 0) {
    return { fontSize: maxFontSize, offsetY: 0 };
  }

  const scale = fontSize / referenceSize;
  const fontAscent = metrics.fontAscent * scale;
  const fontDescent = metrics.fontDescent * scale;
  const halfLeading = (fontSize - (fontAscent + fontDescent)) / 2;
  const baseline = halfLeading + fontAscent;
  const inkTop = baseline - metrics.ascent * scale;
  const inkHeightPx = inkHeight * fontSize;
  const currentBoxTop = (box.height - fontSize) / 2;
  const desiredBoxTop = (box.height - inkHeightPx) / 2 - inkTop;

  return { fontSize, offsetY: desiredBoxTop - currentBoxTop };
}
