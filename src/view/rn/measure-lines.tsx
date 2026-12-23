import React, { useCallback, useEffect, useMemo, useRef } from "react";
import { Text, View } from "react-native";
import type { MushafLayout } from "../../core/types";
import type { PageLayout } from "../../core/layout-calculator";
import { isHorizontallyCenteredPage } from "../../core/centered-pages";
import { LineContent, WordRow, wordFamily } from "./line-content";

export type MeasureLinesProps = {
  layout: PageLayout;
  baseFontSize: number;
  mushafLayout: MushafLayout;
  fontVariant?: string;
  onScale: (scale: number, isComplete?: boolean) => void;
};

/**
 * Fallback delay before the page is drawn even when a line never reports its
 * width. React Native fires onLayout after the native pass; a line that is
 * never laid out must not keep the reader on a spinner forever.
 */
const FALLBACK_MS = 300;

/** The line box widths the page needs to fit, in page units. */
export type FitLineBox = { lineNumber: number; width: number };

/**
 * The single font scale the page may use, from the measured width of each
 * line at the unscaled base size. Returns null while a line is still missing
 * unless `allowPartial` is set, which is the escape hatch for a line that
 * never reports.
 */
export function scaleFromLineWidths(
  lines: readonly FitLineBox[],
  widths: ReadonlyMap<number, number>,
  allowPartial = false,
): number | null {
  let min = 1;
  let found = 0;
  for (const line of lines) {
    const measured = widths.get(line.lineNumber);
    if (measured === undefined || measured <= 0) {
      if (allowPartial) continue;
      return null;
    }
    found += 1;
    min = Math.min(min, line.width / measured);
  }
  if (found === 0) return null;
  return Math.max(0.2, Math.min(1, min * 0.96));
}

/**
 * Measures each text line as ONE Text at the exact font and content the page
 * draws, then reports the page-wide scale that keeps the widest line inside
 * its box. Measuring the whole line (not per-word sums) is what matches the
 * shaper's real width; React Native has no canvas measureText.
 *
 * Widths collect in a ref and are reported from onLayout, so measuring the
 * page costs one layout pass instead of one full re-render per line. The host
 * paints the page only after this pass reports, which keeps the first frame
 * from overflowing its lines.
 */
export function MeasureLines({
  layout,
  baseFontSize,
  mushafLayout,
  fontVariant,
  onScale,
}: MeasureLinesProps) {
  const widths = useRef(new Map<number, number>());
  const reported = useRef(false);

  const pageCentered = isHorizontallyCenteredPage(layout.pageNumber);
  const lines = useMemo(
    () =>
      layout.lines.filter(
        (line) => line.lineType === "text" && line.words.length > 0,
      ),
    [layout],
  );
  const boxes = useMemo<FitLineBox[]>(
    () => lines.map((line) => ({ lineNumber: line.lineNumber, width: line.width })),
    [lines],
  );

  // A new line set (page, layout, face or page size) starts a fresh pass.
  // The box width is part of the signature so a resize that leaves the rounded
  // base font size unchanged still re-measures instead of reusing stale widths.
  const signature = useMemo(
    () =>
      lines
        .map((line) => `${line.lineNumber}:${Math.round(line.width)}`)
        .join(","),
    [lines],
  );
  useEffect(() => {
    widths.current = new Map();
    reported.current = false;
  }, [signature]);

  const report = useCallback(
    (allowPartial: boolean) => {
      if (reported.current) return;
      const scale = scaleFromLineWidths(boxes, widths.current, allowPartial);
      if (scale === null) return;
      // A partial pass (the fallback for a line that never reports) must not
      // block the full pass that follows: it under-counts lines that are still
      // laying out, and its scale would then be too large.
      const isComplete = !allowPartial;
      if (isComplete) reported.current = true;
      onScale(scale, isComplete);
    },
    [boxes, onScale],
  );

  useEffect(() => {
    const timer = setTimeout(() => report(true), FALLBACK_MS);
    return () => clearTimeout(timer);
  }, [report]);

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
        const onMeasured = (width: number) => {
          if (width <= 0) return;
          if (widths.current.get(line.lineNumber) === width) return;
          widths.current.set(line.lineNumber, width);
          report(false);
        };
        // Measure the same layout the page draws. A body line is a word row
        // with no inter-word spaces, so its width is the glyph sum that
        // justification must fit; a centred line is one Text with spaces.
        if (line.isCentered || pageCentered) {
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
                textAlign: "center",
              }}
              onLayout={(event) => onMeasured(event.nativeEvent.layout.width)}
            >
              <LineContent
                words={line.words}
                mushafLayout={mushafLayout}
                fontVariant={fontVariant}
              />
            </Text>
          );
        }
        return (
          <WordRow
            key={line.lineNumber}
            words={line.words}
            mushafLayout={mushafLayout}
            fontVariant={fontVariant}
            fontSize={baseFontSize}
            justify={false}
            onLayout={(event) => onMeasured(event.nativeEvent.layout.width)}
          />
        );
      })}
    </View>
  );
}
