import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  createLayoutCalculator,
  getBismillahWords,
  loadAyatMarkerFont,
  loadBismillahFont,
  loadFont,
  loadPage,
  loadSurahNameFont,
  pageFitScale,
  baseFontSizeForLineHeight,
  getCachedPage,
  type FitLine,
  type FitWord,
  surahNumberToFontCode,
  getSurahFrameUrl,
  type MushafLayout,
  type NumberingSystem,
  type OrnamentChoice,
  type PageLayout,
  type SurahNameFontId,
  type Word,
  type WordClickedData,
  type WordLocation,
  type VerseRef,
  type VerseRangeHighlight,
  type HiddenInput,
  type MaskStyle,
} from "../../core";
export { prefetchPage } from "../../core";
import { getLayout } from "../../registry";
import { NavigationControls } from "./navigation-controls";
import Line from "./line";
import Loading from "./loading";

const clamp = (min: number, val: number, max: number) =>
  Math.max(min, Math.min(val, max));

import {
  CENTERED_PAGES_HORIZONTAL,
  CENTERED_PAGES_VERTICAL,
} from "../../core/centered-pages";

/** Pages whose body is centred below the surah header. The shared layout
 * calculator applies this rule itself, so a pack does not need the flag. */
export { CENTERED_PAGES_HORIZONTAL, CENTERED_PAGES_VERTICAL };

const CENTERED_PAGES_HORIZONTAL_SET = new Set<number>(
  CENTERED_PAGES_HORIZONTAL,
);

export type {
  MushafLayout,
  NumberingSystem,
  OrnamentChoice,
  OrnamentStyle,
  PageLayout,
  SurahNameFontId,
  WordClickedData,
  WordLocation,
  VerseRef,
  VerseRange,
  VerseRangeHighlight,
  HiddenTarget,
  HiddenInput,
  MaskStyle,
} from "../../core";

export type OpenQuranViewProps = {
  page?: number;
  width?: number;
  height?: number;
  theme?: "light" | "dark";
  mushafLayout?: MushafLayout;
  onPageChange?: (page: number) => void;
  onLoad?: (layout: PageLayout) => void;
  onWordClick?: (word: WordClickedData) => void;
  onWordLongPress?: (word: WordClickedData) => void;
  selectedWordId?: number | null;
  ahkam?: boolean;
  className?: string;
  fullscreen?: boolean;
  onFullscreenToggle?: (isFullscreen: boolean) => void;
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
  navigationControls?: boolean;
  ratio?: boolean | number;
  fit?: "width" | "height";
  /** Decoration set for the ayah markers and surah headers. */
  ornamentStyle?: OrnamentChoice;
  /** Digits used for ayah numbers; `auto` follows the system locale. */
  numberingSystem?: NumberingSystem;
  /**
   * Text face for this layout's word text, by pack variant id (for example
   * `"amiri"`, `"scheherazade-new"`, `"noto-naskh-arabic"`). Omit to use the
   * layout's own choice. List the options with `listFontVariants(layout)`.
   */
  fontVariant?: string;
  /** Surah-header face. Omit for v4, the legacy family and code. */
  surahNameFont?: SurahNameFontId;
  /** Fraction of page height left blank above and below the text. */
  verticalPadding?: number;
  backgroundColor?: string;
  fitScaleOverride?: number;
  onFitScale?: (scale: number) => void;
};

