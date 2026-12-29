import React from "react";
import {
  Text,
  View,
  type LayoutChangeEvent,
  type LayoutRectangle,
} from "react-native";
import type {
  MushafLayout,
  Word,
  WordClickedData,
  WordLocation,
} from "../../core";
import { formatVerseNumber, type NumberingSystem } from "../../core/verse-number";
import {
  findVerseRangeRuns,
  findVerseRuns,
  unionRect,
  type Rect,
  type VerseRangeHighlight,
  type VerseRef,
  type VerseRun,
} from "../../core/verse-highlight";
import {
  isWordHidden,
  type HiddenInput,
  type MaskStyle,
} from "../../core/memorization";
import { isWordHighlighted as wordIsHighlighted } from "../../core/word-location";
import { rnWordSegments } from "../../core/word-tajweed";
import { getLayout, getTextFontFamily } from "../../registry";

const DEFAULT_WORD_HIGHLIGHT = "rgba(255, 215, 0, 0.5)";
const DEFAULT_VERSE_HIGHLIGHT = "rgba(135, 206, 250, 0.25)";

type WordRunProps = {
  word: Word;
  mushafLayout: MushafLayout;
  fontVariant?: string;
  selectedWordId?: number | null;
  highlightedWords?: WordLocation[];
  highlightedVerse?: { surah: number; verse: number } | null;
  wordHighlightColor?: string;
  verseHighlightColor?: string;
  hidden?: HiddenInput;
  revealedWords?: WordLocation[];
  revealedVerses?: VerseRef[];
  maskStyle?: MaskStyle;
  hideAyahMarkers?: boolean;
  lineNumber?: number;
  theme?: "light" | "dark";
  /** Colour letters by tajweed/ahkam rule when the pack ships them. Default true. */
  ahkam?: boolean;
  onWordPress?: (data: WordClickedData) => void;
  onWordLongPress?: (data: WordClickedData) => void;
  interactive: boolean;
  color?: string;
  fontSize?: number;
  numberingSystem?: NumberingSystem;
  onWordLayout?: (wordId: number, layout: LayoutRectangle) => void;
};

/** One word as its own Text run, so taps and highlights stay per-word.
 * Ahkam runs are nested coloured Text spans whose boundaries carry U+200D, so
 * Android shapes each run in its joining form without splitting marks or
 * lam-alif ligatures. */
