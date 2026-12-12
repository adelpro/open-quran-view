import { useMemo, useState, type ReactNode } from "react";
import {
  Image,
  Linking,
  PanResponder,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  View,
  useColorScheme,
  type GestureResponderEvent,
  type PanResponderGestureState,
} from "react-native";
import {
  ArrowSquareOut,
  BookOpen,
  CaretLeft,
  CaretRight,
  Gear,
  Globe,
  Info,
  Monitor,
  Moon,
  Sun,
} from "phosphor-react-native";
import {
  OpenQuranViewRN,
  defaultFontVariant,
  listFontVariants,
  type MushafLayout,
  type OrnamentChoice,
} from "open-quran-view/view/rn";

type Language = "en" | "ar";
type ThemeChoice = "light" | "dark" | "system";
type Tab = "mushaf" | "settings" | "about";

type Copy = {
  mushaf: string;
  settings: string;
  about: string;
  language: string;
  edition: string;
  font: string;
  ornaments: string;
  theme: string;
  page: string;
  of: string;
  matchEdition: string;
  none: string;
  light: string;
  dark: string;
  system: string;
  printedFace: string;
  layoutDefault: string;
  previousPage: string;
  nextPage: string;
  pageNumber: string;
  aboutIntro: string;
  editionsCount: string;
  pagesCount: string;
  riwayat: string;
  engine: string;
  repository: string;
  sources: string;
  license: string;
  licenseText: string;
  editions: Record<MushafLayout, string>;
};

const STRINGS: Record<Language, Copy> = {
  en: {
    mushaf: "Mushaf",
    settings: "Settings",
    about: "About",
    language: "Language",
    edition: "Edition",
    font: "Font",
    ornaments: "Ornaments",
    theme: "Theme",
    page: "Page",
    of: "of",
    matchEdition: "Match the edition",
    none: "None",
    light: "Light",
    dark: "Dark",
    system: "System",
    printedFace: "This layout draws its printed page face.",
    layoutDefault: "Layout default",
    previousPage: "Previous page",
    nextPage: "Next page",
    pageNumber: "Page number",
    aboutIntro:
      "A React Native playground for open-quran-view: four bundled King Fahd editions drawn by one component, with swipe paging, per-edition faces and the printed surah ornaments.",
    editionsCount: "Bundled editions",
    pagesCount: "Pages",
    riwayat: "Riwayat",
    engine: "Engine",
    repository: "Repository",
    sources: "Data and font sources",
    license: "License",
    licenseText:
      "Code is MIT. Text and fonts keep their own terms: KFGQPC fonts under the KFGQPC EULA, OFL faces under the OFL, and every source is listed in docs/data-sources.md.",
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
    mushaf: "المصحف",
    settings: "الإعدادات",
    about: "حول",
    language: "اللغة",
    edition: "الرواية",
    font: "الخط",
    ornaments: "الزخارف",
    theme: "المظهر",
    page: "الصفحة",
    of: "من",
    matchEdition: "حسب الطبعة",
    none: "دون",
    light: "فاتح",
    dark: "داكن",
    system: "النظام",
    printedFace: "هذه الرواية ترسم صفحتها المطبوعة.",
    layoutDefault: "خط الرواية",
    previousPage: "الصفحة السابقة",
    nextPage: "الصفحة التالية",
    pageNumber: "رقم الصفحة",
    aboutIntro:
      "عارض تجريبي بـ React Native لمكوّن open-quran-view: أربع روايات من طبعة الملك فهد يرسمها مكوّن واحد، مع تنقل بالإيماءات وخطوط وزخارف لكل رواية.",
    editionsCount: "الروايات المضمّنة",
    pagesCount: "الصفحات",
    riwayat: "الروايات",
    engine: "المحرّك",
    repository: "المستودع",
    sources: "مصادر البيانات والخطوط",
    license: "الترخيص",
    licenseText:
      "الشيفرة تحت MIT. النصوص والخطوط تخضع لشروطها: خطوط مجمع الملك فهد وفق اتفاقيته، وخطوط OFL وفق رخصتها، وكل المصادر مذكورة في docs/data-sources.md.",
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

const REPO_URL = "https://github.com/adelpro/open-quran-view";
const SOURCES_URL = `${REPO_URL}/blob/develop/docs/data-sources.md`;

const clampPage = (value: number) => Math.max(1, Math.min(LAST_PAGE, value));

const shouldClaimSwipe = (
  _event: GestureResponderEvent,
  gesture: PanResponderGestureState,
) =>
  Math.abs(gesture.dx) > 18 &&
  Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.5;

type PageButtonProps = {
  label: string;
  icon: ReactNode;
  disabled: boolean;
  onPress: () => void;
};

function PageButton({ label, icon, disabled, onPress }: PageButtonProps) {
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
      {icon}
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

function ChoiceChip({
  label,
  icon,
  active,
  onPress,
}: {
  label: string;
  icon?: ReactNode;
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
        paddingHorizontal: 12,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: active ? INK : "#d6d3d1",
        backgroundColor: active ? INK : "transparent",
        opacity: pressed ? 0.75 : 1,
      })}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        {icon}
        <Text
          style={{
            fontSize: 13,
            fontWeight: active ? "600" : "500",
            color: active ? "#fafaf9" : "#44403c",
          }}
        >
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

function FactRow({ label, value }: { label: string; value: string }) {
  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: HAIRLINE,
      }}
    >
      <Text style={{ fontSize: 13, color: MUTED }}>{label}</Text>
      <Text style={{ fontSize: 13, color: "#292524", fontWeight: "500" }}>
        {value}
      </Text>
    </View>
  );
}

