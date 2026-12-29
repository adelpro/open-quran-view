import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Animated,
  Image,
  Linking,
  PanResponder,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  View,
  useColorScheme,
  useWindowDimensions,
  type GestureResponderEvent,
  type PanResponderGestureState,
} from "react-native";
import {
  ArrowSquareOut,
  BookOpen,
  CaretLeft,
  DotsThree,
  Gear,
  Globe,
  Monitor,
  Moon,
  Sun,
} from "phosphor-react-native";
import {
  OpenQuranViewRN,
  defaultFontVariant,
  formatVerseNumber,
  getAyahWordPosition,
  getFirstVerseOfPage,
  getLayoutPageCount,
  getPageRangeForSurah,
  getTextFontFamily,
  listFontVariants,
  listSurahNameFonts,
  listSurahs,
  loadSurahNameFont,
  prefetchPage,
  resolveSurahName,
  surahNumberToFontCode,
  type MaskStyle,
  type MushafLayout,
  type SurahNameFontId,
  type NumberingSystem,
  type OrnamentChoice,
  type WordClickedData,
  type WordLocation,
} from "open-quran-view/view/rn";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Host, Switch } from "@expo/ui";
import { MoreSheet } from "./src/components/MoreSheet";
import { SettingsScreen } from "./settings-screen";
import { NavigateSheet } from "./src/components/NavigateSheet";
import { TafseerSheet } from "./src/components/TafseerSheet";
import { loadTafseer } from "./src/lib/tafseer-loader";
import {
  selectTafsir,
  type SelectedTafseer,
} from "./src/lib/tafseer";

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
  ahkam: string;
  theme: string;
  numbers: string;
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
  tafsir: string;
  tafsirWord: string;
  tafsirAyah: string;
  tafsirWordByWord: string;
  memorization: string;
  rangeHighlight: string;
  rangeOff: string;
  rangePage: string;
  hideMode: string;
  hideBottomHalf: string;
  maskStyle: string;
  maskBlank: string;
  maskUnderline: string;
  maskBlur: string;
  hideMarkers: string;
  tafsirLoading: string;
  tafsirError: string;
  retry: string;
  close: string;
  ayahLabel: string;
  wordLabel: string;
  more: string;
  navigate: string;
  surah: string;
  searchSurah: string;
  go: string;
  back: string;
  pageEmpty: string;
  pageInvalid: string;
  pageOutOfRange: string;
  range: string;
  noSurahs: string;
  preview: string;
  headerFace: string;
  headerFaceHint: string;
  qulAttribution: string;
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
    ahkam: "Ahkam colours",
    theme: "Theme",
    numbers: "Numbers",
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
    tafsir: "Tafsir",
    tafsirWord: "Word tafsir",
    tafsirAyah: "Ayah tafsir",
    tafsirWordByWord: "Word-by-word tafsir",
    memorization: "Memorisation",
    rangeHighlight: "Range highlight",
    rangeOff: "Off",
    rangePage: "Full page",
    hideMode: "Hide text",
    hideBottomHalf: "Bottom half (8–15)",
    maskStyle: "Mask style",
    maskBlank: "Blank",
    maskUnderline: "Underline",
    maskBlur: "Blur",
    hideMarkers: "Hide ayah markers",
    tafsirLoading: "Loading tafsir…",
    tafsirError: "Could not load the tafsir. Check the bundle and try again.",
    retry: "Try again",
    close: "Close",
    ayahLabel: "Ayah",
    wordLabel: "Word",
    more: "More",
    navigate: "Navigate",
    surah: "Surah",
    searchSurah: "Search a surah",
    go: "Go",
    back: "Back",
    pageEmpty: "Enter a page number.",
    pageInvalid: "Use a whole number.",
    pageOutOfRange: "Outside the range",
    range: "Range",
    noSurahs: "Could not load the surah list.",
    preview: "Preview",
    headerFace: "Surah header",
    headerFaceHint: "QUL has no Al-Fatiha glyph; page 1 falls back to V4.",
    qulAttribution:
      "Surah header faces: QUL, CC BY 4.0 · Naveed Ahmad, Muath Ahmed Ibn-Hassan.",
    aboutIntro:
      "A React Native playground for open-quran-view: nine bundled King Fahd editions drawn by one component, with swipe paging, per-edition faces and the printed surah ornaments.",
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
    ahkam: "تلوين الأحكام",
    theme: "المظهر",
    numbers: "الأرقام",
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
    tafsir: "التفسير",
    tafsirWord: "تفسير الكلمة",
    tafsirAyah: "تفسير الآية",
    tafsirWordByWord: "تفسير الكلمة كلمةً كلمة",
    memorization: "الحفظ",
    rangeHighlight: "تظليل النطاق",
    rangeOff: "إيقاف",
    rangePage: "كامل الصفحة",
    hideMode: "إخفاء النص",
    hideBottomHalf: "النصف السفلي (٨–١٥)",
    maskStyle: "نمط الإخفاء",
    maskBlank: "فراغ",
    maskUnderline: "تسطير",
    maskBlur: "تمويه",
    hideMarkers: "إخفاء أرقام الآيات",
    tafsirLoading: "جارٍ تحميل التفسير…",
    tafsirError: "تعذّر تحميل التفسير. حاول مرة أخرى.",
    retry: "إعادة المحاولة",
    close: "إغلاق",
    ayahLabel: "الآية",
    wordLabel: "الكلمة",
    more: "المزيد",
    navigate: "الانتقال",
    surah: "السورة",
    searchSurah: "ابحث عن سورة",
    go: "انتقال",
    back: "رجوع",
    pageEmpty: "أدخل رقم الصفحة.",
    pageInvalid: "استعمل عددًا صحيحًا.",
    pageOutOfRange: "خارج النطاق",
    range: "النطاق",
    noSurahs: "تعذّر تحميل قائمة السور.",
    preview: "معاينة",
    headerFace: "خط أسماء السور",
    headerFaceHint: "لا يحوي خط QUL رسمًا للفاتحة؛ تعود الصفحة ١ إلى V4.",
    qulAttribution:
      "خطوط أسماء السور: QUL، رخصة CC BY 4.0 · نفيد أحمد، معاذ أحمد ابن حسن.",
    aboutIntro:
      "عارض تجريبي بـ React Native لمكوّن open-quran-view: تسع روايات من طبعة الملك فهد يرسمها مكوّن واحد، مع تنقل بالإيماءات وخطوط وزخارف لكل رواية.",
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
  "qalun-madani-unicode",
  "duri-madani-unicode",
  "susi-madani-unicode",
  "shubah-madani-unicode",
  "bazzi-madani-unicode",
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

