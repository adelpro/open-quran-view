import {
  CSSProperties,
  KeyboardEvent,
  MouseEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  formatVerseNumber,
  getAyahMarker,
  getSurahHeader,
  isWordHighlighted as wordIsHighlighted,
  type LineLayout,
  type MushafLayout,
  type NumberingSystem,
  type OrnamentChoice,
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
  wordHighlightColor?: string;
  verseHighlightColor?: string;
};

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
  wordHighlightColor = "rgba(255, 215, 0, 0.5)",
  verseHighlightColor = "rgba(135, 206, 250, 0.25)",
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
  const [highlightRange, setHighlightRange] = useState<{
    left: number;
    width: number;
    isStart: boolean;
    isEnd: boolean;
  } | null>(null);

  useLayoutEffect(() => {
    if (!highlightedVerse || !containerRef.current) {
      setHighlightRange(null);
      return;
    }

    const wordsInLine = line.words;
    const highlightedIndices = wordsInLine
      .map((w, i) =>
        w.surah === highlightedVerse.surah && w.verse === highlightedVerse.verse
          ? i
          : -1,
      )
      .filter((i) => i !== -1);

    if (highlightedIndices.length === 0) {
      setHighlightRange(null);
      return;
    }

    const firstIdx = highlightedIndices[0];
    const lastIdx = highlightedIndices[highlightedIndices.length - 1];

    const container = containerRef.current;
    const wordElements = container.querySelectorAll("[data-word-idx]");

    // Find the actual DOM elements for our range
    // Note: index in wordElements might match line.words index
    const firstEl = Array.from(wordElements).find(
      (el) => (el as HTMLElement).dataset.wordIdx === firstIdx.toString(),
    ) as HTMLElement;
    const lastEl = Array.from(wordElements).find(
      (el) => (el as HTMLElement).dataset.wordIdx === lastIdx.toString(),
    ) as HTMLElement;

    if (firstEl && lastEl) {
      // In RTL, the "first" word (lowest index) is on the right
      // the "last" word (highest index) is on the left
      const rightEdge = firstEl.offsetLeft + firstEl.offsetWidth;
      const leftEdge = lastEl.offsetLeft;

      // We can't easily know if it's the absolute end without metadata,
      // but we can use the existing line segment logic.
      const isStartOfSegment =
        firstIdx === 0 ||
        wordsInLine[firstIdx - 1].verse !== highlightedVerse.verse;
      const isEndOfSegment =
        lastIdx === wordsInLine.length - 1 ||
        wordsInLine[lastIdx + 1].verse !== highlightedVerse.verse;

      setHighlightRange({
        left: leftEdge,
        width: rightEdge - leftEdge,
        isStart: isStartOfSegment,
        isEnd: isEndOfSegment,
      });
    }
  }, [highlightedVerse, line.words, paddingLeft, paddingRight]);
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
      {/* Absolute highlight layer */}
      {highlightRange && (
        <div
          style={{
            position: "absolute",
            left: highlightRange.left,
            width: highlightRange.width,
            height: lineHeight - 4,
            top: 2,
            backgroundColor: verseHighlightColor,
            borderTopRightRadius: highlightRange.isStart ? 8 : 0,
            borderBottomRightRadius: highlightRange.isStart ? 8 : 0,
            borderTopLeftRadius: highlightRange.isEnd ? 8 : 0,
            borderBottomLeftRadius: highlightRange.isEnd ? 8 : 0,
            zIndex: 0,
            pointerEvents: "none",
          }}
        />
      )}

      {line.lineType === "header" ? (
        surahHeader ? (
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
        )
      ) : line.lineType === "bismillah" ? (
        <div data-word-row style={wordContainerStyle}>
          {bismillahWords.map(renderBismillahWord)}
        </div>
      ) : (
        <div data-word-row style={wordContainerStyle}>{line.words.map(renderWord)}</div>
      )}
    </div>
  );
}
