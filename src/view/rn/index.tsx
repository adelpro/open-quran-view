import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  I18nManager,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
} from "react-native";
import { getPageFromJson } from "../../core/data-loader.rn";
import { createLayoutCalculator } from "../../core/layout-calculator";
import { baseFontSizeForLineHeight } from "../../core/page-fit";
import type {
  MushafLayout,
  WordClickedData,
  WordLocation,
} from "../../core/types";
import type { VerseRangeHighlight, VerseRef } from "../../core/verse-highlight";
import type { HiddenInput, MaskStyle } from "../../core/memorization";
import type { NumberingSystem } from "../../core/verse-number";
import {
  defaultFontVariant,
  getOrnamentStyle,
  listFontVariants,
  type FontVariantOption,
  type OrnamentChoice,
  type SurahNameFontId,
} from "../../registry";

export { defaultFontVariant, listFontVariants };
export type {
  FontVariantOption,
  MushafLayout,
  OrnamentChoice,
  SurahNameFontId,
};
export type { WordClickedData, WordLocation } from "../../core/types";
export {
  listSurahNameFonts,
  resolveSurahName,
  surahNameCode,
} from "../../registry";
export { getLayoutPageCount, getTextFontFamily } from "../../registry";
export {
  getAyahWordPosition,
  getPageRangeForSurah,
  getWordIdForAyahPosition,
  listSurahs,
  type SurahSummary,
} from "../../core/lookup.rn";

// Reader chrome needs the page's opening surah and the calligraphic name face.
// Both are already loaded by the view; re-exporting keeps the RN entry the one
// public surface (the web `./core` barrel pulls in fetch/import.meta).
export {
  getFirstVerseOfPage,
  type VerseLocation,
} from "../../core/lookup.rn";
export {
  loadSurahNameFont,
  surahNumberToFontCode,
} from "../../core/font-loader.rn";
export {
  formatVerseNumber,
  type NumberingSystem,
} from "../../core/verse-number";
export {
  AHKAM_COLOR_CLASSES,
  HAFS_AHKAM_CLASSES,
  WARSH_AHKAM_CLASSES,
  getAhkamClassesForLayout,
  getAhkamRuleColors,
  layoutHasAhkam,
  type AhkamColorClass,
} from "../../core/ahkam-classes";
export {
  findVerseRangeRuns,
  isVerseInRange,
  type VerseRange,
  type VerseRangeHighlight,
  type VerseRef,
} from "../../core/verse-highlight";
export {
  isHeaderHidden,
  isWordHidden,
  type HiddenInput,
  type HiddenTarget,
  type MaskStyle,
} from "../../core/memorization";
export { AHKAM_PALETTE, type AhkamPaletteKey } from "../../core/ahkam-palette";
import { usePageData } from "./hooks/use-page-data";
import { useBismillah } from "./hooks/use-bismillah";
import { useFonts } from "./hooks/use-fonts";
import { MeasureLines } from "./measure-lines";
import { Page } from "./page";
import { computeSizing } from "./sizing";

// Quran is RTL; force LTR at the root so layout-calculator geometry
// (x from left) maps to the visual left edge. (Mirrors the React view
// at src/view/react/index.tsx:378, which sets direction: "rtl" on
// the container; here we use LTR + LTR-aware geometry because the
// calculator returns positive x from the left edge.)
I18nManager.allowRTL(false);
I18nManager.forceRTL(false);

export type OpenQuranViewRNProps = {
  page?: number;
  mushafLayout?: MushafLayout;
  width?: number;
  height?: number;
  ratio?: boolean | number;
  fit?: "width" | "height";
  theme?: "light" | "dark";
  ornamentStyle?: OrnamentChoice;
  /** Digits the ayah markers draw their numbers with. */
  numberingSystem?: NumberingSystem;
  /**
   * Fraction of the page height left blank above and below the text.
   * Omit for the printed page's 5%; 0 sits the text flush with both edges.
   */
  verticalPadding?: number;
  backgroundColor?: string;
  onPageChange?: (page: number) => void;
  onWordPress?: (data: WordClickedData) => void;
  onWordLongPress?: (data: WordClickedData) => void;
  /**
   * Word id to highlight. Pass a value (or null) to control the selection
   * yourself; presses still fire onWordPress/onWordLongPress but no longer
   * update the highlight. Omit to keep the built-in internal selection.
   */
  selectedWordId?: number | null;
  onLoad?: (pageNumber: number) => void;
  highlightedWords?: WordLocation[];
  highlightedVerse?: { surah: number; verse: number } | null;
  highlightedVerseRange?: VerseRangeHighlight | null;
  wordHighlightColor?: string;
  verseHighlightColor?: string;
  rangeHighlightColor?: string;
  hidden?: HiddenInput;
  revealedWords?: WordLocation[];
  revealedVerses?: VerseRef[];
  maskStyle?: MaskStyle;
  hideAyahMarkers?: boolean;
  hideHeaders?: boolean;
  /** Colour letters by tajweed/ahkam rule when the pack ships them. Default true. */
  ahkam?: boolean;
  /**
   * Text face id for this layout's word text, for example `"amiri"`.
   * Omit to use the layout's choice. See `listFontVariants(layout)`.
   */
  fontVariant?: string;
  /** Surah-header face id. Omit for v4, the legacy family and code. */
  surahNameFont?: SurahNameFontId;
  /**
   * Optional shared fit scale used to keep spread pages at the same text
   * height. When set, the page paints at this scale instead of its own
   * measured scale.
   */
  fitScaleOverride?: number;
  /** Reports this page's measured fit scale before any override. */
  onFitScale?: (scale: number) => void;
};

