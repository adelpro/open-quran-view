import React from "react";
import { Image, Text, View } from "react-native";
import { SURAH_HEADER_ASSETS } from "./ornaments/surah-header-assets";

export type SurahHeaderProps = {
  styleId?: string;
  surahNumber?: number;
  height: number;
  /** Face family for the name; defaults to the legacy v4 family. */
  fontFamily?: string;
  /** Ligature code to draw; defaults to the plain v4-padded code. */
  code?: string;
};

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
}: SurahHeaderProps) {
  const asset = styleId ? SURAH_HEADER_ASSETS[styleId] : undefined;
  const code =
    codeProp ??
    (surahNumber ? `surah${String(surahNumber).padStart(3, "0")}` : "");

  if (!asset) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <Text
          allowFontScaling={false}
          style={{ fontFamily, fontSize: height * 0.4 }}
        >
          {code}
        </Text>
      </View>
    );
  }

  const [viewWidth, viewHeight] = asset.viewBox;
  const [slotX, slotY, slotWidth, slotHeightRaw] = asset.slot;
  const inset = 0.05;
  const slotHeight = (slotHeightRaw * (1 - inset * 2)) / viewHeight * height;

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
          backgroundColor: "#faf9f6",
          borderRadius: 2,
        }}
      >
        <Text
          allowFontScaling={false}
          numberOfLines={1}
          style={{
            fontFamily,
            fontSize: slotHeight * 0.62,
            color: "#25313d",
          }}
        >
          {code}
        </Text>
      </View>
    </View>
  );
}
