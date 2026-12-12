import { useMemo, useState, type ReactNode } from "react";
import {
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type GestureResponderEvent,
  type PanResponderGestureState,
} from "react-native";
import {
  OpenQuranViewRN,
  defaultFontVariant,
  listFontVariants,
  type MushafLayout,
  type OrnamentChoice,
} from "open-quran-view/view/rn";

type Language = "en" | "ar";

type Copy = {
  settings: string;
  language: string;
  edition: string;
  font: string;
  ornaments: string;
  theme: string;
  page: string;
  of: string;
  done: string;
  matchEdition: string;
  none: string;
  light: string;
  dark: string;
  printedFace: string;
  layoutDefault: string;
  openSettings: string;
  previousPage: string;
  nextPage: string;
  pageNumber: string;
  editions: Record<MushafLayout, string>;
};

const STRINGS: Record<Language, Copy> = {
  en: {
    settings: "Settings",
    language: "Language",
    edition: "Edition",
    font: "Font",
    ornaments: "Ornaments",
    theme: "Theme",
    page: "Page",
    of: "of",
    done: "Done",
    matchEdition: "Match the edition",
    none: "None",
    light: "Light",
    dark: "Dark",
    printedFace: "This layout draws its printed page face.",
    layoutDefault: "Layout default",
    openSettings: "Open settings",
    previousPage: "Previous page",
    nextPage: "Next page",
    pageNumber: "Page number",
    editions: {
      "hafs-tanzil-unicode": "Hafs (ahkam)",
      "hafs-madani-unicode": "Hafs (printed page)",
      "warsh-azraq-qud-unicode": "Warsh (ahkam)",
      "warsh-azraq-madani-unicode": "Warsh (printed page)",
      "qalun-madani-unicode": "Qalun (printed page)",
      "duri-madani-unicode": "al-Duri (printed page)",
      "susi-madani-unicode": "al-Susi (printed page)",
      "shubah-madani-unicode": "Shu'bah (printed page)",
      "bazzi-madani-unicode": "al-Bazzi (printed page)",
    },
  },
  ar: {
    settings: "الإعدادات",
    language: "اللغة",
    edition: "الرواية",
    font: "الخط",
    ornaments: "الزخارف",
    theme: "المظهر",
    page: "الصفحة",
    of: "من",
    done: "تم",
    matchEdition: "حسب الطبعة",
    none: "بدون",
    light: "فاتح",
    dark: "داكن",
    printedFace: "هذه الرواية ترسم صفحتها المطبوعة.",
    layoutDefault: "خط الرواية",
    openSettings: "فتح الإعدادات",
    previousPage: "الصفحة السابقة",
    nextPage: "الصفحة التالية",
    pageNumber: "رقم الصفحة",
    editions: {
      "hafs-tanzil-unicode": "حفص (الأحكام)",
      "hafs-madani-unicode": "حفص (الصفحة المطبوعة)",
      "warsh-azraq-qud-unicode": "ورش (الأحكام)",
      "warsh-azraq-madani-unicode": "ورش (الصفحة المطبوعة)",
      "qalun-madani-unicode": "قالون (صفحة مطبوعة)",
      "duri-madani-unicode": "الدوري (صفحة مطبوعة)",
      "susi-madani-unicode": "السوسي (صفحة مطبوعة)",
      "shubah-madani-unicode": "شعبة (صفحة مطبوعة)",
      "bazzi-madani-unicode": "البزي (صفحة مطبوعة)",
    },
  },
};

const EDITION_IDS: MushafLayout[] = [
  "hafs-tanzil-unicode",
  "hafs-madani-unicode",
  "warsh-azraq-qud-unicode",
  "warsh-azraq-madani-unicode",
];

const LANGUAGE_OPTIONS: { id: Language; label: string }[] = [
  { id: "en", label: "English" },
  { id: "ar", label: "العربية" },
];

const LAST_PAGE = 604;
const INK = "#1c1917";
const MUTED = "#78716c";
const HAIRLINE = "#e7e5e4";
const SURFACE = "#fafaf9";
const BAR = "#f5f5f4";

const clampPage = (value: number) => Math.max(1, Math.min(LAST_PAGE, value));

// Claim horizontal drags in the capture phase: the word Texts own taps, and
// without capture a swipe that starts on a word never reaches the pager.
const shouldClaimSwipe = (
  _event: GestureResponderEvent,
  gesture: PanResponderGestureState,
) =>
  Math.abs(gesture.dx) > 18 &&
  Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.5;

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
        height: 34,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 8,
        borderWidth: 1,
        borderColor: "#d6d3d1",
        backgroundColor: SURFACE,
        opacity: disabled ? 0.35 : pressed ? 0.7 : 1,
      })}
    >
      <Text style={{ fontSize: 20, lineHeight: 22, color: "#292524" }}>
        {glyph}
      </Text>
    </Pressable>
  );
}