const MAX_FIT_SCALE_CACHE = 2000;
const fitScaleCache = new Map<string, number>();

function cacheFitScale(key: string, scale: number): void {
  if (fitScaleCache.size >= MAX_FIT_SCALE_CACHE) {
    const oldestKey = fitScaleCache.keys().next().value;
    if (oldestKey !== undefined) fitScaleCache.delete(oldestKey);
  }
  fitScaleCache.set(key, scale);
}

/** Clears the cached fitScale measurements (intended for tests). */
export function clearFitScaleCache(): void {
  fitScaleCache.clear();
}

/**
 * Warms the RN view's page cache and pack archive so subsequent page flips
 * render synchronously without flashing a loading indicator.
 */
export async function prefetchPage(
  layout: MushafLayout,
  page: number,
): Promise<void> {
  await getPageFromJson(layout, page);
}

// The official Al-Madinah Mushaf standard medium edition is ~14x20 cm
// (1:1.43 ratio). The constant lives in ./sizing.ts for unit testing.

export const OpenQuranViewRN: React.FC<OpenQuranViewRNProps> = ({
  page = 1,
  mushafLayout = "hafs-tanzil-unicode",
  width: widthProp,
  height: heightProp,
  ratio = true,
  fit = "width",
  theme = "light",
  ornamentStyle = "auto",
  numberingSystem = "auto",
  verticalPadding,
  backgroundColor,
  onPageChange: _onPageChange,
  onWordPress,
  onWordLongPress,
  selectedWordId,
  onLoad,
  highlightedWords,
  highlightedVerse,
  highlightedVerseRange,
  wordHighlightColor,
  verseHighlightColor,
  rangeHighlightColor,
  hidden,
  revealedWords,
  revealedVerses,
  maskStyle = "blank",
  hideAyahMarkers = false,
  hideHeaders = false,
  ahkam = true,
  fontVariant,
  surahNameFont,
  fitScaleOverride,
  onFitScale,
}) => {
  const window = useWindowDimensions();
  const [observed, setObserved] = useState({ width: 0, height: 0 });
  const [uncontrolledSelectedWordId, setUncontrolledSelectedWordId] =
    useState<number | null>(null);
  const resolvedSelectedWordId =
    selectedWordId !== undefined
      ? selectedWordId
      : uncontrolledSelectedWordId;
  const [measuredFitScale, setMeasuredFitScale] = useState(1);
  // Which (page, layout, face, page size, width) the current fitScale belongs
  // to. The page is painted only once this key has been measured (or hit in
  // fitScaleCache): painting first drew the text at the unscaled size, which
  // overflowed every line and React Native truncated with an ellipsis until
  // the measure pass caught up.
  const [fitKey, setFitKey] = useState<string | null>(null);
  const [completeFitKey, setCompleteFitKey] = useState<string | null>(null);

  // 1. Resolve container size (mirrors src/view/react/index.tsx:151-220)
  const { containerWidth, containerHeight } = computeSizing({
    widthProp,
    heightProp,
    ratio,
    fit,
    observedWidth: observed.width,
    observedHeight: observed.height,
    windowWidth: window.width,
    windowHeight: window.height,
  });

  // 2. Load page data + fonts in parallel. A variant the layout does not
  // allow (for example a Hafs face on Warsh) falls back to the layout face.
  const allowedVariants = listFontVariants(mushafLayout);
  const effectiveVariant =
    fontVariant && allowedVariants.some((option) => option.id === fontVariant)
      ? fontVariant
      : undefined;
  const pageData = usePageData(mushafLayout, page);
  const fontsState = useFonts(
    mushafLayout,
    page,
    effectiveVariant,
    surahNameFont,
  );
  const bismillahWords = useBismillah(mushafLayout);

  // 3. Compute layout (memoized on container size)
  const calculator = useMemo(
    () =>
      createLayoutCalculator({
        pageWidth: containerWidth,
        pageHeight: containerHeight,
        // The playground draws its own footer, so the page does not need the
        // web view's in-page nav bar reservation.
        reserveNavBar: false,
        verticalPadding,
      }),
    [containerWidth, containerHeight, verticalPadding],
  );
  const pageLayout = useMemo(() => {
    if (!pageData.data) return null;
    const computed = calculator.calculatePageLayout(pageData.data);
    return computed;
  }, [pageData.data, calculator]);

  // 4. Notify on first valid layout
  useEffect(() => {
    if (pageLayout) onLoad?.(page);
  }, [pageLayout, page, onLoad]);

  // 5. Layout observer — when the host container is sized, snap to it
  const handleLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0) {
      setObserved((o) => (o.width === width ? o : { ...o, width }));
    }
    if (height > 0) {
      setObserved((o) => (o.height === height ? o : { ...o, height }));
    }
  };

  const resolvedOrnamentStyle =
    ornamentStyle === "auto"
      ? getOrnamentStyle(mushafLayout)
      : ornamentStyle === "none"
        ? undefined
        : ornamentStyle;

  const isLoading = pageData.loading || !fontsState.ready;
  // Base the type size on the height of a real text line so pages with
  // surah headers (which compress all line heights) keep glyphs fitted to
  // their actual row slots. Line positions/heights stay at full page height
  // and fitScale scales the glyph font size to the width.
  const textLineHeight = pageLayout?.lines.find(
    (line) => line.lineType === "text" && line.words.length > 0,
  )?.height;
  const baseFontSize = baseFontSizeForLineHeight(
    textLineHeight ?? pageLayout?.metrics.lineHeight,
  );
  const measureKey = `${mushafLayout}:${page}:${effectiveVariant ?? ""}:${Math.round(baseFontSize)}:${Math.round(containerWidth)}`;
  const cachedFitScale = fitScaleCache.get(measureKey);
  const resolvedMeasuredFitScale =
    cachedFitScale !== undefined ? cachedFitScale : measuredFitScale;
  const fitScale =
    typeof fitScaleOverride === "number"
      ? fitScaleOverride
      : resolvedMeasuredFitScale;
  const fontSize = baseFontSize * fitScale;
  const hasCompleteFit =
    cachedFitScale !== undefined || completeFitKey === measureKey;
  const hasFit =
    hasCompleteFit ||
    fitKey === measureKey ||
    typeof fitScaleOverride === "number";
  const isReady = !isLoading && hasFit;

  useEffect(() => {
    if (cachedFitScale !== undefined) {
      onFitScale?.(cachedFitScale);
    }
  }, [cachedFitScale, measureKey, onFitScale]);

  // Only persist complete measurements into fitScaleCache and unmount
  // MeasureLines once every line has reported; partial fallback unblocks
  // initial paint without permanently poisoning the cache.
  const handleFitScale = useCallback(
    (scale: number, isComplete = true) => {
      if (isComplete) {
        cacheFitScale(measureKey, scale);
        setCompleteFitKey(measureKey);
      }
      setMeasuredFitScale(scale);
      setFitKey(measureKey);
      onFitScale?.(scale);
    },
    [measureKey, onFitScale],
  );

  return (
    <View
      onLayout={handleLayout}
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor:
          backgroundColor ?? (theme === "dark" ? "#1a1a2e" : "#fafafa"),
      }}
    >
      {!isReady && (
        <ActivityIndicator
          size="large"
          color={theme === "dark" ? "#fff" : "#34495e"}
        />
      )}
      {!isLoading && pageLayout && !hasCompleteFit && (
        <MeasureLines
          key={measureKey}
          layout={pageLayout}
          baseFontSize={baseFontSize}
          mushafLayout={mushafLayout}
          fontVariant={effectiveVariant}
          onScale={handleFitScale}
        />
      )}
      {isReady && pageLayout && pageData.data && (
        <Page
          layout={pageLayout}
          mushafLayout={mushafLayout}
          fontSize={fontSize}
          theme={theme}
          ornamentStyle={resolvedOrnamentStyle}
          bismillahWords={bismillahWords}
          selectedWordId={resolvedSelectedWordId}
          highlightedWords={highlightedWords}
          highlightedVerse={highlightedVerse}
          highlightedVerseRange={highlightedVerseRange}
          wordHighlightColor={wordHighlightColor}
          verseHighlightColor={verseHighlightColor}
          rangeHighlightColor={rangeHighlightColor}
          hidden={hidden}
          revealedWords={revealedWords}
          revealedVerses={revealedVerses}
          maskStyle={maskStyle}
          hideAyahMarkers={hideAyahMarkers}
          hideHeaders={hideHeaders}
          ahkam={ahkam}
          fontVariant={effectiveVariant}
          numberingSystem={numberingSystem}
          surahNameFont={surahNameFont}
          onWordPress={(d) => {
            if (selectedWordId === undefined) {
              setUncontrolledSelectedWordId(d.id);
            }
            onWordPress?.(d);
          }}
          onWordLongPress={(d) => {
            if (selectedWordId === undefined) {
              setUncontrolledSelectedWordId(d.id);
            }
            onWordLongPress?.(d);
          }}
        />
      )}
    </View>
  );
};

export default OpenQuranViewRN;