import React from "react";
import { View, Text } from "react-native";
import type {
  HiddenInput,
  LineLayout,
  MaskStyle,
  MushafLayout,
  VerseRangeHighlight,
  VerseRef,
  Word,
  WordClickedData,
  WordLocation,
} from "../../core";
import { isHeaderHidden } from "../../core/memorization";
import type { NumberingSystem } from "../../core/verse-number";
import { getTextFontFamily, resolveSurahName, type SurahNameFontId } from "../../registry";
import { LineContent, WordRow, wordFamily } from "./line-content";
import { SurahHeader } from "./surah-header";

export type LineProps = {
  line: LineLayout;
  fontSize: number;
  theme?: "light" | "dark";
  ornamentStyle?: string;
  bismillahWords?: Word[];
  mushafLayout: MushafLayout;
  selectedWordId: number | null;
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
  fontVariant?: string;
  /** Centre the line horizontally (page rule or line.isCentered). */
  centered?: boolean;
  numberingSystem?: NumberingSystem;
  surahNameFont?: SurahNameFontId;
  onWordPress?: (data: WordClickedData) => void;
  onWordLongPress?: (data: WordClickedData) => void;
};

/**
 * Renders one line of the page. The line box is absolutely positioned at
 * (line.x, line.y - height/2) because the calculator's y is the line centre.
 *
 * Text and bismillah lines are ONE Text each: the platform then shapes and
 * orders the Arabic continuously, and nested word runs keep taps and ahkam
 * colours. Header lines draw the surah-name code in SurahNameFont.
 */
export const Line: React.FC<LineProps> = ({
  line,
  fontSize,
  theme = "light",
  ornamentStyle,
  bismillahWords,
  mushafLayout,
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
  hideHeaders,
  ahkam,
  fontVariant,
  centered: forceCenter,
  numberingSystem,
  surahNameFont,
  onWordPress,
  onWordLongPress,
}) => {
  if (line.lineType === "header") {
    const name = resolveSurahName(surahNameFont, line.surahNumber ?? 0);
    const headerHidden = isHeaderHidden(line.lineNumber, hidden, hideHeaders);
    return (
      <View
        style={{
          position: "absolute",
          left: 0,
          top: line.y - line.height / 2,
          width: "100%",
          height: line.height,
          opacity: headerHidden ? 0 : 1,
        }}
      >
        <SurahHeader
          styleId={ornamentStyle}
          surahNumber={line.surahNumber}
          height={line.height}
          fontFamily={name.family}
          code={name.code}
          theme={theme}
        />
      </View>
    );
  }

  const pageNumber = line.words[0]?.pageNumber ?? 1;
  const textFamily =
    line.lineType === "bismillah"
      ? getTextFontFamily(mushafLayout, fontVariant)
      : wordFamily(mushafLayout, pageNumber, false, fontVariant);

  const words = line.lineType === "bismillah" ? (bismillahWords ?? []) : line.words;
  const color = theme === "dark" ? "#f5f5f5" : "#25313d";
  const centered =
    forceCenter || line.lineType === "bismillah" || line.isCentered;
  // A body line is justified to its box; centred lines (surah starts, short
  // surah ends, bismillah) keep their natural width.
  const justified = line.lineType === "text" && !centered;
  const bismillahHidden =
    line.lineType === "bismillah" &&
    isHeaderHidden(line.lineNumber, hidden, hideHeaders);

  return (
    <View
      style={{
        position: "absolute",
        left: line.x,
        top: line.y - line.height / 2,
        width: line.width,
        height: line.height,
        justifyContent: "center",
        overflow: "visible",
        opacity: bismillahHidden ? 0 : 1,
      }}
    >
      {justified ? (
        <WordRow
          words={words}
          lineNumber={line.lineNumber}
          theme={theme}
          mushafLayout={mushafLayout}
          fontVariant={fontVariant}
          selectedWordId={selectedWordId}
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
          ahkam={ahkam}
          onWordPress={onWordPress}
          onWordLongPress={onWordLongPress}
          color={color}
          fontSize={fontSize}
          numberingSystem={numberingSystem}
          interactive
        />
      ) : (
        <Text
          allowFontScaling={false}
          numberOfLines={1}
          style={{
            fontFamily: textFamily,
            fontSize,
            color,
            includeFontPadding: false,
            textAlign: centered ? "center" : "right",
          }}
        >
          <LineContent
            words={words}
            lineNumber={line.lineNumber}
            theme={theme}
            mushafLayout={mushafLayout}
            fontVariant={fontVariant}
            selectedWordId={selectedWordId}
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
            ahkam={ahkam}
            onWordPress={onWordPress}
            onWordLongPress={onWordLongPress}
            color={color}
            numberingSystem={numberingSystem}
            interactive={line.lineType === "text"}
          />
        </Text>
      )}
    </View>
  );
};
