import {
  CSSProperties,
  KeyboardEvent,
  MouseEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  findVerseRangeRuns,
  findVerseRuns,
  formatVerseNumber,
  getAyahMarker,
  getSurahHeader,
  isHeaderHidden,
  isWordHidden,
  isWordHighlighted as wordIsHighlighted,
  type HiddenInput,
  type LineLayout,
  type MaskStyle,
  type MushafLayout,
  type NumberingSystem,
  type OrnamentChoice,
  type VerseRangeHighlight,
  type VerseRef,
  type VerseRun,
  type Word,
  type WordLayout,
  type WordClickedData,
  type WordLocation,
} from "../../core";
import { wordSegments } from "../../core/word-tajweed";
import {
  getLayout,
  getOrnamentStyle,
  getTextFontStack,
  resolveSurahName,
  usesGlobalFont,
  type OrnamentStyle,
  type SurahNameFontId,
} from "../../registry";
import { AyahMarkerOrnament, SurahHeaderOrnament } from "./ornaments";
import { createLongPressDetector, type LongPressDetector } from "../shared/long-press";

type Props = {
  line: LineLayout;
  isCenteredLine: boolean;
  theme: "light" | "dark";
  fontSizeSurahHeader: number;
  fontSizeWord: number;
  bismillahWords: Word[];
  mushafLayout: MushafLayout;
  lineHeight: number;
  surahNumberToFontCode: (surahNumber: number) => string;
  getSurahFrameUrl: () => string;
  paddingLeft: number;
  paddingRight: number;
  /** Which decoration set to draw; \`auto\` follows the layout. */
  ornamentStyle?: OrnamentChoice;
  /** Which digits ayah numbers use; \`auto\` follows the system locale. */
  numberingSystem?: NumberingSystem;
  onWordClick?: (word: WordClickedData) => void;
  onWordLongPress?: (word: WordClickedData) => void;
  selectedWordId?: number | null;
  ahkam?: boolean;
  /** Text face id for this layout; see `listFontVariants(layout)`. */
  fontVariant?: string;
  /** Surah-header face id; omitted keeps the legacy v4 header. */
  surahNameFont?: SurahNameFontId;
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
};

type HighlightSegment = {
  left: number;
  width: number;
  isStart: boolean;
  isEnd: boolean;
};

function measureRunSegments(
  container: HTMLElement,
  runs: readonly VerseRun[],
): HighlightSegment[] {
  if (runs.length === 0) return [];
  const wordElements = Array.from(
    container.querySelectorAll("[data-word-idx]"),
  ) as HTMLElement[];
  const byIdx = new Map<string, HTMLElement>();
  for (const el of wordElements) {
    if (el.dataset.wordIdx !== undefined) {
      byIdx.set(el.dataset.wordIdx, el);
    }
  }
  const segments: HighlightSegment[] = [];
  for (const run of runs) {
    const firstEl = byIdx.get(String(run.startIndex));
    const lastEl = byIdx.get(String(run.endIndex));
    if (!firstEl || !lastEl) continue;
    // In RTL, the "first" word (lowest index) is on the right
    // and the "last" word (highest index) is on the left.
    const rightEdge = firstEl.offsetLeft + firstEl.offsetWidth;
    const leftEdge = lastEl.offsetLeft;
    segments.push({
      left: leftEdge,
      width: rightEdge - leftEdge,
      isStart: run.isStart,
      isEnd: run.isEnd,
    });
  }
  return segments;
}

