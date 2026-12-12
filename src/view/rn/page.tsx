import React from "react";
import { View } from "react-native";
import type {
  MushafLayout,
  PageLayout,
  Word,
  WordClickedData,
} from "../../core";
import { isHorizontallyCenteredPage } from "../../core/centered-pages";
import type { NumberingSystem } from "../../core/verse-number";
import type { SurahNameFontId } from "../../registry";
import { Line } from "./line";

export type PageProps = {
  layout: PageLayout;
  mushafLayout: MushafLayout;
  fontSize: number;
  theme: "light" | "dark";
  ornamentStyle?: string;
  bismillahWords?: Word[];
  selectedWordId: number | null;
  fontVariant?: string;
  numberingSystem?: NumberingSystem;
  surahNameFont?: SurahNameFontId;
  onWordPress?: (data: WordClickedData) => void;
};

/**
 * Renders a single Mushaf page as a stack of absolutely-positioned
 * lines. The page has explicit width/height from the layout
 * calculator's metrics. Pages 1, 2, 602-604 centre every line
 * horizontally, matching the web view.
 */
export const Page: React.FC<PageProps> = ({
  layout,
  mushafLayout,
  fontSize,
  theme,
  ornamentStyle,
  bismillahWords,
  selectedWordId,
  fontVariant,
  numberingSystem,
  surahNameFont,
  onWordPress,
}) => {
  const pageCentered = isHorizontallyCenteredPage(layout.pageNumber);

  return (
    <View
      style={{
        width: layout.metrics.pageWidth,
        height: layout.metrics.pageHeight,
        position: "relative",
      }}
    >
      {layout.lines.map((line) => (
        <Line
          key={line.lineNumber}
          line={line}
          fontSize={fontSize}
          theme={theme}
          ornamentStyle={ornamentStyle}
          bismillahWords={bismillahWords}
          mushafLayout={mushafLayout}
          selectedWordId={selectedWordId}
          fontVariant={fontVariant}
          centered={line.isCentered || pageCentered}
          numberingSystem={numberingSystem}
          surahNameFont={surahNameFont}
          onWordPress={onWordPress}
        />
      ))}
    </View>
  );
};
