import React, { useEffect, useMemo, useRef, useState } from "react";
import { Text, View } from "react-native";
import type { MushafLayout } from "../../core/types";
import type { PageLayout } from "../../core/layout-calculator";
import { LineContent, wordFamily } from "./line-content";

export type MeasureLinesProps = {
  layout: PageLayout;
  baseFontSize: number;
  mushafLayout: MushafLayout;
  fontVariant?: string;
  onScale: (scale: number) => void;
};

/**
 * Measures each text line as ONE Text at the exact font and content the page
 * draws, then reports the page-wide scale that keeps the widest line inside
 * its box. Measuring the whole line (not per-word sums) is what matches the
 * shaper's real width; React Native has no canvas measureText.
 */
export function MeasureLines({
  layout,
  baseFontSize,
  mushafLayout,
  fontVariant,
  onScale,
}: MeasureLinesProps) {
  const widths = useRef(new Map<number, number>());
  const [tick, setTick] = useState(0);

  const lines = useMemo(
    () =>
      layout.lines.filter(
        (line) => line.lineType === "text" && line.words.length > 0,
      ),
    [layout],
  );

  useEffect(() => {
    let min = 1;
    for (const line of lines) {
      const measured = widths.current.get(line.lineNumber);
      if (measured === undefined) return;
      min = Math.min(min, line.width / measured);
    }
    onScale(Math.max(0.5, Math.min(1, min * 0.99)));
  }, [tick, lines, onScale]);

  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: 10000,
        alignItems: "flex-start",
        opacity: 0,
      }}
    >
      {lines.map((line) => {
        const pageNumber = line.words[0]?.pageNumber ?? 1;
        return (
          <Text
            key={line.lineNumber}
            numberOfLines={1}
            allowFontScaling={false}
            style={{
              alignSelf: "flex-start",
              fontSize: baseFontSize,
              fontFamily: wordFamily(
                mushafLayout,
                pageNumber,
                false,
                fontVariant,
              ),
              textAlign: "right",
            }}
            onLayout={(event) => {
              const width = event.nativeEvent.layout.width;
              if (width > 0 && widths.current.get(line.lineNumber) !== width) {
                widths.current.set(line.lineNumber, width);
                setTick((value) => value + 1);
              }
            }}
          >
            <LineContent
              words={line.words}
              mushafLayout={mushafLayout}
              fontVariant={fontVariant}
            />
          </Text>
        );
      })}
    </View>
  );
}
