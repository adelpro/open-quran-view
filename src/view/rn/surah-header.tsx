import React from "react";
import { Image, Platform, Text, View } from "react-native";
import { SURAH_HEADER_ASSETS } from "./ornaments/surah-header-assets";
import { getSurahNameInkOffset } from "./surah-header-metrics";

export type SurahHeaderTheme = "light" | "dark";

export type SurahHeaderProps = {
  styleId?: string;
  surahNumber?: number;
  height: number;
  /** Face family for the name; defaults to the legacy v4 family. */
  fontFamily?: string;
  /** Ligature code to draw; defaults to the plain v4-padded code. */
  code?: string;
  /** Page theme; the name ink and fallback text follow the page surface. */
  theme?: SurahHeaderTheme;
};

const androidTextFix =
  Platform.OS === "android" ? { includeFontPadding: false } : null;

/**
 * The printed surah-header ornament: the vendored SVG (rasterised to a data
 * URI) fills the header box, and the surah-name code is drawn into its
 * transparent slot in SurahNameFont. Falls back to the bare name when the
 * ornament style ships no asset.
 */
export function SurahHeader({
  styleId,
  surahNumber,
  height,
  fontFamily = "SurahNameFont",
  code: codeProp,
  theme = "light",
}: SurahHeaderProps) {
  const asset = styleId ? SURAH_HEADER_ASSETS[styleId] : undefined;
  const code =
    codeProp ??
    (surahNumber ? `surah${String(surahNumber).padStart(3, "0")}` : "");
  const color = theme === "dark" ? "#f5f5f5" : "#25313d";

  if (!asset) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <Text
          allowFontScaling={false}
          numberOfLines={1}
          style={{
            width: "100%",
            textAlign: "center",
            fontFamily,
            fontSize: height * 0.4,
            lineHeight: height * 0.4,
            color,
            ...androidTextFix,
          }}
        >
          {code}
        </Text>
      </View>
    );
  }

  const [viewWidth, viewHeight] = asset.viewBox;
  const [slotX, slotY, slotWidth, slotHeightRaw] = asset.slot;
  const inset = 0.05;
  const slotHeight = ((slotHeightRaw * (1 - inset * 2)) / viewHeight) * height;
  const fontSize = slotHeight * 0.62;
  const ink = getSurahNameInkOffset(fontFamily, surahNumber);

  return (
    <View style={{ width: "100%", height, position: "relative" }}>
      <Image
        source={{ uri: asset.uri }}
        resizeMode="stretch"
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: "100%",
          height: "100%",
        }}
      />
      <View
        style={{
          position: "absolute",
          left: `${((slotX + slotWidth * inset) / viewWidth) * 100}%`,
          top: `${((slotY + slotHeightRaw * inset) / viewHeight) * 100}%`,
          width: `${((slotWidth * (1 - inset * 2)) / viewWidth) * 100}%`,
          height: `${((slotHeightRaw * (1 - inset * 2)) / viewHeight) * 100}%`,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text
          allowFontScaling={false}
          numberOfLines={1}
          style={{
            width: "100%",
            textAlign: "center",
            fontFamily,
            fontSize,
            lineHeight: fontSize,
            color,
            ...androidTextFix,
            ...(ink
              ? {
                  transform: [
                    { translateX: ink[0] * fontSize },
                    { translateY: ink[1] * fontSize },
                  ],
                }
              : null),
          }}
        >
          {code}
        </Text>
      </View>
    </View>
  );
}
