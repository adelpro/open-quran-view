import { useState, useCallback, useEffect, useRef } from "react";
import { OpenQuranView, prefetchPage } from "open-quran-view/view";
import {
  defaultFontVariant,
  getTextFontStack,
  listFontVariants,
  listOrnamentStyles,
  listSurahNameFonts,
} from "open-quran-view/core";
import type {
  MushafLayout,
  NumberingSystem,
  OrnamentChoice,
  SurahNameFontId,
  WordClickedData,
} from "open-quran-view/view/react";
import type {
  WordMap,
  WordTafseer,
  VerseTafseer,
  SelectedTafseer,
} from "./types/tafseer";
import type { WordLocation } from "open-quran-view/view/react";
import { TafseerDialog } from "./components/TafseerDialog";
import "./App.css";

// `auto` follows the reader's locale. The explicit systems stay visible even
// when one matches the system today: a saved choice must always have an item,
// and forcing Latin on an Arabic system (or the reverse) is a real choice.
const NUMBER_OPTIONS: { value: NumberingSystem; label: string }[] = [
  { value: "auto", label: "حسب النظام" },
  { value: "latn", label: "أرقام لاتينية (123)" },
  { value: "arab", label: "أرقام عربية (١٢٣)" },
];

const MUSHAF_OPTIONS: { value: MushafLayout; label: string }[] = [
  { value: "hafs-tanzil-unicode", label: "حفص (التجويد)" },
  { value: "hafs-madani-unicode", label: "حفص (صفحة مطبوعة)" },
  { value: "warsh-azraq-qud-unicode", label: "ورش (التجويد)" },
  { value: "warsh-azraq-madani-unicode", label: "ورش (صفحة مطبوعة)" },
  { value: "qalun-madani-unicode", label: "قالون (صفحة مطبوعة، اختياري)" },
  { value: "duri-madani-unicode", label: "الدوري (صفحة مطبوعة، اختياري)" },
  { value: "susi-madani-unicode", label: "السوسي (صفحة مطبوعة، اختياري)" },
  { value: "shubah-madani-unicode", label: "شعبة (صفحة مطبوعة، اختياري)" },
  { value: "bazzi-madani-unicode", label: "البزي (صفحة مطبوعة، اختياري)" },
];

// The registry publishes English ornament names; the playground chrome is
// Arabic, so it maps the known ids and falls back to the English label.
const ORNAMENT_LABELS: Record<string, string> = {
  "mushaf-hafs-madinah-mumtaza": "المدينة (ممتازة)",
  "mushaf-hafs-madinah-kabir": "المدينة (كبير)",
  "mushaf-hafs-adi": "حفص (العادي)",
  "mushaf-warsh": "ورش",
  "mushaf-qalon": "قالون",
  "mushaf-douri": "الدوري",
  "mushaf-sousi": "السوسي",
  "mushaf-shubah": "شعبة",
};

const STORAGE_KEYS = {
  layout: "open-quran-view.playground.layout",
  font: "open-quran-view.playground.font",
  ornaments: "open-quran-view.playground.ornaments",
  numbers: "open-quran-view.playground.numbers",
  theme: "open-quran-view.playground.theme",
  ahkam: "open-quran-view.playground.ahkam",
  headerFont: "open-quran-view.playground.headerFont",
  padding: "open-quran-view.playground.padding",
  scale: "open-quran-view.playground.scale",
  controlled: "open-quran-view.playground.controlledSelection",
  background: "open-quran-view.playground.background",
} as const;

const HEADER_FONT_OPTIONS: { value: SurahNameFontId; label: string }[] =
  listSurahNameFonts().map((font) => ({ value: font.id, label: font.label }));

const PADDING_OPTIONS = [
  { value: "0.05", label: "قياسي 5%" },
  { value: "0", label: "بدون 0%" },
  { value: "0.1", label: "10%" },
];

