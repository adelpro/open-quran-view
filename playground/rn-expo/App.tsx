import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import type { MushafLayout } from "open-quran-view/core";
import { OpenQuranViewRN } from "open-quran-view/view/rn";

/**
 * Playground entry for the React Native view.
 *
 * Every edition draws the same printed grid; the id names the text edition.
 * hafs-tanzil-unicode pairs Tanzil Uthmani with cpfair's ahkam, the madani ids
 * show the printed King Fahd page, and the Warsh ids mirror them in the Warsh
 * verse space. See docs/guides/mushaf-comparison.md for the font strategy.
 */
const EDITIONS: ReadonlyArray<{ id: MushafLayout; label: string }> = [
  { id: "hafs-tanzil-unicode", label: "Hafs Tanzil" },
  { id: "hafs-madani-unicode", label: "Hafs Madani" },
  { id: "warsh-azraq-qud-unicode", label: "Warsh QUD" },
  { id: "warsh-azraq-madani-unicode", label: "Warsh Madani" },
];

const LAST_PAGE = 604;

type PageButtonProps = {
  label: string;
  glyph: string;
  disabled: boolean;
  onPress: () => void;
};

function PageButton({ label, glyph, disabled, onPress }: PageButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 36,
        height: 32,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 8,
        borderWidth: 1,
        borderColor: "#d6d3d1",
        backgroundColor: "#fafaf9",
        opacity: disabled ? 0.35 : pressed ? 0.7 : 1,
      })}
    >
      <Text style={{ fontSize: 20, lineHeight: 22, color: "#292524" }}>
        {glyph}
      </Text>
    </Pressable>
  );
}

export default function Home() {
  const [layout, setLayout] = useState<MushafLayout>("hafs-tanzil-unicode");
  const [page, setPage] = useState(1);

  const step = (delta: number) =>
    setPage((current) =>
      Math.min(LAST_PAGE, Math.max(1, current + delta)),
    );

  return (
    <View style={{ flex: 1, backgroundColor: "#fafaf9" }}>
      <OpenQuranViewRN page={page} theme="light" mushafLayout={layout} />

      <View
        style={{
          paddingHorizontal: 12,
          paddingTop: 10,
          paddingBottom: 16,
          borderTopWidth: 1,
          borderTopColor: "#e7e5e4",
          backgroundColor: "#f5f5f4",
        }}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 6, paddingRight: 12 }}
        >
          {EDITIONS.map((edition) => {
            const active = edition.id === layout;
            return (
              <Pressable
                key={edition.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setLayout(edition.id)}
                style={({ pressed }) => ({
                  height: 32,
                  justifyContent: "center",
                  paddingHorizontal: 8,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: active ? "#1c1917" : "#d6d3d1",
                  backgroundColor: active ? "#1c1917" : "transparent",
                  opacity: pressed ? 0.75 : 1,
                })}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: active ? "600" : "500",
                    color: active ? "#fafaf9" : "#44403c",
                  }}
                >
                  {edition.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            marginTop: 10,
          }}
        >
          <Text style={{ fontSize: 12, color: "#78716c" }}>
            Page {page} of {LAST_PAGE}
          </Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <PageButton
              label="Previous page"
              glyph="‹"
              disabled={page <= 1}
              onPress={() => step(-1)}
            />
            <PageButton
              label="Next page"
              glyph="›"
              disabled={page >= LAST_PAGE}
              onPress={() => step(1)}
            />
          </View>
        </View>
      </View>
    </View>
  );
}
