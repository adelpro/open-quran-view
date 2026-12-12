import { Pressable, Text, View } from "react-native";
import {
  listSurahNameFonts,
  resolveSurahName,
  type SurahNameFontId,
} from "open-quran-view/view/rn";

type Theme = "light" | "dark";

/** The current page's opening surah, drawn in the selected face. */
export function HeaderPreview({
  value,
  surahNumber,
  theme,
}: {
  value: SurahNameFontId;
  surahNumber: number;
  theme: Theme;
}) {
  const name = resolveSurahName(value, surahNumber);
  const dark = theme === "dark";
  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: dark ? "#25253f" : "#f5f5f4",
        borderRadius: 12,
      }}
    >
      <Text
        allowFontScaling={false}
        numberOfLines={1}
        style={{
          fontFamily: name.family,
          fontSize: 34,
          color: dark ? "#f5f5f5" : "#25313d",
        }}
      >
        {name.code}
      </Text>
    </View>
  );
}

/**
 * One tappable row per face, each drawing surah 2 so the calligraphy is
 * visible even when the reader is on Al-Fatiha (QUL has no glyph for it).
 */
export function FacePicker({
  value,
  onChange,
  theme,
}: {
  value: SurahNameFontId;
  onChange: (id: SurahNameFontId) => void;
  theme: Theme;
}) {
  const dark = theme === "dark";
  const ink = dark ? "#f5f5f5" : "#1c1917";
  const muted = dark ? "#a1a1aa" : "#78716c";
  const activeBg = dark ? "#25253f" : "#eceae6";

  return (
    <View style={{ flex: 1, justifyContent: "space-evenly" }}>
      {listSurahNameFonts().map((font) => {
        const preview = resolveSurahName(font.id, 2);
        const active = font.id === value;
        return (
          <Pressable
            key={font.id}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(font.id)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: 8,
              backgroundColor: active ? activeBg : "transparent",
            }}
          >
            <Text
              allowFontScaling={false}
              numberOfLines={1}
              style={{ flex: 1, fontFamily: preview.family, fontSize: 24, color: ink }}
            >
              {preview.code}
            </Text>
            <Text style={{ fontSize: 11, color: muted }}>{font.label}</Text>
            <Text style={{ width: 16, fontSize: 14, color: ink }}>
              {active ? "✓" : ""}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
