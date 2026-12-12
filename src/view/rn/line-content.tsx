import React from "react";
import { Text } from "react-native";
import type { MushafLayout, Word, WordClickedData } from "../../core";
import { wordAhkamColor } from "../../core/word-tajweed";
import { getLayout, getTextFontFamily } from "../../registry";

export type LineContentProps = {
  words: Word[];
  mushafLayout: MushafLayout;
  fontVariant?: string;
  selectedWordId?: number | null;
  onWordPress?: (data: WordClickedData) => void;
  interactive?: boolean;
  color?: string;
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
 * The shaped content of one line: each word is a nested Text run (so taps and
 * ahkam colours stay per-word) joined by real spaces, and the whole line is one
 * Text so the platform shapes and orders it as continuous Arabic.
 */
export function LineContent({
  words,
  mushafLayout,
  fontVariant,
  selectedWordId,
  onWordPress,
  interactive = false,
  color,
}: LineContentProps) {
  const ahkamPrecedence = getLayout(mushafLayout)?.ahkamPrecedence;

  return (
    <>
      {words.map((word, index) => {
        const isAyahEnd = word.charType === "end";
        const family = wordFamily(
          mushafLayout,
          word.pageNumber,
          isAyahEnd,
          fontVariant,
        );
        const text = isAyahEnd
          ? `﴾${word.verse}﴿`
          : word.text || `[${word.id}]`;
        // One run per word, never a run per tajweed segment: React Native
        // shapes each styled nested Text on its own, so splitting inside a
        // word breaks its joins (the ح of ٱلرَّحِيمِ stops joining the ي).
        // The word keeps the rule that covers most of its letters.
        const ahkamColor = isAyahEnd
          ? null
          : wordAhkamColor(word, ahkamPrecedence);
        const highlight =
          interactive && word.id === selectedWordId
            ? { backgroundColor: "rgba(255,215,0,0.5)" }
            : undefined;
        return (
          <React.Fragment key={`${word.id}:${index}`}>
            <Text
              allowFontScaling={false}
              suppressHighlighting
              onPress={
                interactive
                  ? () =>
                      onWordPress?.({
                        id: word.id,
                        surahNumber: word.surah,
                        ayahNumber: word.verse,
                        position: word.position,
                        text: word.text,
                        charType: word.charType,
                      })
                  : undefined
              }
              style={[
                family ? { fontFamily: family } : null,
                { color: ahkamColor ?? color ?? undefined },
                highlight,
              ]}
            >
              {text}
            </Text>
            {index < words.length - 1 ? " " : null}
          </React.Fragment>
        );
      })}
    </>
  );
}