function WordRun({
  word,
  mushafLayout,
  fontVariant,
  selectedWordId,
  highlightedWords,
  highlightedVerse,
  wordHighlightColor,
  verseHighlightColor,
  hidden,
  revealedWords,
  revealedVerses,
  maskStyle = "blank",
  hideAyahMarkers = false,
  lineNumber = 0,
  theme = "light",
  ahkam = true,
  onWordPress,
  onWordLongPress,
  interactive,
  color,
  fontSize,
  numberingSystem = "auto",
  onWordLayout,
}: WordRunProps) {
  const isAyahEnd = word.charType === "end";
  const family = wordFamily(
    mushafLayout,
    word.pageNumber,
    isAyahEnd,
    fontVariant,
  );
  // AyatMarker (ayat-quran-2.ttf) draws the verse digits as plain numerals;
  // U+FD3E/U+FD3F are empty glyphs (1103 of 2048 units) in that face, so
  // wrapping the number in them only added wide blank margins beside it.
  const text = isAyahEnd
    ? formatVerseNumber(word.verse, numberingSystem)
    : word.text || `[${word.id}]`;
  const wordHidden =
    interactive &&
    isWordHidden(word, lineNumber, hidden, {
      revealedWords,
      revealedVerses,
      hideAyahMarkers,
    });
  const isWordHighlighted =
    interactive && wordIsHighlighted(word, highlightedWords, selectedWordId);
  const isVerseHighlighted =
    interactive &&
    highlightedVerse != null &&
    highlightedVerse.surah === word.surah &&
    highlightedVerse.verse === word.verse;
  const highlight = isWordHighlighted
    ? { backgroundColor: wordHighlightColor ?? DEFAULT_WORD_HIGHLIGHT }
    : isVerseHighlighted
      ? { backgroundColor: verseHighlightColor ?? DEFAULT_VERSE_HIGHLIGHT }
      : undefined;
  const maskStyleObj = !wordHidden
    ? undefined
    : maskStyle === "underline"
      ? {
          color: "transparent",
          borderBottomWidth: 1.5,
          borderBottomColor:
            theme === "dark"
              ? "rgba(255, 255, 255, 0.35)"
              : "rgba(37, 49, 61, 0.35)",
        }
      : maskStyle === "blur"
        ? {
            color: "transparent",
            backgroundColor: isWordHighlighted
              ? (wordHighlightColor ?? DEFAULT_WORD_HIGHLIGHT)
              : theme === "dark"
                ? "rgba(255, 255, 255, 0.16)"
                : "rgba(37, 49, 61, 0.12)",
            borderRadius: 4,
          }
        : { color: "transparent" };
  const ahkamPrecedence = getLayout(mushafLayout)?.ahkamPrecedence;
  const ahkamSegments =
    !wordHidden && ahkam && !isAyahEnd && word.tajweed && word.tajweed.length > 0
      ? rnWordSegments(word, ahkamPrecedence)
      : null;
  const hasPerLetterAhkam =
    ahkamSegments?.some((segment) => segment.color != null) ?? false;
  const payload: WordClickedData = {
    id: word.id,
    surahNumber: word.surah,
    ayahNumber: word.verse,
    position: word.position,
    text: word.text,
    charType: word.charType,
  };
  return (
    <Text
      numberOfLines={1}
      allowFontScaling={false}
      suppressHighlighting
      onLayout={
        onWordLayout
          ? (event) => onWordLayout(word.id, event.nativeEvent.layout)
          : undefined
      }
      onPress={interactive && onWordPress ? () => onWordPress(payload) : undefined}
      onLongPress={
        interactive && onWordLongPress
          ? () => onWordLongPress(payload)
          : undefined
      }
      style={[
        family ? { fontFamily: family } : null,
        fontSize ? { fontSize, includeFontPadding: false } : null,
        { color: color ?? undefined },
        highlight,
        maskStyleObj,
      ]}
    >
      {hasPerLetterAhkam && ahkamSegments
        ? ahkamSegments.map((segment, index) =>
            segment.color ? (
              <Text key={index} style={{ color: segment.color }}>
                {segment.text}
              </Text>
            ) : (
              segment.text
            ),
          )
        : text}
    </Text>
  );
}

export type LineContentProps = {
  words: Word[];
  mushafLayout: MushafLayout;
  fontVariant?: string;
  selectedWordId?: number | null;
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
  lineNumber?: number;
  theme?: "light" | "dark";
  /** Colour letters by tajweed/ahkam rule when the pack ships them. Default true. */
  ahkam?: boolean;
  onWordPress?: (data: WordClickedData) => void;
  onWordLongPress?: (data: WordClickedData) => void;
  interactive?: boolean;
  color?: string;
  /** Word text size; the justified row draws each word as its own Text. */
  fontSize?: number;
  /** Digits the ayah marker draws its number with. */
  numberingSystem?: NumberingSystem;
};

/** The font a single word draws with: the text face, or the ayah marker face. */
export function wordFamily(
  layout: MushafLayout,
  pageNumber: number,
  isAyahEnd: boolean,
  variant?: string,
): string {
  if (isAyahEnd) return "AyatMarker";
  if (getLayout(layout)?.fonts.text.strategy === "single") {
    return getTextFontFamily(layout, variant);
  }
  return `QuranFont-${layout}-p${pageNumber}`;
}