export default function Line({
  line,
  isCenteredLine,
  theme,
  fontSizeWord,
  bismillahWords,
  mushafLayout,
  lineHeight,
  onWordClick,
  onWordLongPress,
  selectedWordId,
  ahkam = true,
  surahNumberToFontCode,
  getSurahFrameUrl,
  fontSizeSurahHeader,
  paddingLeft,
  paddingRight,
  highlightedWords = [],
  highlightedVerse = null,
  highlightedVerseRange = null,
  wordHighlightColor = "rgba(255, 215, 0, 0.5)",
  verseHighlightColor = "rgba(135, 206, 250, 0.25)",
  rangeHighlightColor,
  hidden,
  revealedWords,
  revealedVerses,
  maskStyle = "blank",
  hideAyahMarkers = false,
  hideHeaders = false,
  ornamentStyle = "auto",
  numberingSystem = "auto",
  surahNameFont,
  fontVariant,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const textFontStack = getTextFontStack(mushafLayout, fontVariant);
  const ahkamPrecedence = getLayout(mushafLayout)?.ahkamPrecedence;
  const resolvedOrnamentStyle: OrnamentStyle | undefined =
    ornamentStyle === "none"
      ? undefined
      : ornamentStyle === "auto"
        ? getOrnamentStyle(mushafLayout)
        : ornamentStyle;
  const ayahMarker = resolvedOrnamentStyle
    ? getAyahMarker(resolvedOrnamentStyle)
    : undefined;
  const surahHeader = resolvedOrnamentStyle
    ? getSurahHeader(resolvedOrnamentStyle)
    : undefined;
  const [rangeSegments, setRangeSegments] = useState<HighlightSegment[]>([]);
  const [verseSegments, setVerseSegments] = useState<HighlightSegment[]>([]);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) {
      setRangeSegments([]);
      setVerseSegments([]);
      return;
    }

    if (highlightedVerseRange) {
      setRangeSegments(
        measureRunSegments(
          container,
          findVerseRangeRuns(line.words, highlightedVerseRange),
        ),
      );
    } else {
      setRangeSegments([]);
    }

    if (highlightedVerse) {
      setVerseSegments(
        measureRunSegments(
          container,
          findVerseRuns(line.words, highlightedVerse),
        ),
      );
    } else {
      setVerseSegments([]);
    }
  }, [
    highlightedVerse,
    highlightedVerseRange,
    line.words,
    paddingLeft,
    paddingRight,
  ]);
  const longPressRef = useRef<LongPressDetector | null>(null);
  const wordPayload = (word: WordLayout): WordClickedData => ({
    id: word.id,
    surahNumber: word.surah,
    ayahNumber: word.verse,
    position: word.position,
    text: word.text,
    charType: word.charType,
  });
  const handleWordClick = (word: WordLayout) => {
    onWordClick?.(wordPayload(word));
  };
  const handleWordLongPress = (word: WordLayout) => {
    onWordLongPress?.(wordPayload(word));
  };

  const handleKeyDown = (event: KeyboardEvent, word: WordLayout) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleWordClick(word);
    }
  };

  const wordContainerStyle: CSSProperties = {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    padding: "1px",
    justifyContent: isCenteredLine ? "center" : "space-between",
    gap: "1px",
    overflow: "hidden",
  };

  const getWordStyle = (isAyahEnd: boolean): CSSProperties => ({
    fontFamily: textFontStack,
    fontSize: fontSizeWord,
    color: theme === "dark" ? "#fff" : "#34495e",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    height: lineHeight,
    lineHeight: `${lineHeight}px`,
    verticalAlign: "middle",
    width: "auto",
    cursor: "pointer",
    padding: isAyahEnd ? "0px" : "1px 2px",
    // The ornament already carries its own breathing room inside its box;
    // extra margins read as a hole in the line.
    margin: "0px",
    borderRadius: 4,
    transition: "background 0.2s",
    flexShrink: isAyahEnd ? 0 : 1,
    minWidth: "auto",
  });

  const handleMouseEnter = (event: MouseEvent<HTMLSpanElement>) => {
    event.currentTarget.style.background =
      theme === "dark" ? "#333" : "#e0e0e0";
  };

  const handleMouseLeave = (event: MouseEvent<HTMLSpanElement>) => {
    event.currentTarget.style.background = "transparent";
  };

  const renderWord = (word: WordLayout, index: number) => {
    const isWordHighlighted = wordIsHighlighted(
      word,
      highlightedWords,
      selectedWordId,
    );

    const isVerseHighlighted =
      highlightedVerse &&
      highlightedVerse.surah === word.surah &&
      highlightedVerse.verse === word.verse;

    const isAyahEnd =
      usesGlobalFont(mushafLayout) && word.charType === "end";

    const wordHidden = isWordHidden(word, line.lineNumber, hidden, {
      revealedWords,
      revealedVerses,
      hideAyahMarkers,
    });

    const hiddenOuterStyle: CSSProperties =
      wordHidden && maskStyle === "underline"
        ? {
            borderBottom:
              theme === "dark"
                ? "1.5px dashed rgba(255,255,255,0.35)"
                : "1.5px dashed rgba(52,73,94,0.35)",
          }
        : {};

    const hiddenInnerStyle: CSSProperties = !wordHidden
      ? {}
      : maskStyle === "blur"
        ? {
            filter: "blur(6px)",
            userSelect: "none",
          }
        : {
            opacity: 0,
          };

    // The specific marker you identified (U+FCA1)
    const TARGET_MARKER = "\uFCA1";
    const isTarget = word.text && word.text.includes(TARGET_MARKER);

    // Layout Logic: If it's the marker, we treat it as a centered block
    const markerStyles: CSSProperties = isTarget
      ? {
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          minWidth: "1.2em",
          margin: "0",
          borderRadius: "4px",
          position: "relative",
          verticalAlign: "middle",
        }
      : {
          position: "relative",
          display: "inline-block",
        };

    const highlightStyles: CSSProperties = isVerseHighlighted && !isWordHighlighted
      ? {
          backgroundColor: "transparent",
          zIndex: 1,
        }
      : {};

    return (
      <span
        key={word.id}
        data-word
        data-char-type={word.charType}
        data-word-idx={index}
        data-hidden={wordHidden ? "true" : undefined}
        role="button"
        tabIndex={0}
        onClick={() => {
          if (longPressRef.current?.didLongPress()) {
            longPressRef.current = null;
            return;
          }
          handleWordClick(word);
        }}
        onKeyDown={(event) => handleKeyDown(event, word)}
        onPointerDown={(event) => {
          const detector = createLongPressDetector(() =>
            handleWordLongPress(word),
          );
          longPressRef.current = detector;
          detector.start(event);
        }}
        onPointerMove={(event) => longPressRef.current?.move(event)}
        onPointerUp={() => longPressRef.current?.end()}
        onPointerCancel={() => longPressRef.current?.end()}
        onPointerLeave={() => longPressRef.current?.end()}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        style={{
          ...getWordStyle(isAyahEnd),
          ...markerStyles,
          backgroundColor: isWordHighlighted ? wordHighlightColor : undefined,
          ...highlightStyles,
          ...hiddenOuterStyle,
        }}
      >
        <span
          style={{
            // Fixes issues where the font might overlap adjacent words.
            // Deliberately inline, not a flex container: flex items are
            // separate shaping contexts, and the ahkam runs would then be
            // shaped letter-by-letter instead of as one Arabic word.
            whiteSpace: "nowrap",
            fontSize: isTarget ? fontSizeWord * 0.9 : fontSizeWord,
            fontFamily: isAyahEnd
              ? undefined
              : usesGlobalFont(mushafLayout)
                ? textFontStack
                : "inherit",
            ...hiddenInnerStyle,
          }}
        >
          {isAyahEnd ? (
            ayahMarker ? (
              <AyahMarkerOrnament
                asset={ayahMarker}
                number={formatVerseNumber(word.verse, numberingSystem)}
                height={lineHeight}
                color={theme === "dark" ? "#f5f5f5" : "#33465b"}
              />
            ) : (
              `﴾${formatVerseNumber(word.verse, numberingSystem)}﴿`
            )
          ) : ahkam && word.tajweed && word.tajweed.length > 0 ? (
            wordSegments(word, ahkamPrecedence).map((segment, segmentIndex) => (
              <span
                key={segmentIndex}
                style={segment.color ? { color: segment.color } : undefined}
              >
                {segment.text}
              </span>
            ))
          ) : (
            word.text || `[${word.id}]`
          )}
        </span>
      </span>
    );
  };

  const renderBismillahWord = (word: Word) => (
    <span
      key={word.id}
      data-word
      data-char-type="word"
      role="button"
      tabIndex={0}
      onClick={() =>
        onWordClick?.({
          id: word.id,
          surahNumber: 1,
          ayahNumber: 0,
          position: word.position,
          text: word.text,
          charType: word.charType,
        })
      }
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onWordClick?.({
            id: word.id,
            surahNumber: 1,
            ayahNumber: 0,
            position: word.position,
            text: word.text,
            charType: word.charType,
          });
        }
      }}
      style={{
        fontFamily: usesGlobalFont(mushafLayout)
          ? textFontStack
          : line.lineType === "bismillah"
            ? '"BismillahFont", system-ui, -apple-system, sans-serif'
            : '"QuranFont", system-ui, -apple-system, sans-serif',
        fontSize: fontSizeWord,
        color: theme === "dark" ? "#fff" : "#34495e",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        height: lineHeight,
        lineHeight: `${lineHeight}px`,
        verticalAlign: "middle",
        minWidth: "auto",
        width: "auto",
        cursor: "pointer",
        padding: "2px 4px",
        borderRadius: 4,
        transition: "background 0.2s",
        flexShrink: 0,
      }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {word.text || `[${word.id}]`}
    </span>
  );

  return (
    <div
      ref={containerRef}
      data-line={line.lineNumber}
      data-line-type={line.lineType ?? "text"}
      style={{
        position: "absolute",
        left: paddingLeft,
        right: paddingRight,
        height: lineHeight,
        top: Math.max(0, line.y - lineHeight / 2),
        display: "flex",
        alignItems: "center",
        justifyContent: isCenteredLine ? "center" : "space-between",
        padding: "1px",
        overflow: "hidden",
      }}
    >
      {/* Absolute highlight layers: range underneath single verse */}
      {rangeSegments.map((seg, idx) => (
        <div
          key={`range:${idx}`}
          data-range-highlight
          style={{
            position: "absolute",
            left: seg.left,
            width: seg.width,
            height: lineHeight - 4,
            top: 2,
            backgroundColor: rangeHighlightColor ?? verseHighlightColor,
            borderTopRightRadius: seg.isStart ? 8 : 0,
            borderBottomRightRadius: seg.isStart ? 8 : 0,
            borderTopLeftRadius: seg.isEnd ? 8 : 0,
            borderBottomLeftRadius: seg.isEnd ? 8 : 0,
            zIndex: 0,
            pointerEvents: "none",
          }}
        />
      ))}
      {verseSegments.map((seg, idx) => (
        <div
          key={`verse:${idx}`}
          data-verse-highlight
          style={{
            position: "absolute",
            left: seg.left,
            width: seg.width,
            height: lineHeight - 4,
            top: 2,
            backgroundColor: verseHighlightColor,
            borderTopRightRadius: seg.isStart ? 8 : 0,
            borderBottomRightRadius: seg.isStart ? 8 : 0,
            borderTopLeftRadius: seg.isEnd ? 8 : 0,
            borderBottomLeftRadius: seg.isEnd ? 8 : 0,
            zIndex: 0,
            pointerEvents: "none",
          }}
        />
      ))}

      {line.lineType === "header" ? (
        <div
          data-hidden={
            isHeaderHidden(line.lineNumber, hidden, hideHeaders)
              ? "true"
              : undefined
          }
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: isHeaderHidden(line.lineNumber, hidden, hideHeaders)
              ? 0
              : 1,
          }}
        >
          {surahHeader ? (
            <SurahHeaderOrnament
              asset={surahHeader}
              surahNumber={line.surahNumber}
              height={lineHeight}
              fontFamily={textFontStack}
              color={theme === "dark" ? "#fff" : "#25313d"}
            />
          ) : (
            <span
              style={{
                position: "relative",
                width: "100%",
                height: "auto",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                backgroundImage: `url(${getSurahFrameUrl()})`,
                backgroundSize: "100% 100%",
              }}
            >
              <span
                style={{
                  position: "relative",
                  zIndex: 1,
                  fontSize: fontSizeSurahHeader,
                  fontWeight: "bold",
                  color: theme === "dark" ? "#fff" : "#2c3e50",
                  fontFamily: surahNameFont
                    ? `"${resolveSurahName(surahNameFont, line.surahNumber ?? 0).family}", system-ui, -apple-system, sans-serif`
                    : '"SurahNameFont", system-ui, -apple-system, sans-serif',
                  textAlign: "center",
                }}
              >
                {surahNameFont
                  ? resolveSurahName(surahNameFont, line.surahNumber ?? 0).code
                  : line.surahNumber
                    ? surahNumberToFontCode(line.surahNumber)
                    : "surah000"}
              </span>
            </span>
          )}
        </div>
      ) : line.lineType === "bismillah" ? (
        <div
          data-word-row
          data-hidden={
            isHeaderHidden(line.lineNumber, hidden, hideHeaders)
              ? "true"
              : undefined
          }
          style={{
            ...wordContainerStyle,
            opacity: isHeaderHidden(line.lineNumber, hidden, hideHeaders)
              ? 0
              : 1,
          }}
        >
          {bismillahWords.map(renderBismillahWord)}
        </div>
      ) : (
        <div data-word-row style={wordContainerStyle}>{line.words.map(renderWord)}</div>
      )}
    </div>
  );
}
