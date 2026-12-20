import React from "react";
import { Text, View, type LayoutChangeEvent } from "react-native";
import type {
  MushafLayout,
  Word,
  WordClickedData,
  WordLocation,
} from "../../core";
import { formatVerseNumber, type NumberingSystem } from "../../core/verse-number";
import { rnWordSegments } from "../../core/word-tajweed";
import { getLayout, getTextFontFamily } from "../../registry";

/**
 * Vertical margin, as a fraction of the font size, added above and below every
 * text run. Android clips glyph ink at the Text view's own bounds, and the
 * Quran faces draw marks and descenders (lam, jim, ha, kha) close to or past
 * the font's ascent and descent, so the view is made taller than the font box
 * instead of relying on the line box overflowing.
 */
export const INK_PADDING_EM = 0.2;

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
      onPress={interactive && onWordPress ? () => onWordPress(payload) : undefined}
      onLongPress={
        interactive && onWordLongPress
          ? () => onWordLongPress(payload)
          : undefined
      }
      style={[
        family ? { fontFamily: family } : null,
        fontSize
          ? { fontSize, paddingVertical: fontSize * INK_PADDING_EM }
          : null,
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
  return (
    <>
      {words.map((word, index) => (
        <React.Fragment key={`${word.id}:${index}`}>
          <WordRun
            word={word}
            mushafLayout={mushafLayout}
            fontVariant={fontVariant}
            selectedWordId={selectedWordId}
            highlightedWords={highlightedWords}
            highlightedVerse={highlightedVerse}
            wordHighlightColor={wordHighlightColor}
            verseHighlightColor={verseHighlightColor}
            ahkam={ahkam}
            onWordPress={onWordPress}
            onWordLongPress={onWordLongPress}
            interactive={interactive}
            color={color}
            fontSize={fontSize}
            numberingSystem={numberingSystem}
          />
          {index < words.length - 1 ? " " : null}
        </React.Fragment>
      ))}
    </>
  );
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
      }}
    >
      {words.map((word, index) => (
        <WordRun
          key={`${word.id}:${index}`}
          word={word}
          mushafLayout={mushafLayout}
          fontVariant={fontVariant}
          selectedWordId={selectedWordId}
          highlightedWords={highlightedWords}
          highlightedVerse={highlightedVerse}
          wordHighlightColor={wordHighlightColor}
          verseHighlightColor={verseHighlightColor}
          ahkam={ahkam}
          onWordPress={onWordPress}
          onWordLongPress={onWordLongPress}
          interactive={interactive}
          color={color}
          fontSize={fontSize}
          numberingSystem={numberingSystem}
        />
      ))}
    </View>
  );
}