/**
 * The shaped content of one line: each word is a nested Text run joined by
 * real spaces, and the whole line is one Text so the platform shapes and
 * orders it as continuous Arabic. Used by the page's centred lines.
 */
export function LineContent({
  words,
  mushafLayout,
  fontVariant,
  selectedWordId,
  highlightedWords,
  highlightedVerse,
  highlightedVerseRange,
  wordHighlightColor,
  verseHighlightColor,
  rangeHighlightColor,
  hidden,
  revealedWords,
  revealedVerses,
  maskStyle,
  hideAyahMarkers,
  lineNumber,
  theme,
  ahkam,
  onWordPress,
  onWordLongPress,
  interactive = false,
  color,
  fontSize,
  numberingSystem,
}: LineContentProps) {
  const renderVerseGroups = (
    slice: readonly Word[],
    keyPrefix: string,
  ): React.ReactNode[] => {
    const out: React.ReactNode[] = [];
    const verseRuns = findVerseRuns(slice, interactive ? highlightedVerse : null);
    const runsByStart = new Map(verseRuns.map((run) => [run.startIndex, run]));
    let idx = 0;
    while (idx < slice.length) {
      const word = slice[idx];
      const run = runsByStart.get(idx);
      if (run) {
        const group: React.ReactNode[] = [];
        for (let g = run.startIndex; g <= run.endIndex; g += 1) {
          const groupedWord = slice[g];
          group.push(
            <WordRun
              key={`${keyPrefix}:${groupedWord.id}:${g}`}
              word={groupedWord}
              lineNumber={lineNumber}
              theme={theme}
              mushafLayout={mushafLayout}
              fontVariant={fontVariant}
              selectedWordId={selectedWordId}
              highlightedWords={highlightedWords}
              highlightedVerse={null}
              wordHighlightColor={wordHighlightColor}
              verseHighlightColor={verseHighlightColor}
              hidden={hidden}
              revealedWords={revealedWords}
              revealedVerses={revealedVerses}
              maskStyle={maskStyle}
              hideAyahMarkers={hideAyahMarkers}
              ahkam={ahkam}
              onWordPress={onWordPress}
              onWordLongPress={onWordLongPress}
              interactive={interactive}
              color={color}
              fontSize={fontSize}
              numberingSystem={numberingSystem}
            />,
          );
          if (g < run.endIndex) group.push(" ");
        }
        out.push(
          <Text
            key={`${keyPrefix}:verse:${word.id}:${run.startIndex}`}
            style={{
              backgroundColor: verseHighlightColor ?? DEFAULT_VERSE_HIGHLIGHT,
            }}
          >
            {group}
          </Text>,
        );
        idx = run.endIndex + 1;
        if (idx < slice.length) out.push(" ");
      } else {
        out.push(
          <WordRun
            key={`${keyPrefix}:${word.id}:${idx}`}
            word={word}
            lineNumber={lineNumber}
            theme={theme}
            mushafLayout={mushafLayout}
            fontVariant={fontVariant}
            selectedWordId={selectedWordId}
            highlightedWords={highlightedWords}
            highlightedVerse={null}
            wordHighlightColor={wordHighlightColor}
            verseHighlightColor={verseHighlightColor}
            hidden={hidden}
            revealedWords={revealedWords}
            revealedVerses={revealedVerses}
            maskStyle={maskStyle}
            hideAyahMarkers={hideAyahMarkers}
            ahkam={ahkam}
            onWordPress={onWordPress}
            onWordLongPress={onWordLongPress}
            interactive={interactive}
            color={color}
            fontSize={fontSize}
            numberingSystem={numberingSystem}
          />,
        );
        idx += 1;
        if (idx < slice.length) out.push(" ");
      }
    }
    return out;
  };

  if (!interactive || !highlightedVerseRange) {
    return <>{renderVerseGroups(words, "line")}</>;
  }

  const elements: React.ReactNode[] = [];
  const rangeRuns = findVerseRangeRuns(words, highlightedVerseRange);
  const rangeByStart = new Map(rangeRuns.map((run) => [run.startIndex, run]));
  const rangeBg =
    rangeHighlightColor ?? verseHighlightColor ?? DEFAULT_VERSE_HIGHLIGHT;
  let index = 0;
  while (index < words.length) {
    const run = rangeByStart.get(index);
    if (run) {
      const slice = words.slice(run.startIndex, run.endIndex + 1);
      elements.push(
        <Text
          key={`range:${run.startIndex}:${run.endIndex}`}
          style={{ backgroundColor: rangeBg }}
        >
          {renderVerseGroups(slice, `r${run.startIndex}`)}
        </Text>,
      );
      index = run.endIndex + 1;
      if (index < words.length) elements.push(" ");
    } else {
      const word = words[index];
      elements.push(
        <WordRun
          key={`out:${word.id}:${index}`}
          word={word}
          lineNumber={lineNumber}
          theme={theme}
          mushafLayout={mushafLayout}
          fontVariant={fontVariant}
          selectedWordId={selectedWordId}
          highlightedWords={highlightedWords}
          highlightedVerse={highlightedVerse}
          wordHighlightColor={wordHighlightColor}
          verseHighlightColor={verseHighlightColor}
          hidden={hidden}
          revealedWords={revealedWords}
          revealedVerses={revealedVerses}
          maskStyle={maskStyle}
          hideAyahMarkers={hideAyahMarkers}
          ahkam={ahkam}
          onWordPress={onWordPress}
          onWordLongPress={onWordLongPress}
          interactive={interactive}
          color={color}
          fontSize={fontSize}
          numberingSystem={numberingSystem}
        />,
      );
      index += 1;
      if (index < words.length) elements.push(" ");
    }
  }
  return <>{elements}</>;
}