type RowProps = {
  label: string;
  detail?: string;
  selected: boolean;
  onPress: () => void;
};

function Row({ label, detail, selected, onPress }: RowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 40,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 7,
        borderBottomWidth: 1,
        borderBottomColor: HAIRLINE,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text
          style={{
            fontSize: 14,
            color: "#292524",
            fontWeight: selected ? "600" : "400",
          }}
        >
          {label}
        </Text>
        {detail ? (
          <Text style={{ fontSize: 11, color: MUTED, marginTop: 2 }}>
            {detail}
          </Text>
        ) : null}
      </View>
      <View
        style={{
          width: 16,
          height: 16,
          borderRadius: 8,
          borderWidth: selected ? 5 : 1,
          borderColor: selected ? INK : "#d6d3d1",
        }}
      />
    </Pressable>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <View style={{ marginTop: 14 }}>
      <Text
        style={{
          fontSize: 11,
          letterSpacing: 1.1,
          textTransform: "uppercase",
          color: MUTED,
          marginBottom: 2,
        }}
      >
        {title}
      </Text>
      {children}
    </View>
  );
}

function LanguageButton({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => ({
        height: 28,
        justifyContent: "center",
        paddingHorizontal: 10,
        borderRadius: 7,
        borderWidth: 1,
        borderColor: active ? INK : "#d6d3d1",
        backgroundColor: active ? INK : "transparent",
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
        {label}
      </Text>
    </Pressable>
  );
}

function ChoiceChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => ({
        height: 34,
        justifyContent: "center",
        paddingHorizontal: 14,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: active ? INK : "#d6d3d1",
        backgroundColor: active ? INK : "transparent",
        opacity: pressed ? 0.75 : 1,
      })}
    >
      <Text
        style={{
          fontSize: 13,
          fontWeight: active ? "600" : "500",
          color: active ? "#fafaf9" : "#44403c",
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export default function Home() {
  const [page, setPage] = useState(1);
  const [layout, setLayout] = useState<MushafLayout>("hafs-tanzil-unicode");
  const [fontVariant, setFontVariant] = useState<string | undefined>(undefined);
  const [ornament, setOrnament] = useState<OrnamentChoice>("auto");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [language, setLanguage] = useState<Language>("en");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pageDraft, setPageDraft] = useState("1");

  const s = STRINGS[language];
  const fontOptions = listFontVariants(layout);
  const selectedVariant = fontVariant ?? defaultFontVariant(layout);
  const editionLabel = s.editions[layout];

  // The web reader maps ArrowLeft to the next page (RTL reading direction), so
  // a left swipe advances and a right swipe goes back.
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: shouldClaimSwipe,
        onMoveShouldSetPanResponderCapture: shouldClaimSwipe,
        onPanResponderRelease: (_event, gesture) => {
          if (gesture.dx <= -60) {
            setPage((current) => clampPage(current + 1));
          } else if (gesture.dx >= 60) {
            setPage((current) => clampPage(current - 1));
          }
        },
      }),
    [],
  );

  const step = (delta: number) =>
    setPage((current) => clampPage(current + delta));

  const selectLayout = (id: MushafLayout) => {
    setLayout(id);
    setFontVariant(undefined);
  };

  const openSettings = () => {
    setPageDraft(String(page));
    setSettingsOpen(true);
  };

  const commitPage = () => {
    const parsed = Number.parseInt(pageDraft, 10);
    const next = Number.isFinite(parsed) ? clampPage(parsed) : page;
    setPage(next);
    setPageDraft(String(next));
  };

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: theme === "dark" ? "#1a1a2e" : SURFACE,
      }}
    >
      <View style={{ flex: 1 }} {...panResponder.panHandlers}>
        <OpenQuranViewRN
          page={page}
          theme={theme}
          mushafLayout={layout}
          fontVariant={selectedVariant}
          ornamentStyle={ornament}
        />
      </View>

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 12,
          paddingTop: 10,
          paddingBottom: 24,
          borderTopWidth: 1,
          borderTopColor: HAIRLINE,
          backgroundColor: BAR,
        }}
      >
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text style={{ fontSize: 11, color: MUTED, letterSpacing: 0.3 }}>
            {s.page} {page} {s.of} {LAST_PAGE}
          </Text>
          <Text
            numberOfLines={1}
            style={{ fontSize: 13, color: "#292524", fontWeight: "500" }}
          >
            {editionLabel}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={s.openSettings}
          hitSlop={10}
          onPress={openSettings}
          style={({ pressed }) => ({
            height: 34,
            justifyContent: "center",
            paddingHorizontal: 14,
            borderRadius: 8,
            backgroundColor: INK,
            opacity: pressed ? 0.8 : 1,
          })}
        >
          <Text style={{ fontSize: 13, fontWeight: "600", color: "#fafaf9" }}>
            {s.settings}
          </Text>
        </Pressable>
        <View style={{ flexDirection: "row", gap: 6, marginLeft: 8 }}>
          <PageButton
            label={s.previousPage}
            glyph="‹"
            disabled={page <= 1}
            onPress={() => step(-1)}
          />
          <PageButton
            label={s.nextPage}
            glyph="›"
            disabled={page >= LAST_PAGE}
            onPress={() => step(1)}
          />
        </View>
      </View>

      <Modal
        visible={settingsOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setSettingsOpen(false)}
      >
        <View style={{ flex: 1, justifyContent: "flex-end" }}>
          <Pressable
            accessibilityLabel={s.done}
            onPress={() => setSettingsOpen(false)}
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 0,
              bottom: 0,
              backgroundColor: "rgba(28, 25, 23, 0.4)",
            }}
          />
          <View
            style={{
              maxHeight: "88%",
              backgroundColor: SURFACE,
              borderTopLeftRadius: 18,
              borderTopRightRadius: 18,
              paddingHorizontal: 16,
              paddingTop: 14,
              paddingBottom: 20,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Text style={{ fontSize: 18, fontWeight: "600", color: INK }}>
                {s.settings}
              </Text>
              <View style={{ flexDirection: "row", gap: 6 }}>
                {LANGUAGE_OPTIONS.map((option) => (
                  <LanguageButton
                    key={option.id}
                    label={option.label}
                    active={language === option.id}
                    onPress={() => setLanguage(option.id)}
                  />
                ))}
              </View>
            </View>

            <ScrollView contentContainerStyle={{ paddingBottom: 6 }}>
              <Section title={s.edition}>
                {EDITION_IDS.map((id) => (
                  <Row
                    key={id}
                    label={s.editions[id]}
                    selected={layout === id}
                    onPress={() => selectLayout(id)}
                  />
                ))}
              </Section>

              <Section title={s.font}>
                {fontOptions.length > 0 ? (
                  fontOptions.map((option) => (
                    <Row
                      key={option.id}
                      label={option.label}
                      detail={
                        option.id === defaultFontVariant(layout)
                          ? s.layoutDefault
                          : undefined
                      }
                      selected={selectedVariant === option.id}
                      onPress={() => setFontVariant(option.id)}
                    />
                  ))
                ) : (
                  <Text
                    style={{ fontSize: 13, color: MUTED, paddingVertical: 10 }}
                  >
                    {s.printedFace}
                  </Text>
                )}
              </Section>

              <Section title={s.ornaments}>
                <Row
                  label={s.matchEdition}
                  selected={ornament === "auto"}
                  onPress={() => setOrnament("auto")}
                />
                <Row
                  label={s.none}
                  selected={ornament === "none"}
                  onPress={() => setOrnament("none")}
                />
              </Section>

              <Section title={s.theme}>
                <View style={{ flexDirection: "row", gap: 8, marginTop: 6 }}>
                  <ChoiceChip
                    label={s.light}
                    active={theme === "light"}
                    onPress={() => setTheme("light")}
                  />
                  <ChoiceChip
                    label={s.dark}
                    active={theme === "dark"}
                    onPress={() => setTheme("dark")}
                  />
                </View>
              </Section>

            </ScrollView>

            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                marginTop: 8,
                paddingTop: 10,
                borderTopWidth: 1,
                borderTopColor: HAIRLINE,
              }}
            >
              <PageButton
                label={s.previousPage}
                glyph="‹"
                disabled={page <= 1}
                onPress={() => step(-1)}
              />
              <TextInput
                value={pageDraft}
                onChangeText={setPageDraft}
                onSubmitEditing={commitPage}
                onBlur={commitPage}
                keyboardType="number-pad"
                returnKeyType="go"
                maxLength={3}
                accessibilityLabel={s.pageNumber}
                style={{
                  width: 68,
                  height: 38,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: "#d6d3d1",
                  backgroundColor: "#fff",
                  textAlign: "center",
                  fontSize: 14,
                  color: INK,
                }}
              />
              <Text style={{ fontSize: 12, color: MUTED }}>
                {s.of} {LAST_PAGE}
              </Text>
              <PageButton
                label={s.nextPage}
                glyph="›"
                disabled={page >= LAST_PAGE}
                onPress={() => step(1)}
              />
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={() => setSettingsOpen(false)}
              style={({ pressed }) => ({
                marginTop: 6,
                height: 44,
                borderRadius: 10,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: INK,
                opacity: pressed ? 0.85 : 1,
              })}
            >
              <Text
                style={{ fontSize: 14, fontWeight: "600", color: "#fafaf9" }}
              >
                {s.done}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}