const SCALE_OPTIONS = [
  { value: "auto", label: "تلقائي" },
  { value: "0", label: "0" },
  { value: "0.5", label: "0.5" },
  { value: "0.75", label: "0.75" },
  { value: "1", label: "1" },
];

function readStored(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStored(key: string, value: string | null | undefined): void {
  try {
    if (value === null || value === undefined || value === "") {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // Storage can be blocked (private mode, embedded frames); selection just
    // stays in memory for the session.
  }
}

function App() {
  const [page, setPage] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const pageParam = params.get("page");
    return pageParam ? Math.max(1, Math.min(604, parseInt(pageParam, 10))) : 1;
  });
  const [theme, setTheme] = useState<"light" | "dark">(() =>
    readStored(STORAGE_KEYS.theme) === "dark" ? "dark" : "light",
  );
  const [mushafLayout, setMushafLayout] = useState<MushafLayout>(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("layout");
    // A shared link wins over the last visit; both must name a real layout.
    const candidate = fromUrl ?? readStored(STORAGE_KEYS.layout);
    return candidate && MUSHAF_OPTIONS.some((option) => option.value === candidate)
      ? (candidate as MushafLayout)
      : "hafs-tanzil-unicode";
  });
  const [ornamentStyle, setOrnamentStyle] = useState<OrnamentChoice>(() => {
    const stored = readStored(STORAGE_KEYS.ornaments);
    if (stored === "auto" || stored === "none") return stored;
    return stored && listOrnamentStyles().some(({ id }) => id === stored)
      ? (stored as OrnamentChoice)
      : "auto";
  });
  const [fontVariant, setFontVariant] = useState<string | undefined>(
    () => readStored(STORAGE_KEYS.font) ?? undefined,
  );
  const [numberingSystem, setNumberingSystem] = useState<NumberingSystem>(() => {
    const stored = readStored(STORAGE_KEYS.numbers);
    return stored && NUMBER_OPTIONS.some((option) => option.value === stored)
      ? (stored as NumberingSystem)
      : "auto";
  });
  const [ahkam, setAhkam] = useState(
    () => readStored(STORAGE_KEYS.ahkam) !== "false",
  );
  const [surahNameFont, setSurahNameFont] = useState<SurahNameFontId>(() => {
    const stored = readStored(STORAGE_KEYS.headerFont);
    return stored === "v4" || stored === "v2" || stored === "qul"
      ? stored
      : "v4";
  });
  const [verticalPadding, setVerticalPadding] = useState(() => {
    const stored = readStored(STORAGE_KEYS.padding);
    return PADDING_OPTIONS.some((option) => option.value === stored)
      ? stored!
      : "0.05";
  });
  const [fitScaleOption, setFitScaleOption] = useState(() => {
    const stored = readStored(STORAGE_KEYS.scale);
    return SCALE_OPTIONS.some((option) => option.value === stored)
      ? stored!
      : "auto";
  });
  const [controlledSelection, setControlledSelection] = useState(
    () => readStored(STORAGE_KEYS.controlled) === "true",
  );
  const [selectedWordId, setSelectedWordId] = useState<number | null>(null);
  const [measuredFitScale, setMeasuredFitScale] = useState<number | null>(null);
  const [customBackground, setCustomBackground] = useState(
    () => readStored(STORAGE_KEYS.background) ?? "",
  );
  const [lastWordEvent, setLastWordEvent] = useState("");
  const [labOpen, setLabOpen] = useState(
    () => typeof window === "undefined" || window.innerWidth >= 768,
  );
  const fontOptions = listFontVariants(mushafLayout);
  // The select always shows a concrete face: the layout's own choice until the
  // reader picks another one. Switching layout drops the override.
  const selectedVariant = fontVariant ?? defaultFontVariant(mushafLayout);
  // The dialog shows the word as it is drawn on the page, so it must use the
  // same face; KFGQPC encodes some Uthmani marks as placeholder glyphs.
  const textFontStack = getTextFontStack(mushafLayout, selectedVariant);
  // Persist every selection so a reload lands on the same mushaf, face,
  // ornament set, digits and theme.
  useEffect(() => writeStored(STORAGE_KEYS.layout, mushafLayout), [mushafLayout]);
  useEffect(() => writeStored(STORAGE_KEYS.font, fontVariant), [fontVariant]);
  useEffect(
    () => writeStored(STORAGE_KEYS.ornaments, ornamentStyle),
    [ornamentStyle],
  );
  useEffect(
    () => writeStored(STORAGE_KEYS.numbers, numberingSystem),
    [numberingSystem],
  );
  useEffect(() => writeStored(STORAGE_KEYS.theme, theme), [theme]);
  useEffect(
    () => writeStored(STORAGE_KEYS.ahkam, ahkam ? "true" : "false"),
    [ahkam],
  );
  useEffect(
    () => writeStored(STORAGE_KEYS.headerFont, surahNameFont),
    [surahNameFont],
  );
  useEffect(
    () => writeStored(STORAGE_KEYS.padding, verticalPadding),
    [verticalPadding],
  );
  useEffect(
    () => writeStored(STORAGE_KEYS.scale, fitScaleOption),
    [fitScaleOption],
  );
  useEffect(
    () => writeStored(STORAGE_KEYS.controlled, controlledSelection ? "true" : "false"),
    [controlledSelection],
  );
  useEffect(
    () => writeStored(STORAGE_KEYS.background, customBackground),
    [customBackground],
  );

  // A stored face belongs to the layout it was chosen for; drop it when the
  // new layout cannot draw it.
  useEffect(() => {
    if (fontVariant && !fontOptions.some(({ id }) => id === fontVariant)) {
      setFontVariant(undefined);
    }
  }, [fontOptions, fontVariant]);

  // Keep the address bar in step with the layout so a copied URL opens it.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("layout") !== mushafLayout) {
      url.searchParams.set("layout", mushafLayout);
      window.history.replaceState(null, "", url);
    }
  }, [mushafLayout]);

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [fillViewport, setFillViewport] = useState(false);
  const viewerRef = useRef<HTMLDivElement>(null);
  const [selectedTafseer, setSelectedTafseer] =
    useState<SelectedTafseer | null>(null);
  const [highlightedVerse, setHighlightedVerse] = useState<{
    surah: number;
    verse: number;
  } | null>(null);
  const [highlightedWords, setHighlightedWords] = useState<WordLocation[]>([]);
  const [quranWords, setQuranWords] = useState<WordMap>({});

  useEffect(() => {
    let cancelled = false;
    fetch("/data/tafseers/quran-words.json")
      .then((response) => response.json())
      .then((data: WordMap) => {
        if (!cancelled) setQuranWords(data);
      })
      .catch(console.error);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Fill the screen only when the box is at least as tall as the printed page
  // (0.7). A wider box cannot show more text at the same line count, so the
  // surplus width would land between the words as space-between padding.
  useEffect(() => {
    const el = viewerRef.current;
    if (!el) return;
    const update = () => {
      const { width, height } = el.getBoundingClientRect();
      setFillViewport(width > 0 && height > 0 && width / height <= 0.75);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const pageParam = params.get("page");
      if (pageParam) {
        const pageNum = parseInt(pageParam, 10);
        if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= 604) {
          setPage(pageNum);
        }
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const handlePageChange = useCallback((newPage: number) => {
    setPage(newPage);
    const params = new URLSearchParams(window.location.search);
    params.set("page", newPage.toString());
    const newUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.pushState({}, "", newUrl);
  }, []);

  // Warm the neighbouring pages so a flip paints from cache.
  useEffect(() => {
    if (page < 604) void prefetchPage(mushafLayout, page + 1);
    if (page > 1) void prefetchPage(mushafLayout, page - 1);
  }, [page, mushafLayout]);

  const handleWordClick = useCallback((word: WordClickedData) => {
    setLastWordEvent(
      `${word.charType} · ${word.surahNumber}:${word.ayahNumber} #${word.position}`,
    );
    if (controlledSelection) {
      setSelectedWordId(word.id);
    }
    if (word.charType === "end") {
      const verseKey = `${word.surahNumber}:${word.ayahNumber}`;
      const verseTafseer = quranWords[verseKey] as VerseTafseer | undefined;
      if (verseTafseer) {
        setSelectedTafseer({
          tafseer: verseTafseer.tafseer,
          verse: verseTafseer.verse,
          surah: verseTafseer.surah,
        });
        setHighlightedVerse({
          surah: word.surahNumber!,
          verse: word.ayahNumber!,
        });
      }
      return;
    }

    if (word.charType === "word") {
      if (!controlledSelection) {
        setHighlightedWords((prev) => [
          ...prev,
          {
            surah: word.surahNumber,
            verse: word.ayahNumber,
            position: word.position,
          },
        ]);
      }
      const wordKey = `${word.surahNumber}:${word.ayahNumber}:${word.position}`;
      const wordTafseer = quranWords[wordKey] as WordTafseer | undefined;
      if (wordTafseer) {
        setSelectedTafseer({
          tafseer: wordTafseer.tafseer,
          verse: wordTafseer.verse,
          surah: wordTafseer.surah,
          position: word.position,
          // The dataset's `text` is a mark-stripped key, and stripping marks
          // also drops U+0670 superscript alef ("معدودت"). Show the word the
          // page actually renders instead.
          text: word.text || wordTafseer.text,
        });
      }
      return;
    }
  }, [quranWords, controlledSelection]);

  const closeTafseerDialog = useCallback(() => {
    setSelectedTafseer(null);
    if (controlledSelection) setSelectedWordId(null);
  }, [controlledSelection]);

  const clearSelection = useCallback(() => {
    // Switching to controlled null is the portable way to clear a selection
    // the view may have made internally.
    setControlledSelection(true);
    setSelectedWordId(null);
    setHighlightedWords([]);
    setHighlightedVerse(null);
    setLastWordEvent("");
  }, []);

  const handleLoad = useCallback(() => {}, []);

  const toggleMobileMenu = useCallback(() => {
    setIsMobileMenuOpen((prev) => !prev);
  }, []);

  const closeMobileMenu = useCallback(() => {
    setIsMobileMenuOpen(false);
  }, []);

  return (
    <div className={`app ${theme}`}>
      <header className={`header ${theme}`} dir="rtl" lang="ar">
        <div className="header-content">
          <div className="header-left">
            <span className="brand-mark" aria-hidden="true" />
            <div className="brand-text">
              <h1 className={`title ${theme}`} lang="ar">
                عارض القرآن
              </h1>
              <p className="brand-sub">
                {MUSHAF_OPTIONS.length} روايات (من مجمع الملك فهد)
              </p>
            </div>
          </div>

          {isMobile ? (
            <>
              <button
                className={`mobile-menu-btn ${theme}`}
                onClick={toggleMobileMenu}
                aria-label="القائمة"
              >
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {isMobileMenuOpen ? (
                    <path d="M18 6L6 18M6 6l12 12" />
                  ) : (
                    <>
                      <path d="M3 12h18M3 6h18M3 18h18" />
                    </>
                  )}
                </svg>
              </button>
            </>
          ) : (
            <div className="controls">
              <label className="field"><span className="field-label">الطبعة</span><select
                dir="auto"
                value={mushafLayout}
                onChange={(e) => {
                  setMushafLayout(e.target.value as MushafLayout);
                  setFontVariant(undefined);
                }}
                className={`select ${theme}`}
              >
                {MUSHAF_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select></label>
              <label className="field"><span className="field-label">الخط</span><select
                dir="ltr"
                value={selectedVariant ?? ""}
                onChange={(e) => setFontVariant(e.target.value)}
                className={`select ${theme}`}
                title="خط نص الكلمات"
              >
                {fontOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select></label>
              <label className="field"><span className="field-label">الزخرفة</span><select
                dir="auto"
                value={ornamentStyle}
                onChange={(e) =>
                  setOrnamentStyle(e.target.value as OrnamentChoice)
                }
                className={`select ${theme}`}
                title="مجموعة الزخارف"
              >
                <option value="auto">مطابق للتخطيط</option>
                <option value="none">دون</option>
                {listOrnamentStyles().map((style) => (
                  <option key={style.id} value={style.id}>
                    {ORNAMENT_LABELS[style.id] ?? style.label}
                  </option>
                ))}
              </select></label>
              <label className="field"><span className="field-label">الأرقام</span><select
                dir="auto"
                value={numberingSystem}
                onChange={(e) =>
                  setNumberingSystem(e.target.value as NumberingSystem)
                }
                className={`select ${theme}`}
                title="أرقام الآيات"
              >
                {NUMBER_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select></label>
              <button
                onClick={() =>
                  setTheme((prev) => (prev === "light" ? "dark" : "light"))
                }
                className={`theme-btn ${theme}`}
                title={
                  theme === "light"
                    ? "التبديل إلى الوضع الداكن"
                    : "التبديل إلى الوضع الفاتح"
                }
              >
                {theme === "light" ? (
                  <svg
                    className="icon"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#1a1a2e"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                  </svg>
                ) : (
                  <svg
                    className="icon"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#6366f1"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="5" />
                    <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
                  </svg>
                )}
              </button>
            </div>
          )}
        </div>

        {isMobile && isMobileMenuOpen && (
          <div className="mobile-menu">
            <div className="mobile-controls">
              <label className="field"><span className="field-label">الطبعة</span><select
                dir="auto"
                value={mushafLayout}
                onChange={(e) => {
                  setMushafLayout(e.target.value as MushafLayout);
                  setFontVariant(undefined);
                  closeMobileMenu();
                }}
                className={`select ${theme}`}
              >
                {MUSHAF_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select></label>
              <label className="field"><span className="field-label">الخط</span><select
                dir="ltr"
                value={selectedVariant ?? ""}
                onChange={(e) => {
                  setFontVariant(e.target.value);
                  closeMobileMenu();
                }}
                className={`select ${theme}`}
                title="خط نص الكلمات"
              >
                {fontOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select></label>
              <label className="field"><span className="field-label">الزخرفة</span><select
                dir="auto"
                value={ornamentStyle}
                onChange={(e) => {
                  setOrnamentStyle(e.target.value as OrnamentChoice);
                  closeMobileMenu();
                }}
                className={`select ${theme}`}
                title="مجموعة الزخارف"
              >
                <option value="auto">مطابق للتخطيط</option>
                <option value="none">دون</option>
                {listOrnamentStyles().map((style) => (
                  <option key={style.id} value={style.id}>
                    {ORNAMENT_LABELS[style.id] ?? style.label}
                  </option>
                ))}
              </select></label>
              <label className="field"><span className="field-label">الأرقام</span><select
                dir="auto"
                value={numberingSystem}
                onChange={(e) => {
                  setNumberingSystem(e.target.value as NumberingSystem);
                  closeMobileMenu();
                }}
                className={`select ${theme}`}
                title="أرقام الآيات"
              >
                {NUMBER_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select></label>
              <button
                onClick={() => {
                  setTheme((prev) => (prev === "light" ? "dark" : "light"));
                  closeMobileMenu();
                }}
                className={`theme-btn ${theme}`}
                title={
                  theme === "light"
                    ? "التبديل إلى الوضع الداكن"
                    : "التبديل إلى الوضع الفاتح"
                }
              >
                {theme === "light" ? (
                  <svg
                    className="icon"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#1a1a2e"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                  </svg>
                ) : (
                  <svg
                    className="icon"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#6366f1"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="5" />
                    <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
                  </svg>
                )}
              </button>
            </div>
          </div>
        )}
      </header>

      <details
        className={`lab-panel ${theme}`}
        open={labOpen}
        onToggle={(event) => setLabOpen(event.currentTarget.open)}
      >
        <summary className="lab-summary">
          أدوات اختبار الميزات الجديدة: الأحكام، خط اسم السورة، المقياس، التحديد المحكوم، الضغط المطوّل
        </summary>
        <div className="lab-body" dir="rtl">
          <label className="lab-check">
            <input
              type="checkbox"
              checked={ahkam}
              onChange={(event) => setAhkam(event.target.checked)}
            />
            تلوين الأحكام
          </label>
          <label className="lab-field">
            <span>خط اسم السورة</span>
            <select
              className={`lab-select ${theme}`}
              value={surahNameFont}
              onChange={(event) =>
                setSurahNameFont(event.target.value as SurahNameFontId)
              }
            >
              {HEADER_FONT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lab-field">
            <span>الحشو الرأسي</span>
            <select
              className={`lab-select ${theme}`}
              value={verticalPadding}
              onChange={(event) => setVerticalPadding(event.target.value)}
            >
              {PADDING_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lab-field">
            <span>مقياس الرسم</span>
            <select
              className={`lab-select ${theme}`}
              value={fitScaleOption}
              onChange={(event) => setFitScaleOption(event.target.value)}
            >
              {SCALE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <span className="lab-readout">
            المقاس: {measuredFitScale !== null ? measuredFitScale.toFixed(3) : "—"}
          </span>
          <label className="lab-check">
            <input
              type="checkbox"
              checked={controlledSelection}
              onChange={(event) => setControlledSelection(event.target.checked)}
            />
            تحديد محكوم (selectedWordId)
          </label>
          <span className="lab-readout">
            المحدد: {controlledSelection ? String(selectedWordId) : "تلقائي"}
          </span>
          <button type="button" className="lab-button" onClick={clearSelection}>
            إلغاء التحديد
          </button>
          <label className="lab-field">
            <span>الخلفية</span>
            <input
              type="color"
              className="lab-color"
              value={customBackground || "#fafafa"}
              onChange={(event) => setCustomBackground(event.target.value)}
              aria-label="لون الخلفية"
            />
          </label>
          {customBackground ? (
            <button
              type="button"
              className="lab-button lab-button-quiet"
              onClick={() => setCustomBackground("")}
            >
              خلفية افتراضية
            </button>
          ) : null}
          <span className="lab-readout">
            آخر حدث: {lastWordEvent || "—"} · اضغط مطولًا (500ms) لعرض التفسير
          </span>
        </div>
      </details>

      <div className="viewer-container" ref={viewerRef}>
        {/* width, default to full container width 
            height, default to 70% of width (to maintain typical mushaf aspect ratio)        
        */}
        <OpenQuranView
          page={page}
          theme={theme}
          // Tall/narrow boxes (phones) fill, the way a phone mushaf app does.
          // Wider boxes keep the print ratio and centre the page instead of
          // stretching the words apart.
          ratio={fillViewport ? false : undefined}
          fit={fillViewport ? "width" : "height"}
          mushafLayout={mushafLayout}
          ornamentStyle={ornamentStyle}
          numberingSystem={numberingSystem}
          fontVariant={fontVariant}
          surahNameFont={surahNameFont}
          ahkam={ahkam}
          verticalPadding={Number(verticalPadding)}
          backgroundColor={customBackground || undefined}
          fitScaleOverride={
            fitScaleOption === "auto" ? undefined : Number(fitScaleOption)
          }
          onFitScale={setMeasuredFitScale}
          selectedWordId={controlledSelection ? selectedWordId : undefined}
          onPageChange={handlePageChange}
          onWordClick={handleWordClick}
          onWordLongPress={handleWordClick}
          onLoad={handleLoad}
          navigationControls
          highlightedVerse={highlightedVerse || undefined}
          highlightedWords={highlightedWords}
        />
      </div>

      <TafseerDialog
        selectedTafseer={selectedTafseer}
        theme={theme}
        fontFamily={textFontStack}
        onClose={closeTafseerDialog}
      />
    </div>
  );
}

export default App;