function LinkRow({ label, url }: { label: string; url: string }) {
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => {
        Linking.openURL(url).catch(() => {});
      }}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: HAIRLINE,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Text style={{ fontSize: 14, color: "#292524" }}>{label}</Text>
      <ArrowSquareOut size={16} color={MUTED} weight="regular" />
    </Pressable>
  );
}

function TabButton({
  label,
  icon,
  active,
  onPress,
}: {
  label: string;
  icon: ReactNode;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        alignItems: "center",
        gap: 4,
        paddingVertical: 5,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      {icon}
      <Text
        style={{
          fontSize: 11,
          color: active ? INK : MUTED,
          fontWeight: active ? "600" : "500",
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export default function Home() {
  const [tab, setTab] = useState<Tab>("mushaf");
  const [page, setPage] = useState(1);
  const [layout, setLayout] = useState<MushafLayout>("hafs-tanzil-unicode");
  const [fontVariant, setFontVariant] = useState<string | undefined>(undefined);
  const [ornament, setOrnament] = useState<OrnamentChoice>("auto");
  const [theme, setTheme] = useState<ThemeChoice>("light");
  const [language, setLanguage] = useState<Language>("en");
  const [pageDraft, setPageDraft] = useState("1");

  const scheme = useColorScheme();
  const resolvedTheme: "light" | "dark" =
    theme === "system" ? (scheme === "dark" ? "dark" : "light") : theme;

  const s = STRINGS[language];
  const fontOptions = listFontVariants(layout);
  const selectedVariant = fontVariant ?? defaultFontVariant(layout);
  const editionLabel = s.editions[layout];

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

  const commitPage = () => {
    const parsed = Number.parseInt(pageDraft, 10);
    const next = Number.isFinite(parsed) ? clampPage(parsed) : page;
    setPage(next);
    setPageDraft(String(next));
  };

  const chipColor = (active: boolean) => (active ? "#fafaf9" : "#44403c");
  const tabColor = (active: boolean) => (active ? INK : MUTED);

  return (
    <View style={{ flex: 1, backgroundColor: SURFACE }}>
      {tab === "mushaf" ? (
        <View style={{ flex: 1 }}>
          <View
            style={{
              flex: 1,
              // Edge-to-edge draws under the status bar; the page fills the
              // whole box, so it must start below the inset itself.
              paddingTop: StatusBar.currentHeight ?? 0,
              backgroundColor:
                resolvedTheme === "dark" ? "#1a1a2e" : SURFACE,
            }}
            {...panResponder.panHandlers}
          >
            <OpenQuranViewRN
              page={page}
              theme={resolvedTheme}
              mushafLayout={layout}
              fontVariant={selectedVariant}
              ornamentStyle={ornament}
              ratio={false}
            />
          </View>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderTopWidth: 1,
              borderTopColor: HAIRLINE,
              backgroundColor: BAR,
            }}
          >
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={{ fontSize: 11, color: MUTED }}>
                {s.page} {page} {s.of} {LAST_PAGE}
              </Text>
              <Text
                numberOfLines={1}
                style={{ fontSize: 13, color: "#292524", fontWeight: "500" }}
              >
                {editionLabel}
              </Text>
            </View>
            <View style={{ flexDirection: "row", gap: 6 }}>
              <PageButton
                label={s.previousPage}
                icon={<CaretLeft size={18} color="#292524" weight="bold" />}
                disabled={page <= 1}
                onPress={() => step(-1)}
              />
              <PageButton
                label={s.nextPage}
                icon={<CaretRight size={18} color="#292524" weight="bold" />}
                disabled={page >= LAST_PAGE}
                onPress={() => step(1)}
              />
            </View>
          </View>
        </View>
      ) : tab === "settings" ? (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 28 }}>
          <Text style={{ fontSize: 22, fontWeight: "700", color: INK }}>
            {s.settings}
          </Text>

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
              <Text style={{ fontSize: 13, color: MUTED, paddingVertical: 10 }}>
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

          <Section title={s.language}>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 6 }}>
              {LANGUAGE_OPTIONS.map((option) => (
                <ChoiceChip
                  key={option.id}
                  label={option.label}
                  icon={
                    <Globe
                      size={15}
                      color={chipColor(language === option.id)}
                      weight="regular"
                    />
                  }
                  active={language === option.id}
                  onPress={() => setLanguage(option.id)}
                />
              ))}
            </View>
          </Section>

          <Section title={s.theme}>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 6 }}>
              <ChoiceChip
                label={s.light}
                icon={
                  <Sun
                    size={15}
                    color={chipColor(theme === "light")}
                    weight="fill"
                  />
                }
                active={theme === "light"}
                onPress={() => setTheme("light")}
              />
              <ChoiceChip
                label={s.dark}
                icon={
                  <Moon
                    size={15}
                    color={chipColor(theme === "dark")}
                    weight="fill"
                  />
                }
                active={theme === "dark"}
                onPress={() => setTheme("dark")}
              />
              <ChoiceChip
                label={s.system}
                icon={
                  <Monitor
                    size={15}
                    color={chipColor(theme === "system")}
                    weight="regular"
                  />
                }
                active={theme === "system"}
                onPress={() => setTheme("system")}
              />
            </View>
          </Section>

          <Section title={s.page}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                marginTop: 8,
              }}
            >
              <PageButton
                label={s.previousPage}
                icon={<CaretLeft size={18} color="#292524" weight="bold" />}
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
                icon={<CaretRight size={18} color="#292524" weight="bold" />}
                disabled={page >= LAST_PAGE}
                onPress={() => step(1)}
              />
            </View>
          </Section>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 28 }}>
          <View style={{ alignItems: "center", paddingVertical: 14 }}>
            <Image
              source={require("./assets/icon.png")}
              style={{ width: 80, height: 80, borderRadius: 18 }}
            />
            <Text
              style={{
                fontSize: 22,
                fontWeight: "700",
                color: INK,
                marginTop: 10,
              }}
            >
              عارض القرآن
            </Text>
            <Text style={{ fontSize: 12, color: MUTED }}>
              Open Quran View · RN playground
            </Text>
          </View>

          <Text style={{ fontSize: 13, lineHeight: 20, color: "#44403c" }}>
            {s.aboutIntro}
          </Text>

          <View
            style={{
              marginTop: 16,
              borderTopWidth: 1,
              borderTopColor: HAIRLINE,
            }}
          >
            <FactRow label={s.editionsCount} value="4 / 9" />
            <FactRow label={s.pagesCount} value="604" />
            <FactRow label={s.riwayat} value="Hafs · Warsh" />
            <FactRow label={s.engine} value="Expo 58 · RN 0.88" />
          </View>

          <View style={{ marginTop: 16 }}>
            <LinkRow label={s.repository} url={REPO_URL} />
            <LinkRow label={s.sources} url={SOURCES_URL} />
          </View>

          <View style={{ marginTop: 16 }}>
            <Text
              style={{
                fontSize: 11,
                letterSpacing: 1.1,
                textTransform: "uppercase",
                color: MUTED,
              }}
            >
              {s.license}
            </Text>
            <Text
              style={{
                fontSize: 12,
                lineHeight: 18,
                color: "#57534e",
                marginTop: 4,
              }}
            >
              {s.licenseText}
            </Text>
          </View>
        </ScrollView>
      )}

      <View
        style={{
          flexDirection: "row",
          borderTopWidth: 1,
          borderTopColor: HAIRLINE,
          backgroundColor: BAR,
          paddingTop: 6,
          paddingBottom: 38,
        }}
      >
        <TabButton
          label={s.mushaf}
          icon={
            <BookOpen
              size={22}
              color={tabColor(tab === "mushaf")}
              weight={tab === "mushaf" ? "fill" : "regular"}
            />
          }
          active={tab === "mushaf"}
          onPress={() => setTab("mushaf")}
        />
        <TabButton
          label={s.settings}
          icon={
            <Gear
              size={22}
              color={tabColor(tab === "settings")}
              weight={tab === "settings" ? "fill" : "regular"}
            />
          }
          active={tab === "settings"}
          onPress={() => setTab("settings")}
        />
        <TabButton
          label={s.about}
          icon={
            <Info
              size={22}
              color={tabColor(tab === "about")}
              weight={tab === "about" ? "fill" : "regular"}
            />
          }
          active={tab === "about"}
          onPress={() => setTab("about")}
        />
      </View>
    </View>
  );
}
