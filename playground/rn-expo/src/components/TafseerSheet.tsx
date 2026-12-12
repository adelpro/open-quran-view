import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
} from "react-native";
import { BottomSheet, RNHostView } from "@expo/ui";
import { X } from "phosphor-react-native";
import {
  formatVerseNumber,
  type NumberingSystem,
} from "open-quran-view/view/rn";
import type { SelectedTafseer } from "../lib/tafseer";

export type TafseerSheetCopy = {
  tafsir: string;
  tafsirWord: string;
  tafsirAyah: string;
  tafsirWordByWord: string;
  tafsirLoading: string;
  tafsirError: string;
  retry: string;
  close: string;
  ayahLabel: string;
  wordLabel: string;
};

type Props = {
  open: boolean;
  selection: SelectedTafseer | null;
  loading: boolean;
  error: string | null;
  theme: "light" | "dark";
  surahName: string | null;
  wordFontFamily?: string;
  numberingSystem: NumberingSystem;
  perWord: boolean;
  copy: TafseerSheetCopy;
  onTogglePerWord: (value: boolean) => void;
  onRetry: () => void;
  onClose: () => void;
};

export function TafseerSheet({
  open,
  selection,
  loading,
  error,
  theme,
  surahName,
  wordFontFamily,
  numberingSystem,
  perWord,
  copy,
  onTogglePerWord,
  onRetry,
  onClose,
}: Props) {
  const dark = theme === "dark";
  const ink = dark ? "#f5f5f5" : "#1c1917";
  const muted = dark ? "#a1a1aa" : "#78716c";
  const surface = dark ? "#1a1a2e" : "#fafaf9";
  const border = dark ? "#2a2a45" : "#e7e5e4";
  const num = (value: number) => formatVerseNumber(value, numberingSystem);

  const title = selection
    ? selection.kind === "word"
      ? copy.tafsirWord
      : copy.tafsirAyah
    : copy.tafsir;
  const position =
    selection?.kind === "word" && selection.position
      ? ` · ${copy.wordLabel} ${num(selection.position)}`
      : "";

  return (
    <BottomSheet
      isPresented={open}
      onDismiss={onClose}
      snapPoints={["half", "full"]}
      contentPadding={0}
    >
      <RNHostView style={{ backgroundColor: surface }}>
        <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 10 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingBottom: 8,
              borderBottomWidth: 1,
              borderBottomColor: border,
            }}
          >
            <Text style={{ fontSize: 16, fontWeight: "700", color: ink }}>
              {title}
            </Text>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={copy.close}
            >
              <X size={20} color={muted} />
            </Pressable>
          </View>

          {selection ? (
            <Text style={{ fontSize: 12, color: muted, marginTop: 8 }}>
              {surahName ? `${surahName} · ` : ""}
              {copy.ayahLabel} {num(selection.verse)}
              {position}
            </Text>
          ) : null}

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingVertical: 10,
            }}
          >
            <Text style={{ fontSize: 13, color: ink, flex: 1 }}>
              {copy.tafsirWordByWord}
            </Text>
            <Switch value={perWord} onValueChange={onTogglePerWord} />
          </View>

          {loading ? (
            <View
              style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
            >
              <ActivityIndicator size="large" color={muted} />
              <Text style={{ fontSize: 13, color: muted, marginTop: 10 }}>
                {copy.tafsirLoading}
              </Text>
            </View>
          ) : error ? (
            <View
              style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
            >
              <Text
                style={{
                  fontSize: 14,
                  color: ink,
                  textAlign: "center",
                  marginBottom: 10,
                }}
              >
                {error}
              </Text>
              <Pressable
                onPress={onRetry}
                accessibilityRole="button"
                style={{
                  paddingHorizontal: 14,
                  height: 36,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: border,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={{ fontSize: 13, color: ink }}>{copy.retry}</Text>
              </Pressable>
            </View>
          ) : selection ? (
            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={{ paddingBottom: 40 }}
              // The sheet owns vertical drags; without this the list never
              // scrolls its own content first.
              nestedScrollEnabled
              showsVerticalScrollIndicator
            >
              {selection.kind === "word" && selection.text ? (
                <Text
                  allowFontScaling={false}
                  style={{
                    fontFamily: wordFontFamily,
                    fontSize: 30,
                    lineHeight: 48,
                    color: ink,
                    textAlign: "right",
                    writingDirection: "rtl",
                    marginBottom: 12,
                  }}
                >
                  {selection.text}
                </Text>
              ) : null}
              <Text
                style={{
                  fontSize: 17,
                  lineHeight: 32,
                  color: ink,
                  textAlign: "right",
                  writingDirection: "rtl",
                }}
              >
                {selection.tafseer}
              </Text>
            </ScrollView>
          ) : null}
        </View>
      </RNHostView>
    </BottomSheet>
  );
}
