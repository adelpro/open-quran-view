import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  FlatList,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { BottomSheet, RNHostView } from "@expo/ui";
import { SegmentedControl } from "@expo/ui/community/segmented-control";
import { CaretLeft, CaretRight } from "phosphor-react-native";
import {
  formatVerseNumber,
  getPageRangeForSurah,
  listSurahs,
  type MushafLayout,
  type NumberingSystem,
} from "open-quran-view/view/rn";
import { parsePageInput } from "../lib/page-input";
import {
  filterSurahs,
  type SurahListItem,
} from "../lib/surah-search";

export type NavigateCopy = {
  page: string;
  surah: string;
  searchSurah: string;
  go: string;
  range: string;
  pageEmpty: string;
  pageInvalid: string;
  pageOutOfRange: string;
  noSurahs: string;
  close: string;
};

type Props = {
  open: boolean;
  page: number;
  pageCount: number;
  currentSurah: number | null;
  layout: MushafLayout;
  numberingSystem: NumberingSystem;
  theme: "light" | "dark";
  language: "en" | "ar";
  copy: NavigateCopy;
  onGoToPage: (page: number) => void;
  onGoToSurah: (surahId: number) => void;
  onClose: () => void;
};

type Mode = "page" | "surah";

export function NavigateSheet({
  open,
  page,
  pageCount,
  currentSurah,
  layout,
  numberingSystem,
  theme,
  language,
  copy,
  onGoToPage,
  onGoToSurah,
  onClose,
}: Props) {
  const dark = theme === "dark";
  const ink = dark ? "#f5f5f5" : "#1c1917";
  const muted = dark ? "#a1a1aa" : "#78716c";
  const surface = dark ? "#1a1a2e" : "#fafaf9";
  const border = dark ? "#2a2a45" : "#e7e5e4";
  const field = dark ? "#25253f" : "#f5f5f4";
  const num = (value: number) => formatVerseNumber(value, numberingSystem);

  const [mode, setMode] = useState<Mode>("page");
  const [draft, setDraft] = useState(String(page));
  const [query, setQuery] = useState("");
  const [surahs, setSurahs] = useState<SurahListItem[]>([]);
  const [surahError, setSurahError] = useState(false);

  // Seed the field with the page the reader is on every time the sheet opens.
  useEffect(() => {
    if (open) {
      setDraft(String(page));
      setMode("page");
    }
  }, [open, page]);

  // The list's start pages come from the layout's own pack index, so Warsh and
  // Hafs stay correct without a second dataset.
  useEffect(() => {
    if (!open) return;
    let alive = true;
    Promise.all(
      listSurahs().map(async (surah) => {
        const range = await getPageRangeForSurah(surah.id, layout);
        return range
          ? {
              id: surah.id,
              nameArabic: surah.nameArabic,
              nameSimple: surah.nameSimple,
              versesCount: surah.versesCount,
              startPage: range[0],
            }
          : null;
      }),
    )
      .then((rows) => {
        if (!alive) return;
        setSurahs(rows.filter((row): row is SurahListItem => row !== null));
        setSurahError(false);
      })
      .catch(() => {
        if (alive) setSurahError(true);
      });
    return () => {
      alive = false;
    };
  }, [open, layout]);

  const parsed = parsePageInput(draft, pageCount);
  const hint =
    parsed.error === "empty"
      ? copy.pageEmpty
      : parsed.error === "invalid"
        ? copy.pageInvalid
        : parsed.error === "outOfRange"
          ? `${copy.pageOutOfRange} · ${num(1)}–${num(pageCount)}`
          : `${copy.range} ${num(1)}–${num(pageCount)}`;

  const current = parsed.page ?? page;
  const filtered = useMemo(
    () => filterSurahs(surahs, query),
    [surahs, query],
  );

  const stepBy = (delta: number) => {
    const next = Math.max(1, Math.min(pageCount, current + delta));
    setDraft(String(next));
    onGoToPage(next);
  };

  const commit = () => {
    if (parsed.page === null) return;
    onGoToPage(parsed.page);
    onClose();
  };

  const pickSurah = (surahId: number) => {
    onGoToSurah(surahId);
    onClose();
  };

  const navButton = (
    label: string,
    icon: ReactNode,
    disabled: boolean,
    onPress: () => void,
  ) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 40,
        height: 40,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 8,
        borderWidth: 1,
        borderColor: border,
        backgroundColor: field,
        opacity: disabled ? 0.35 : pressed ? 0.7 : 1,
      })}
    >
      {icon}
    </Pressable>
  );

  return (
    <BottomSheet
      isPresented={open}
      onDismiss={onClose}
      snapPoints={["full"]}
      contentPadding={0}
      containerColor={surface}
    >
      <RNHostView style={{ backgroundColor: surface }}>
        <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 8 }}>
          <SegmentedControl
            values={[copy.page, copy.surah]}
            selectedIndex={mode === "page" ? 0 : 1}
            onValueChange={(value) =>
              setMode(value === copy.surah ? "surah" : "page")
            }
            appearance={dark ? "dark" : "light"}
            tintColor={dark ? "#3f3f5f" : "#e7e5e4"}
            accessibilityLabel={copy.page}
          />

          {mode === "page" ? (
            <View style={{ paddingTop: 18 }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                {navButton(
                  copy.page,
                  <CaretLeft size={18} color={ink} weight="bold" />,
                  current <= 1,
                  () => stepBy(-1),
                )}
                <TextInput
                  value={draft}
                  onChangeText={setDraft}
                  onSubmitEditing={commit}
                  keyboardType="number-pad"
                  returnKeyType="go"
                  maxLength={4}
                  selectTextOnFocus
                  accessibilityLabel={copy.page}
                  placeholder={String(page)}
                  placeholderTextColor={muted}
                  style={{
                    flex: 1,
                    height: 40,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: parsed.error ? "#b91c1c" : border,
                    backgroundColor: field,
                    textAlign: "center",
                    fontSize: 16,
                    color: ink,
                  }}
                />
                {navButton(
                  copy.page,
                  <CaretRight size={18} color={ink} weight="bold" />,
                  current >= pageCount,
                  () => stepBy(1),
                )}
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: parsed.page === null }}
                  disabled={parsed.page === null}
                  onPress={commit}
                  style={({ pressed }) => ({
                    height: 40,
                    paddingHorizontal: 16,
                    borderRadius: 8,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: parsed.page === null ? field : ink,
                    opacity: pressed ? 0.75 : 1,
                  })}
                >
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: "600",
                      color:
                        parsed.page === null
                          ? muted
                          : dark
                            ? "#1a1a2e"
                            : "#fafaf9",
                    }}
                  >
                    {copy.go}
                  </Text>
                </Pressable>
              </View>

              <Text
                style={{
                  marginTop: 10,
                  fontSize: 12,
                  color: parsed.error ? "#b91c1c" : muted,
                }}
              >
                {hint}
              </Text>
            </View>
          ) : (
            <View style={{ flex: 1, paddingTop: 12 }}>
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={copy.searchSurah}
                placeholderTextColor={muted}
                autoCorrect={false}
                autoCapitalize="none"
                style={{
                  height: 40,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: border,
                  backgroundColor: field,
                  paddingHorizontal: 12,
                  fontSize: 14,
                  color: ink,
                }}
              />
              {surahError ? (
                <Text style={{ marginTop: 12, fontSize: 13, color: muted }}>
                  {copy.noSurahs}
                </Text>
              ) : (
                <FlatList
                  style={{ flex: 1, marginTop: 8 }}
                  data={filtered}
                  keyExtractor={(item) => String(item.id)}
                  keyboardShouldPersistTaps="handled"
                  nestedScrollEnabled
                  initialNumToRender={16}
                  renderItem={({ item }) => {
                    const active = item.id === currentSurah;
                    return (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        onPress={() => pickSurah(item.id)}
                        style={({ pressed }) => ({
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 12,
                          paddingVertical: 10,
                          paddingHorizontal: 8,
                          borderRadius: 8,
                          backgroundColor: active
                            ? field
                            : pressed
                              ? field
                              : "transparent",
                          borderBottomWidth: 1,
                          borderBottomColor: border,
                        })}
                      >
                        <Text
                          style={{
                            width: 34,
                            fontSize: 12,
                            color: muted,
                            textAlign: "center",
                          }}
                        >
                          {num(item.id)}
                        </Text>
                        <View style={{ flex: 1 }}>
                          <Text
                            numberOfLines={1}
                            style={{ fontSize: 16, color: ink }}
                          >
                            {item.nameArabic}
                          </Text>
                          {language === "en" ? (
                            <Text
                              numberOfLines={1}
                              style={{ fontSize: 11, color: muted }}
                            >
                              {item.nameSimple}
                            </Text>
                          ) : null}
                        </View>
                        <Text style={{ fontSize: 11, color: muted }}>
                          {copy.page} {num(item.startPage)}
                        </Text>
                      </Pressable>
                    );
                  }}
                />
              )}
            </View>
          )}
        </View>
      </RNHostView>
    </BottomSheet>
  );
}