const STORAGE_KEYS = {
  page: "open-quran-view.rn.page",
  layout: "open-quran-view.rn.layout",
  font: "open-quran-view.rn.font",
  ornament: "open-quran-view.rn.ornament",
  ahkam: "open-quran-view.rn.ahkam",
  theme: "open-quran-view.rn.theme",
  language: "open-quran-view.rn.language",
  numbers: "open-quran-view.rn.numbers",
  wordTafsir: "open-quran-view.rn.wordTafsir",
  headerFont: "open-quran-view.rn.headerFont",
} as const;

/** 'auto' follows the device locale, the same way the web playground does. */
const NUMBERING_IDS: NumberingSystem[] = ["auto", "latn", "arab"];

const shouldClaimSwipe = (
  _event: GestureResponderEvent,
  gesture: PanResponderGestureState,
) =>
  Math.abs(gesture.dx) > 18 &&
  Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.5;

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
  const [ahkam, setAhkam] = useState(true);
  const [theme, setTheme] = useState<ThemeChoice>("light");
  const [language, setLanguage] = useState<Language>("en");
  const [numberingSystem, setNumberingSystem] =
    useState<NumberingSystem>("auto");
  const [hydrated, setHydrated] = useState(false);
  const [surahNumber, setSurahNumber] = useState<number | null>(null);
  const [nameFontReady, setNameFontReady] = useState(false);
  const [perWord, setPerWord] = useState(true);
  const [surahNameFont, setSurahNameFont] =
    useState<SurahNameFontId>("v4");
  const [tafsirOpen, setTafsirOpen] = useState(false);
  const [selectedWordId, setSelectedWordId] = useState<number | null>(null);
  const [rangeHighlight, setRangeHighlight] = useState<"off" | "page">("off");
  const [hideMode, setHideMode] = useState<"off" | "page" | "bottom-half">("off");
  const [maskStyle, setMaskStyle] = useState<MaskStyle>("underline");
  const [hideAyahMarkers, setHideAyahMarkers] = useState(false);
  const [revealedWords, setRevealedWords] = useState<WordLocation[]>([]);
  const [tafsirLoading, setTafsirLoading] = useState(false);
  const [tafsirFailed, setTafsirFailed] = useState(false);
  const [selectedTafsir, setSelectedTafsir] =
    useState<SelectedTafseer | null>(null);
  const lastWordRef = useRef<WordClickedData | null>(null);
  const tafsirToken = useRef(0);
  const [moreOpen, setMoreOpen] = useState(false);
  const [navigateOpen, setNavigateOpen] = useState(false);
  const aboutReturnTab = useRef<Tab>("mushaf");

  useEffect(() => {
    setRevealedWords([]);
  }, [page]);

  const toggleRevealWord = useCallback((word: WordClickedData) => {
    setRevealedWords((prev) => {
      const exists = prev.some((w) => w.id === word.id);
      return exists
        ? prev.filter((w) => w.id !== word.id)
        : [
            ...prev,
            {
              surah: word.surahNumber,
              verse: word.ayahNumber,
              position: word.position,
              id: word.id,
            },
          ];
    });
  }, []);

  const scheme = useColorScheme();
  const resolvedTheme: "light" | "dark" =
    theme === "system" ? (scheme === "dark" ? "dark" : "light") : theme;

  const s = STRINGS[language];
  const topBarName =
    surahNumber !== null
      ? resolveSurahName(surahNameFont, surahNumber)
      : null;
  const fontOptions = listFontVariants(layout);
  const selectedVariant = fontVariant ?? defaultFontVariant(layout);

  // Restore the reader's last session before the first paint, then write
  // every change back. Stored values are validated so an old or edited
  // entry can never put the app in an impossible state.
  useEffect(() => {
    let alive = true;
    AsyncStorage.multiGet(Object.values(STORAGE_KEYS))
      .then((entries) => {
        if (!alive) return;
        const saved = Object.fromEntries(entries) as Record<string, string | null>;
        const storedLayout = saved[STORAGE_KEYS.layout] as MushafLayout | null;
        const nextLayout =
          storedLayout && EDITION_IDS.includes(storedLayout)
            ? storedLayout
            : "hafs-tanzil-unicode";
        const storedFont = saved[STORAGE_KEYS.font];
        const nextFont =
          storedFont &&
          listFontVariants(nextLayout).some((option) => option.id === storedFont)
            ? storedFont
            : undefined;
        const storedPage = Number(saved[STORAGE_KEYS.page]);
        if (Number.isFinite(storedPage) && storedPage >= 1) {
          setPage(clampPage(storedPage));
        }
        setLayout(nextLayout);
        setFontVariant(nextFont);
        const storedOrnament = saved[STORAGE_KEYS.ornament];
        if (storedOrnament === "auto" || storedOrnament === "none") {
          setOrnament(storedOrnament);
        }
        const storedTheme = saved[STORAGE_KEYS.theme];
        if (
          storedTheme === "light" ||
          storedTheme === "dark" ||
          storedTheme === "system"
        ) {
          setTheme(storedTheme);
        }
        const storedLanguage = saved[STORAGE_KEYS.language];
        if (storedLanguage === "en" || storedLanguage === "ar") {
          setLanguage(storedLanguage);
        }
        const storedNumbers = saved[STORAGE_KEYS.numbers] as NumberingSystem | null;
        if (storedNumbers && NUMBERING_IDS.includes(storedNumbers)) {
          setNumberingSystem(storedNumbers);
        }
        // Absent means the default: per-word tafsir and ahkam colours on.
        setPerWord(saved[STORAGE_KEYS.wordTafsir] !== "false");
        setAhkam(saved[STORAGE_KEYS.ahkam] !== "false");
        const storedHeader = saved[STORAGE_KEYS.headerFont];
        if (
          storedHeader &&
          listSurahNameFonts().some((font) => font.id === storedHeader)
        ) {
          setSurahNameFont(storedHeader as SurahNameFontId);
        }
        setHydrated(true);
      })
      .catch(() => {
        if (alive) setHydrated(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.multiSet([
      [STORAGE_KEYS.page, String(page)],
      [STORAGE_KEYS.layout, layout],
      [STORAGE_KEYS.font, fontVariant ?? ""],
      [STORAGE_KEYS.ornament, ornament],
      [STORAGE_KEYS.ahkam, ahkam ? "true" : "false"],
      [STORAGE_KEYS.theme, theme],
      [STORAGE_KEYS.language, language],
      [STORAGE_KEYS.numbers, numberingSystem],
      [STORAGE_KEYS.wordTafsir, perWord ? "true" : "false"],
      [STORAGE_KEYS.headerFont, surahNameFont],
    ]).catch(() => {});
  }, [
    hydrated,
    page,
    layout,
    fontVariant,
    ornament,
    ahkam,
    theme,
    language,
    numberingSystem,
    perWord,
    surahNameFont,
  ]);

  /** Every number the app prints goes through the chosen digits. */
  const num = (value: number) => formatVerseNumber(value, numberingSystem);

  // The top bar draws its surah name in the same calligraphic face the page
  // prints, so it needs one font load and no name table.
  useEffect(() => {
    let alive = true;
    Promise.all(
      listSurahNameFonts().map((font) => loadSurahNameFont(font.id)),
    )
      .then(() => {
        if (alive) setNameFontReady(true);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // The surah the page opens with. The view loads and caches the same page,
  // so this is a cache hit rather than a second read.
  useEffect(() => {
    let alive = true;
    // Keep the previous name until the next one resolves: the load is a cache
    // hit, and clearing first would blank the bar for a frame on every page turn.
    getFirstVerseOfPage(page, layout)
      .then((verse) => {
        if (!alive) return;
        setSurahNumber(
          verse && Number.isFinite(verse.surah) ? verse.surah : null,
        );
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [page, layout]);

  // Reading direction drives the gesture: an Arabic (RTL) page turns
  // forward by dragging left, an English (LTR) one by dragging right. The
  // incoming page slides in from the side the drag exposes, and native
  // transforms keep that off the JS thread.
  const rtl = language === "ar";
  const { width: windowWidth } = useWindowDimensions();
  const slide = useRef(new Animated.Value(0)).current;
  const pageRef = useRef(page);
  pageRef.current = page;

  const settle = useCallback(
    (toValue: number) =>
      Animated.spring(slide, {
        toValue,
        useNativeDriver: true,
        speed: 18,
        bounciness: 0,
      }).start(),
    [slide],
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: shouldClaimSwipe,
        onMoveShouldSetPanResponderCapture: shouldClaimSwipe,
        onPanResponderMove: (_event, gesture) => {
          const limit = windowWidth * 0.5;
          slide.setValue(Math.max(-limit, Math.min(limit, gesture.dx)));
        },
        onPanResponderRelease: (_event, gesture) => {
          const left = gesture.dx <= -60 || (gesture.dx < 0 && gesture.vx <= -0.35);
          const right = gesture.dx >= 60 || (gesture.dx > 0 && gesture.vx >= 0.35);
          const forward = rtl ? left : right;
          const backward = rtl ? right : left;
          const delta = forward ? 1 : backward ? -1 : 0;
          const target = clampPage(pageRef.current + delta);

          if (delta !== 0 && target !== pageRef.current) {
            // Show the incoming page already displaced, then slide it home.
            pageRef.current = target;
            setPage(target);
            slide.setValue(delta * (rtl ? 1 : -1) * windowWidth * 0.3);
            settle(0);
            return;
          }
          // No page change (an edge, or a short drag): snap back.
          settle(0);
        },
        onPanResponderTerminate: () => settle(0),
      }),
    [slide, settle, windowWidth, rtl],
  );

  const step = (delta: number) =>
    setPage((current) => clampPage(current + delta));

  const selectLayout = (id: MushafLayout) => {
    setLayout(id);
    setFontVariant(undefined);
  };

  // Tafsir opens immediately with a spinner: the dataset is read on the first
  // tap, and waiting in silence would look like a dead tap.
  const openTafsir = useCallback(
    async (word: WordClickedData) => {
      if (word.charType !== "word" && word.charType !== "end") return;

      lastWordRef.current = word;
      setSelectedWordId(word.id);
      const token = ++tafsirToken.current;
      setTafsirOpen(true);
      setTafsirLoading(true);
      setTafsirFailed(false);
      setSelectedTafsir(null);

      try {
        const map = await loadTafseer();
        if (token !== tafsirToken.current) return;

        // The dataset keys words by their index inside the ayah; the pack's
        // own position restarts on every line, so it cannot be used directly.
        const position =
          word.charType === "word" && perWord
            ? await getAyahWordPosition(
                word.surahNumber,
                word.ayahNumber,
                word.id,
                layout,
              )
            : word.position;
        if (token !== tafsirToken.current) return;

        const selection = selectTafsir(
          map,
          {
            surahNumber: word.surahNumber,
            ayahNumber: word.ayahNumber,
            position: position ?? -1,
            text: word.text,
            charType: word.charType,
          },
          perWord,
        );
        setSelectedTafsir(selection);
        // A non-word tap (or a missing entry) has nothing to show.
        if (!selection) setTafsirOpen(false);
      } catch {
        if (token === tafsirToken.current) setTafsirFailed(true);
      } finally {
        if (token === tafsirToken.current) setTafsirLoading(false);
      }
    },
    [layout, perWord],
  );

  const retryTafsir = useCallback(() => {
    const word = lastWordRef.current;
    if (word) void openTafsir(word);
  }, [openTafsir]);

  const closeTafsir = useCallback(() => {
    // Invalidate an in-flight read so it cannot reopen a closed sheet.
    tafsirToken.current += 1;
    setTafsirOpen(false);
    setTafsirLoading(false);
    setSelectedWordId(null);
  }, []);

  const pageCount = getLayoutPageCount(layout);

  useEffect(() => {
    if (page < pageCount) void prefetchPage(layout, page + 1);
    if (page > 1) void prefetchPage(layout, page - 1);
  }, [layout, page, pageCount]);

  const goToPage = useCallback(
    (next: number) => {
      setPage(Math.max(1, Math.min(pageCount, next)));
    },
    [pageCount],
  );

  const goToSurah = useCallback(
    async (surahId: number) => {
      const range = await getPageRangeForSurah(surahId, layout);
      if (range) setPage(range[0]);
    },
    [layout],
  );

  const openAbout = useCallback(() => {
    aboutReturnTab.current = tab === "about" ? "mushaf" : tab;
    setMoreOpen(false);
    setTab("about");
  }, [tab]);

  const closeAbout = useCallback(() => {
    setTab(aboutReturnTab.current);
  }, []);

  const openNavigate = useCallback(() => {
    setMoreOpen(false);
    setNavigateOpen(true);
  }, []);

  const chipColor = (active: boolean) => (active ? "#fafaf9" : "#44403c");
  const tabColor = (active: boolean) => (active ? INK : MUTED);

  // Hold the first paint until the stored session is in place, so the page
  // does not render at page 1 and then jump.
  if (!hydrated) {
    return <View style={{ flex: 1, backgroundColor: SURFACE }} />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: SURFACE }}>
      {tab === "mushaf" ? (
        <View style={{ flex: 1 }} {...panResponder.panHandlers}>
          <View
            style={{
              // Edge-to-edge draws under the status bar; the bar carries the
              // inset so the page can use the full box that remains.
              paddingTop: (StatusBar.currentHeight ?? 0) + 2,
              borderBottomWidth: 1,
              borderBottomColor:
                resolvedTheme === "dark" ? "#2a2a45" : HAIRLINE,
              backgroundColor: resolvedTheme === "dark" ? "#1a1a2e" : BAR,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                paddingHorizontal: 16,
                paddingVertical: 2,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  color: resolvedTheme === "dark" ? "#a1a1aa" : MUTED,
                }}
              >
                {s.page} {num(page)}
              </Text>
              {nameFontReady && topBarName ? (
                <Text
                  allowFontScaling={false}
                  numberOfLines={1}
                  style={{
                    fontFamily: topBarName.family,
                    fontSize: 22,
                    color: resolvedTheme === "dark" ? "#f5f5f5" : "#25313d",
                  }}
                >
                  {topBarName.code}
                </Text>
              ) : null}
            </View>
          </View>

          <View
            style={{
              // The wrapper moves, so this box supplies the colour the swipe
              // exposes on either side of the page.
              flex: 1,
              backgroundColor:
                resolvedTheme === "dark" ? "#1a1a2e" : SURFACE,
            }}
          >
            <Animated.View
              style={{ flex: 1, transform: [{ translateX: slide }] }}
            >
              <OpenQuranViewRN
                page={page}
                theme={resolvedTheme}
                mushafLayout={layout}
                fontVariant={selectedVariant}
                surahNameFont={surahNameFont}
                ornamentStyle={ornament}
                ahkam={ahkam}
                numberingSystem={numberingSystem}
                verticalPadding={0}
                ratio={false}
                selectedWordId={selectedWordId}
                highlightedVerseRange={rangeHighlight === "page" ? "page" : null}
                hidden={
                  hideMode === "page"
                    ? "page"
                    : hideMode === "bottom-half"
                      ? { lines: [8, 15] }
                      : undefined
                }
                revealedWords={revealedWords}
                maskStyle={maskStyle}
                hideAyahMarkers={hideAyahMarkers}
                onWordPress={(word) => {
                  if (hideMode !== "off") {
                    toggleRevealWord(word);
                    return;
                  }
                  void openTafsir(word);
                }}
                onWordLongPress={(word) => {
                  void openTafsir(word);
                }}
              />
            </Animated.View>
          </View>
        </View>
      ) : tab === "settings" ? (
        <SettingsScreen
          language={language}
          theme={resolvedTheme}
          themeChoice={theme}
          numbers={numberingSystem}
          layout={layout}
          fontVariant={selectedVariant}
          defaultVariant={defaultFontVariant(layout)}
          ornament={ornament}
          ahkam={ahkam}
          surahNameFont={surahNameFont}
          surahNumber={surahNumber ?? 2}
          perWord={perWord}
          rangeHighlight={rangeHighlight}
          hideMode={hideMode}
          maskStyle={maskStyle}
          hideAyahMarkers={hideAyahMarkers}
          strings={s}
          editionOptions={EDITION_IDS.map((id) => ({
            value: id,
            label: s.editions[id],
          }))}
          fontOptions={fontOptions.map(({ id, label }) => ({
            value: id,
            label,
          }))}
          languageOptions={LANGUAGE_OPTIONS.map(({ id, label }) => ({
            value: id,
            label,
          }))}
          themeOptions={[
            { value: "light", label: s.light },
            { value: "dark", label: s.dark },
            { value: "system", label: s.system },
          ]}
          numberOptions={NUMBERING_IDS.map((id) => ({
            value: id,
            label: id === "auto" ? s.system : id === "latn" ? "123" : "١٢٣",
          }))}
          onLanguage={setLanguage}
          onTheme={setTheme}
          onNumbers={setNumberingSystem}
          onLayout={selectLayout}
          onFontVariant={setFontVariant}
          onOrnament={setOrnament}
          onAhkam={setAhkam}
          onSurahNameFont={setSurahNameFont}
          onPerWord={setPerWord}
          onRangeHighlight={setRangeHighlight}
          onHideMode={(value) => {
            setHideMode(value);
            setRevealedWords([]);
          }}
          onMaskStyle={setMaskStyle}
          onHideAyahMarkers={setHideAyahMarkers}
        />
      ) : (
        <ScrollView
          contentContainerStyle={{
            padding: 16,
            paddingTop: (StatusBar.currentHeight ?? 0) + 12,
            paddingBottom: 28,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              marginBottom: 4,
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={s.back}
              onPress={closeAbout}
              hitSlop={8}
              style={{
                width: 34,
                height: 34,
                borderRadius: 8,
                borderWidth: 1,
                borderColor: HAIRLINE,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <CaretLeft size={18} color={INK} weight="bold" />
            </Pressable>
            <Text style={{ fontSize: 18, fontWeight: "700", color: INK }}>
              {s.about}
            </Text>
          </View>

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
            <FactRow label={s.editionsCount} value={`${num(9)} / ${num(9)}`} />
            <FactRow label={s.pagesCount} value={num(604)} />
            <FactRow label={s.riwayat} value="Hafs · Warsh · Qalun · Duri · Susi · Shu'bah · Bazzi" />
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
          label={s.more}
          icon={
            <DotsThree
              size={22}
              color={tabColor(tab === "about")}
              weight="bold"
            />
          }
          active={tab === "about"}
          onPress={() => setMoreOpen(true)}
        />
      </View>

      <TafseerSheet
        open={tafsirOpen}
        selection={selectedTafsir}
        loading={tafsirLoading}
        error={tafsirFailed ? s.tafsirError : null}
        theme={resolvedTheme}
        surahName={
          selectedTafsir
            ? listSurahs()[selectedTafsir.surah - 1]?.nameArabic ?? null
            : null
        }
        wordFontFamily={getTextFontFamily(layout, selectedVariant)}
        numberingSystem={numberingSystem}
        perWord={perWord}
        copy={s}
        onTogglePerWord={setPerWord}
        onRetry={retryTafsir}
        onClose={closeTafsir}
      />

      <MoreSheet
        open={moreOpen}
        theme={resolvedTheme}
        aboutLabel={s.about}
        navigateLabel={s.navigate}
        onClose={() => setMoreOpen(false)}
        onAbout={openAbout}
        onNavigate={openNavigate}
      />

      <NavigateSheet
        open={navigateOpen}
        page={page}
        pageCount={pageCount}
        currentSurah={surahNumber}
        layout={layout}
        numberingSystem={numberingSystem}
        theme={resolvedTheme}
        language={language}
        copy={s}
        onGoToPage={goToPage}
        onGoToSurah={(surahId) => {
          void goToSurah(surahId);
        }}
        onClose={() => setNavigateOpen(false)}
      />
    </View>
  );
}