export function OpenQuranView({
  page = 1,
  width,
  height,
  theme = "light",
  mushafLayout = "hafs-tanzil-unicode",
  ratio = true,
  onPageChange,
  onLoad,
  onWordClick,
  onWordLongPress,
  selectedWordId,
  ahkam = true,
  className,
  fullscreen = false,
  onFullscreenToggle,
  highlightedWords = [],
  highlightedVerse = null,
  highlightedVerseRange = null,
  surahNameFont,
  wordHighlightColor,
  verseHighlightColor,
  rangeHighlightColor,
  hidden,
  revealedWords,
  revealedVerses,
  maskStyle = "blank",
  hideAyahMarkers = false,
  hideHeaders = false,
  navigationControls = false,
  fit = "width",
  ornamentStyle = "auto",
  numberingSystem = "auto",
  fontVariant,
  verticalPadding,
  backgroundColor,
  fitScaleOverride,
  onFitScale,
}: OpenQuranViewProps): React.JSX.Element {
  // The official Al-Madinah Mushaf standard medium edition measures ~14x20 cm.
  // 14 / 20 = 0.7, giving a ratio of 1:1.43.
  // Other editions include Large/Premium (~20x28 cm, 0.71 ratio) and Travel/Small (~11.5x18.7 cm, ~0.61 ratio).
  // We use 0.7 to best match the most common widespread physical edition.
  const MUSHAF_RATIO = 0.7;
  const containerRef = useRef<HTMLDivElement>(null);
  const layoutRef = useRef<MushafLayout>(mushafLayout);
  const calculatorRef = useRef<ReturnType<
    typeof createLayoutCalculator
  > | null>(null);

  const [loading, setLoading] = useState(
    () => getCachedPage(mushafLayout, page) === null,
  );
  const [currentPage, setCurrentPage] = useState(page);
  const [pageLayout, setPageLayout] = useState<PageLayout | null>(null);
  const [measuredFitScale, setMeasuredFitScale] = useState<number | null>(null);
  const paintFitScale = fitScaleOverride ?? measuredFitScale ?? 1;
  const onFitScaleRef = useRef(onFitScale);
  onFitScaleRef.current = onFitScale;
  const sheetRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(width || 0);
  const [containerHeight, setContainerHeight] = useState(height || 0);
  const [observedWidth, setObservedWidth] = useState(0);
  const [observedHeight, setObservedHeight] = useState(0);
  const [bismillahWords, setBismillahWords] = useState<Word[]>([]);
  const [uncontrolledSelectedWordId, setUncontrolledSelectedWordId] = useState<
    number | null
  >(null);
  const resolvedSelectedWordId =
    selectedWordId !== undefined ? selectedWordId : uncontrolledSelectedWordId;
  const [isFullscreen, setIsFullscreen] = useState(fullscreen);
  const [showControls, setShowControls] = useState(true);
  const hideControlsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  // Validate prop combinations and warn about ignored props
  if (process.env.NODE_ENV !== "production") {
    if (width && height && fit !== "width") {
      console.warn(
        `OpenQuranView: Both width and height are provided. The "fit" prop will be ignored.`
      );
    }
    if (fit === "height" && width && !height) {
      console.warn(
        `OpenQuranView: 'fit="height"' is ignored when width is provided without height. Using width as provided.`
      );
    }
    if (fit === "width" && height && !width) {
      console.warn(
        `OpenQuranView: 'fit="width"' is ignored when height is provided without width. Using height as provided.`
      );
    }
    if (ratio === false && fit !== "width") {
      console.warn(
        `OpenQuranView: The "fit" prop is ignored when ratio={false} because no dimension derivation occurs.`
      );
    }
    if (isFullscreen && (width || height)) {
      console.warn(
        `OpenQuranView: Explicit width/height are ignored in fullscreen mode.`
      );
    }
  }

  // Track container dimensions with ResizeObserver
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const rect = entry.contentRect;
        if (rect.width > 0) setObservedWidth(rect.width);
        if (rect.height > 0) setObservedHeight(rect.height);
      }
    });

    resizeObserver.observe(container);
    return () => resizeObserver.disconnect();
  }, []);

  // Derive container dimensions from props and observed container size
  useEffect(() => {
    if (ratio === false) {
      if (isFullscreen) {
        setContainerWidth(observedWidth);
        setContainerHeight(observedHeight);
      } else {
        setContainerWidth(width || observedWidth);
        setContainerHeight(height || observedHeight);
      }
      return;
    }

    const actualRatio = typeof ratio === "number" ? ratio : MUSHAF_RATIO;

    if (isFullscreen) {
      if (observedWidth > 0 && observedHeight > 0) {
        const screenRatio = observedWidth / observedHeight;
        if (screenRatio > actualRatio) {
          setContainerHeight(observedHeight);
          setContainerWidth(observedHeight * actualRatio);
        } else {
          setContainerWidth(observedWidth);
          setContainerHeight(observedWidth / actualRatio);
        }
      }
      return;
    }

    // Not fullscreen
    if (width && height) {
      setContainerWidth(width);
      setContainerHeight(height);
    } else if (width) {
      setContainerWidth(width);
      setContainerHeight(width / actualRatio);
    } else if (height) {
      const targetWidth = height * actualRatio;
      if (observedWidth > 0 && targetWidth > observedWidth) {
        setContainerWidth(observedWidth);
        setContainerHeight(observedWidth / actualRatio);
      } else {
        setContainerWidth(targetWidth);
        setContainerHeight(height);
      }
    } else {
      // Neither prop is provided, compute based on fit and observed size
      if (fit === "height") {
        if (observedHeight > 0) {
          const targetWidth = observedHeight * actualRatio;
          if (observedWidth > 0 && targetWidth > observedWidth) {
            setContainerWidth(observedWidth);
            setContainerHeight(observedWidth / actualRatio);
          } else {
            setContainerWidth(targetWidth);
            setContainerHeight(observedHeight);
          }
        }
      } else {
        if (observedWidth > 0) {
          const targetHeight = observedWidth / actualRatio;
          if (observedHeight > 0 && targetHeight > observedHeight) {
            setContainerHeight(observedHeight);
            setContainerWidth(observedHeight * actualRatio);
          } else {
            setContainerWidth(observedWidth);
            setContainerHeight(targetHeight);
          }
        }
      }
    }
  }, [width, height, observedWidth, observedHeight, ratio, fit, isFullscreen]);

  const handleFullscreenToggle = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    if (!document.fullscreenElement) {
      container
        .requestFullscreen()
        .then(() => {
          setIsFullscreen(true);
          onFullscreenToggle?.(true);
        })
        .catch((err) => {
          console.error("Failed to enter fullscreen:", err);
        });
    } else {
      document
        .exitFullscreen()
        .then(() => {
          setIsFullscreen(false);
          onFullscreenToggle?.(false);
        })
        .catch((err) => {
          console.error("Failed to exit fullscreen:", err);
        });
    }
  }, [onFullscreenToggle]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      const isCurrentlyFullscreen = !!document.fullscreenElement;
      setIsFullscreen(isCurrentlyFullscreen);
      if (isCurrentlyFullscreen) {
        onFullscreenToggle?.(true);
      }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, [onFullscreenToggle]);

  useEffect(() => {
    setIsFullscreen(fullscreen);
  }, [fullscreen]);

  const handleMouseMove = useCallback(() => {
    setShowControls(true);
    if (hideControlsTimerRef.current) {
      clearTimeout(hideControlsTimerRef.current);
    }
    hideControlsTimerRef.current = setTimeout(() => {
      setShowControls(false);
    }, 3000);
  }, []);

  const handleLoadPage = useCallback(
    async (pageNum: number) => {
      if (!calculatorRef.current || !containerRef.current) return;

      const cached = getCachedPage(layoutRef.current, pageNum);
      if (!cached) setLoading(true);
      try {
        await loadFont(layoutRef.current, pageNum, fontVariant);
        const quranPage =
          cached ?? (await loadPage(layoutRef.current, pageNum));
        if (!quranPage) return;

        const calculatedLayout =
          calculatorRef.current.calculatePageLayout(quranPage);

        setPageLayout(calculatedLayout);
        setCurrentPage(pageNum);
        onLoad?.(calculatedLayout);
      } catch (error) {
        console.error("Failed to load page:", error);
      } finally {
        setLoading(false);
      }
    },
    [onLoad, fontVariant],
  );

  // Init layout calculator
  useEffect(() => {
    calculatorRef.current = createLayoutCalculator({
      pageWidth: containerWidth,
      pageHeight: containerHeight,
      verticalPadding,
    });

    handleLoadPage(page);
    loadSurahNameFont(surahNameFont);

    return () => {
      calculatorRef.current = null;
    };
  }, [
    containerWidth,
    containerHeight,
    page,
    handleLoadPage,
    surahNameFont,
    verticalPadding,
  ]);

  useEffect(() => {
    layoutRef.current = mushafLayout;
    handleLoadPage(page);

    if (getLayout(mushafLayout)?.fonts.ayah) loadAyatMarkerFont(mushafLayout);
  }, [mushafLayout, page, handleLoadPage]);

  useEffect(() => {
    loadBismillahFont(mushafLayout);
    getBismillahWords(mushafLayout).then(setBismillahWords);
  }, [mushafLayout]);


  // The calculator places the lines, but only the browser knows the shaped
  // metrics of the chosen face. Measure the rendered page once the font is
  // ready and shrink every word on the page by the same factor until the
  // longest line, including padding and ayah markers, fits.
  useLayoutEffect(() => {
    if (!pageLayout || !sheetRef.current) return;
    let cancelled = false;

    const measure = () => {
      const sheet = sheetRef.current;
      if (cancelled || !sheet || typeof document === "undefined") return;
      const firstRow = sheet.querySelector<HTMLElement>("[data-word-row]");
      if (!firstRow || firstRow.getBoundingClientRect().width <= 0) return;

      const context = document.createElement("canvas").getContext("2d");
      if (!context) return;

      const fitLines: FitLine[] = [];
      for (const lineEl of sheet.querySelectorAll<HTMLElement>("[data-line]")) {
        const row = lineEl.querySelector<HTMLElement>("[data-word-row]");
        if (!row) continue;
        const rowStyle = getComputedStyle(row);
        const rowWidth =
          row.getBoundingClientRect().width -
          (parseFloat(rowStyle.paddingLeft) || 0) -
          (parseFloat(rowStyle.paddingRight) || 0);
        if (rowWidth <= 0) continue;
        const gap = parseFloat(rowStyle.columnGap) || 0;
        const words = row.querySelectorAll<HTMLElement>("[data-word]");
        if (words.length === 0) continue;

        const lineHeight = parseFloat(getComputedStyle(lineEl).height) || 0;
        if (lineHeight <= 0) continue;
        // Measure at the unscaled base size so the result never depends on the
        // scale currently applied to the DOM. A second pass must be able to
        // grow the text back when the page is switched.
        const baseFontSize = clamp(10, baseFontSizeForLineHeight(lineHeight), 200);

        let inkHeight = 0;
        const fitWords: FitWord[] = [];
        for (const word of words) {
          const wordStyle = getComputedStyle(word);
          const padding =
            (parseFloat(wordStyle.paddingLeft) || 0) +
            (parseFloat(wordStyle.paddingRight) || 0);
          const inner = word.firstElementChild as HTMLElement | null;
          if (word.querySelector("img")) {
            fitWords.push({
              width:
                inner?.getBoundingClientRect().width ??
                word.getBoundingClientRect().width,
              padding,
              fixed: true,
            });
            continue;
          }
          const textStyle = getComputedStyle(inner ?? word);
          context.font = `${baseFontSize}px ${textStyle.fontFamily}`;
          const metrics = context.measureText(word.textContent ?? "");
          fitWords.push({ width: metrics.width, padding });
          inkHeight = Math.max(
            inkHeight,
            (metrics.actualBoundingBoxAscent ?? 0) +
              (metrics.actualBoundingBoxDescent ?? 0),
          );
        }
        if (fitWords.length === 0) continue;
        fitLines.push({
          width: rowWidth,
          gap,
          words: fitWords,
          height: lineHeight,
          inkHeight,
        });
      }

      const scale = Math.max(
        0.5,
        Math.min(
          1,
          pageFitScale(fitLines, { safety: 0.99, minHeightScale: 0.9 }),
        ),
      );
      setMeasuredFitScale((previous) => {
        const baseline = previous ?? 1;
        return Math.abs(baseline - scale) < 0.0005 ? previous : scale;
      });
      onFitScaleRef.current?.(scale);
    };

    const fonts = typeof document !== "undefined" ? document.fonts : undefined;
    if (fonts?.status === "loaded") {
      measure();
    } else if (fonts?.ready) {
      fonts.ready.then(() => {
        if (!cancelled) measure();
      });
    } else {
      measure();
    }

    return () => {
      cancelled = true;
    };
  }, [pageLayout, mushafLayout, fontVariant, containerWidth, containerHeight]);

  const handleNextPage = useCallback(async () => {
    const next = currentPage + 1;
    await handleLoadPage(next);
    onPageChange?.(next);
  }, [currentPage, handleLoadPage, onPageChange]);

  const handlePrevPage = useCallback(async () => {
    const prev = currentPage - 1;
    await handleLoadPage(prev);
    onPageChange?.(prev);
  }, [currentPage, handleLoadPage, onPageChange]);

  const handleGoToPage = useCallback(
    async (pageNum: number) => {
      await handleLoadPage(pageNum);
      onPageChange?.(pageNum);
    },
    [handleLoadPage, onPageChange],
  );

  // Keyboard navigation support
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        handlePrevPage();
      } else if (e.key === "ArrowLeft") {
        handleNextPage();
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [handleNextPage, handlePrevPage]);

  const handleWordPress = useCallback((word: WordClickedData) => {
    if (selectedWordId === undefined) setUncontrolledSelectedWordId(word.id);
    onWordClick?.(word);
  }, [selectedWordId, onWordClick]);

  const handleWordLongPress = useCallback((word: WordClickedData) => {
    if (selectedWordId === undefined) setUncontrolledSelectedWordId(word.id);
    onWordLongPress?.(word);
  }, [selectedWordId, onWordLongPress]);

  return (
    /* eslint-disable jsx-a11y/no-noninteractive-tabindex */
    <div
      ref={containerRef}
      className={className}
      role="region"
      aria-label="Quran Viewer"
      style={{
        position: "relative",
        width: isFullscreen ? "100vw" : "100%",
        height: isFullscreen ? "100vh" : "100%",
        background:
          backgroundColor ?? (theme === "dark" ? "#1a1a2e" : "#fafafa"),
        overflow: "hidden",
        fontFamily: "system-ui, -apple-system, sans-serif",
        direction: "rtl",
        display: "flex",
        justifyContent: "center",
        cursor: isFullscreen ? (showControls ? "default" : "none") : "default",
      }}
      onMouseMove={handleMouseMove}
      tabIndex={0}
    >
      {loading && <Loading theme={theme} />}

      {!loading && pageLayout && (
        <div
          style={{
            width: containerWidth,
            height: containerHeight,
            position: "relative",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <div
            ref={sheetRef}
            style={{
              position: "relative",
              width: "100%",
              height: containerHeight,
              overflow: "hidden",
            }}
          >
            {pageLayout.lines.map((line) => {
              const isCenteredLine =
                line.isCentered ||
                CENTERED_PAGES_HORIZONTAL_SET.has(currentPage);

              const lineH = line.height || pageLayout.metrics.lineHeight;
              // Use the shared base size (line height / 1.42) and the measured
              // page fit scale so glyphs stay inside the line box.
              const fontSizeWord =
                clamp(10, baseFontSizeForLineHeight(lineH), 200) *
                paintFitScale;
              const fontSizeSurahHeader = clamp(16, lineH / 1.7, 200);

              return (
                <Line
                  key={line.lineNumber}
                  line={line}
                  isCenteredLine={isCenteredLine}
                  theme={theme}
                  fontSizeSurahHeader={fontSizeSurahHeader}
                  fontSizeWord={fontSizeWord}
                  bismillahWords={bismillahWords}
                  mushafLayout={mushafLayout}
                  lineHeight={lineH}
                  onWordClick={handleWordPress}
                  onWordLongPress={handleWordLongPress}
                  selectedWordId={resolvedSelectedWordId}
                  ahkam={ahkam}
                  surahNameFont={surahNameFont}
                  surahNumberToFontCode={surahNumberToFontCode}
                  getSurahFrameUrl={getSurahFrameUrl}
                  paddingLeft={pageLayout.metrics.pagePadding.left}
                  paddingRight={pageLayout.metrics.pagePadding.right}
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
                  ornamentStyle={ornamentStyle}
                  numberingSystem={numberingSystem}
                  fontVariant={fontVariant}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* Navigation controls - positioned relative to the main container */}
      {navigationControls && (
        <div
          style={{
            position: "absolute",
            bottom: 20,
            left: "50%",
            transform: "translateX(-50%)",
            opacity: showControls ? 1 : 0,
            pointerEvents: showControls ? "auto" : "none",
            transition: "opacity 0.3s ease",
            zIndex: 10,
          }}
        >
          {!loading && pageLayout && (
            <NavigationControls
              currentPage={currentPage}
              totalPages={604}
              onNext={handleNextPage}
              onPrev={handlePrevPage}
              onGoTo={handleGoToPage}
              theme={theme}
              width={containerWidth}
              isFullscreen={isFullscreen}
              onFullscreenToggle={handleFullscreenToggle}
            />
          )}
        </div>
      )}
    </div>

    /* eslint-enable jsx-a11y/no-noninteractive-tabindex */
  );
};

export default OpenQuranView;
