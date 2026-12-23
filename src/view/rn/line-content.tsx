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
  const isWordHighlighted =
    interactive &&
    (word.id === selectedWordId ||
      (highlightedWords?.some((hw) =>
        hw.id != null
          ? hw.id === word.id
          : hw.surah === word.surah &&
            hw.verse === word.verse &&
            // The pack position, the same key the React and web views match and
            // the one `onWordPress` reports back, so a tap round-trips.
            hw.position === word.position,
      ) ??
        false));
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
  const ahkamPrecedence = getLayout(mushafLayout)?.ahkamPrecedence;
  const ahkamSegments =
    ahkam && !isAyahEnd && word.tajweed && word.tajweed.length > 0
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
  wordHighlightColor?: string;
  verseHighlightColor?: string;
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
  wordHighlightColor,
  verseHighlightColor,
  ahkam,
  onWordPress,
  onWordLongPress,
  interactive = false,
  color,
  fontSize,
  numberingSystem,
}: LineContentProps) {
  const elements: React.ReactNode[] = [];
  let index = 0;
  while (index < words.length) {
    const word = words[index];
    const matchesVerse =
      interactive &&
      highlightedVerse != null &&
      word.surah === highlightedVerse.surah &&
      word.verse === highlightedVerse.verse;
    if (matchesVerse) {
      const startIndex = index;
      let endIndex = index;
      while (
        endIndex < words.length &&
        highlightedVerse != null &&
        words[endIndex].surah === highlightedVerse.surah &&
        words[endIndex].verse === highlightedVerse.verse
      ) {
        endIndex += 1;
      }
      const group: React.ReactNode[] = [];
      for (let groupIndex = startIndex; groupIndex < endIndex; groupIndex += 1) {
        const groupedWord = words[groupIndex];
        group.push(
          <WordRun
            key={`${groupedWord.id}:${groupIndex}`}
            word={groupedWord}
            mushafLayout={mushafLayout}
            fontVariant={fontVariant}
            selectedWordId={selectedWordId}
            highlightedWords={highlightedWords}
            highlightedVerse={null}
            wordHighlightColor={wordHighlightColor}
            verseHighlightColor={verseHighlightColor}
            ahkam={ahkam}
            onWordPress={onWordPress}
            onWordLongPress={onWordLongPress}
            interactive={interactive}
            color={color}
            fontSize={fontSize}
            numberingSystem={numberingSystem}
          />,
        );
        if (groupIndex < endIndex - 1) group.push(" ");
      }
      elements.push(
        <Text
          key={`verse:${word.id}:${startIndex}`}
          style={{
            backgroundColor: verseHighlightColor ?? DEFAULT_VERSE_HIGHLIGHT,
          }}
        >
          {group}
        </Text>,
      );
      index = endIndex;
      if (index < words.length) elements.push(" ");
    } else {
      elements.push(
        <WordRun
          key={`${word.id}:${index}`}
          word={word}
          mushafLayout={mushafLayout}
          fontVariant={fontVariant}
          selectedWordId={selectedWordId}
          highlightedWords={highlightedWords}
          highlightedVerse={null}
          wordHighlightColor={wordHighlightColor}
          verseHighlightColor={verseHighlightColor}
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
  wordHighlightColor,
  verseHighlightColor,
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
  const layoutsRef = React.useRef<Record<number, LayoutRectangle>>({});
  const prevWordsRef = React.useRef(words);
  if (prevWordsRef.current !== words) {
    prevWordsRef.current = words;
    layoutsRef.current = {};
  }
  const [, setLayoutTick] = React.useState(0);
  const hasVerse = interactive && highlightedVerse != null;
  const hasVerseRef = React.useRef(hasVerse);
  hasVerseRef.current = hasVerse;

  const handleWordLayout = React.useCallback(
    (wordId: number, layout: LayoutRectangle) => {
      const previous = layoutsRef.current[wordId];
      if (
        previous &&
        Math.abs(previous.x - layout.x) < 0.5 &&
        Math.abs(previous.y - layout.y) < 0.5 &&
        Math.abs(previous.width - layout.width) < 0.5 &&
        Math.abs(previous.height - layout.height) < 0.5
      ) {
        return;
      }
      layoutsRef.current[wordId] = {
        x: layout.x,
        y: layout.y,
        width: layout.width,
        height: layout.height,
      };
      if (hasVerseRef.current) setLayoutTick((value) => value + 1);
    },
    [],
  );

  const verseSpans: Array<{
    key: string;
    left: number;
    top: number;
    width: number;
    height: number;
  }> = [];
  if (hasVerse) {
    let span: {
      firstIndex: number;
      lastIndex: number;
      minX: number;
      maxX: number;
      minY: number;
      maxY: number;
    } | null = null;
    const flushSpan = () => {
      if (!span) return;
      verseSpans.push({
        key: `verse:${span.firstIndex}:${span.lastIndex}`,
        left: span.minX,
        top: span.minY,
        width: span.maxX - span.minX,
        height: span.maxY - span.minY,
      });
      span = null;
    };
    words.forEach((word, index) => {
      const matches =
        highlightedVerse != null &&
        word.surah === highlightedVerse.surah &&
        word.verse === highlightedVerse.verse;
      const measured = layoutsRef.current[word.id];
      if (!matches || !measured) {
        flushSpan();
        return;
      }
      if (!span) {
        span = {
          firstIndex: index,
          lastIndex: index,
          minX: measured.x,
          maxX: measured.x + measured.width,
          minY: measured.y,
          maxY: measured.y + measured.height,
        };
      } else {
        span.lastIndex = index;
        span.minX = Math.min(span.minX, measured.x);
        span.maxX = Math.max(span.maxX, measured.x + measured.width);
        span.minY = Math.min(span.minY, measured.y);
        span.maxY = Math.max(span.maxY, measured.y + measured.height);
      }
    });
    flushSpan();
  }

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
          mushafLayout={mushafLayout}
          fontVariant={fontVariant}
          selectedWordId={selectedWordId}
          highlightedWords={highlightedWords}
          highlightedVerse={
            hasVerse && layoutsRef.current[word.id] == null
              ? highlightedVerse
              : null
          }
          wordHighlightColor={wordHighlightColor}
          verseHighlightColor={verseHighlightColor}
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