/**
 * A justified line: every word is its own Text and the row spreads the
 * leftover space into the gaps, so the line touches both edges of its box the
 * way a printed mushaf line does. React Native cannot justify a single Text,
 * and the page's own line boxes are fixed width — space-between is what makes
 * the text fill the line instead of ending ragged.
 *
 * The row is reversed because the words arrive in reading order and Arabic
 * reads right to left, while the app runs its layout in LTR.
 */
export function WordRow({
  words,
  mushafLayout,
  fontVariant,
  selectedWordId,
  highlightedWords,
  highlightedVerse,
  highlightedVerseRange,
  wordHighlightColor,
  verseHighlightColor,
  rangeHighlightColor,
  hidden,
  revealedWords,
  revealedVerses,
  maskStyle,
  hideAyahMarkers,
  lineNumber,
  theme,
  ahkam,
  onWordPress,
  onWordLongPress,
  interactive = false,
  color,
  fontSize,
  numberingSystem,
  justify = true,
  onLayout,
}: LineContentProps & {
  justify?: boolean;
  onLayout?: (event: LayoutChangeEvent) => void;
}) {
  const [layoutState, setLayoutState] = React.useState<{
    words: Word[];
    map: Record<number, LayoutRectangle>;
  }>(() => ({ words, map: {} }));
  const layouts = layoutState.words === words ? layoutState.map : {};
  const hasVerse = interactive && highlightedVerse != null;
  const hasRange = interactive && highlightedVerseRange != null;

  const handleWordLayout = React.useCallback(
    (wordId: number, layout: LayoutRectangle) => {
      setLayoutState((prev) => {
        const base = prev.words === words ? prev.map : {};
        const previous = base[wordId];
        if (
          previous &&
          Math.abs(previous.x - layout.x) < 0.5 &&
          Math.abs(previous.y - layout.y) < 0.5 &&
          Math.abs(previous.width - layout.width) < 0.5 &&
          Math.abs(previous.height - layout.height) < 0.5
        ) {
          return prev.words === words ? prev : { words, map: base };
        }
        return {
          words,
          map: {
            ...base,
            [wordId]: {
              x: layout.x,
              y: layout.y,
              width: layout.width,
              height: layout.height,
            },
          },
        };
      });
    },
    [words],
  );

  const collectSpans = (prefix: string, runs: readonly VerseRun[]) => {
    const out: Array<{
      key: string;
      left: number;
      top: number;
      width: number;
      height: number;
    }> = [];
    for (const run of runs) {
      let firstMeasured = -1;
      let lastMeasured = -1;
      let rects: Rect[] = [];
      const flush = () => {
        const rect = unionRect(rects);
        if (rect) {
          out.push({
            key: `${prefix}:${firstMeasured}:${lastMeasured}`,
            ...rect,
          });
        }
        rects = [];
        firstMeasured = -1;
        lastMeasured = -1;
      };
      for (let i = run.startIndex; i <= run.endIndex; i += 1) {
        const measured = layouts[words[i].id];
        if (!measured) {
          flush();
          continue;
        }
        if (firstMeasured === -1) firstMeasured = i;
        lastMeasured = i;
        rects.push({
          left: measured.x,
          top: measured.y,
          width: measured.width,
          height: measured.height,
        });
      }
      flush();
    }
    return out;
  };

  const rangeSpans = hasRange
    ? collectSpans("range", findVerseRangeRuns(words, highlightedVerseRange))
    : [];
  const verseSpans = hasVerse
    ? collectSpans("verse", findVerseRuns(words, highlightedVerse))
    : [];

  return (
    <View
      testID="mushaf-line-row"
      onLayout={onLayout}
      style={{
        // A measuring row sizes to its content (justify=false), so its laid-out
        // width is the sum of the words at the current font size.
        width: justify ? "100%" : undefined,
        flexDirection: "row-reverse",
        alignItems: "center",
        justifyContent: justify ? "space-between" : "flex-start",
        overflow: "visible",
      }}
    >
      {rangeSpans.map((span) => (
        <View
          key={span.key}
          testID="mushaf-range-highlight"
          pointerEvents="none"
          style={{
            position: "absolute",
            left: span.left,
            top: span.top,
            width: span.width,
            height: span.height,
            backgroundColor:
              rangeHighlightColor ?? verseHighlightColor ?? DEFAULT_VERSE_HIGHLIGHT,
            borderRadius: 4,
          }}
        />
      ))}
      {verseSpans.map((span) => (
        <View
          key={span.key}
          testID="mushaf-verse-highlight"
          pointerEvents="none"
          style={{
            position: "absolute",
            left: span.left,
            top: span.top,
            width: span.width,
            height: span.height,
            backgroundColor: verseHighlightColor ?? DEFAULT_VERSE_HIGHLIGHT,
            borderRadius: 4,
          }}
        />
      ))}
      {words.map((word, index) => (
        <WordRun
          key={`${word.id}:${index}`}
          word={word}
          lineNumber={lineNumber}
          theme={theme}
          mushafLayout={mushafLayout}
          fontVariant={fontVariant}
          selectedWordId={selectedWordId}
          highlightedWords={highlightedWords}
          highlightedVerse={
            hasVerse && layouts[word.id] == null
              ? highlightedVerse
              : null
          }
          wordHighlightColor={wordHighlightColor}
          verseHighlightColor={verseHighlightColor}
          hidden={hidden}
          revealedWords={revealedWords}
          revealedVerses={revealedVerses}
          maskStyle={maskStyle}
          hideAyahMarkers={hideAyahMarkers}
          ahkam={ahkam}
          onWordPress={onWordPress}
          onWordLongPress={onWordLongPress}
          interactive={interactive}
          color={color}
          fontSize={fontSize}
          numberingSystem={numberingSystem}
          onWordLayout={interactive ? handleWordLayout : undefined}
        />
      ))}
    </View>
  );
}