import { useState, useCallback, useEffect, useRef } from "react";
import { OpenQuranView, prefetchPage } from "open-quran-view/view";
import {
  defaultFontVariant,
  getTextFontStack,
  listFontVariants,
  listOrnamentStyles,
} from "open-quran-view/core";
import type {
  HiddenInput,
  MaskStyle,
  MushafLayout,
  NumberingSystem,
  OrnamentChoice,
  PageLayout,
  SurahNameFontId,
  VerseRangeHighlight,
  VerseRef,
  WordClickedData,
  WordLocation,
} from "open-quran-view/view/react";
import type {
  WordMap,
  WordTafseer,
  VerseTafseer,
  SelectedTafseer,
} from "./types/tafseer";
import { TafseerDialog } from "./components/TafseerDialog";
import {
  MUSHAF_OPTIONS,
  NUMBER_OPTIONS,
  PADDING_OPTIONS,
  PlaygroundControls,
  SCALE_OPTIONS,
  type PlaygroundControlsProps,
} from "./PlaygroundControls";
import "./App.css";

// `auto` follows the reader's locale. The explicit systems stay visible even
// when one matches the system today: a saved choice must always have an item,
// and forcing Latin on an Arabic system (or the reverse) is a real choice.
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
  const [pageVerses, setPageVerses] = useState<VerseRef[]>([]);
  const [rangeHighlight, setRangeHighlight] = useState<"off" | "page" | "first3">("off");
  const [hideMode, setHideMode] = useState<"off" | "page" | "bottom-half" | "first3">("off");
  const [maskStyle, setMaskStyle] = useState<MaskStyle>("underline");
  const [hideAyahMarkers, setHideAyahMarkers] = useState(false);
  const [revealedWords, setRevealedWords] = useState<WordLocation[]>([]);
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
    setRevealedWords([]);
    const params = new URLSearchParams(window.location.search);
    params.set("page", newPage.toString());
    const newUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.pushState({}, "", newUrl);
  }, []);

  const firstThreeRange =
    pageVerses.length > 0
      ? {
          from: pageVerses[0],
          to: pageVerses[Math.min(2, pageVerses.length - 1)],
        }
      : null;

  const highlightedVerseRange: VerseRangeHighlight | null =
    rangeHighlight === "page"
      ? "page"
      : rangeHighlight === "first3"
        ? firstThreeRange
        : null;

  const hidden: HiddenInput =
    hideMode === "page"
      ? "page"
      : hideMode === "bottom-half"
        ? { lines: [8, 15] }
        : hideMode === "first3"
          ? firstThreeRange
          : undefined;

  // Warm the neighbouring pages so a flip paints from cache.
  useEffect(() => {
    if (page < 604) void prefetchPage(mushafLayout, page + 1);
    if (page > 1) void prefetchPage(mushafLayout, page - 1);
  }, [page, mushafLayout]);

  const handleWordClick = useCallback((word: WordClickedData) => {
    setLastWordEvent(
      `${word.charType} · ${word.surahNumber}:${word.ayahNumber} #${word.position}`,
    );
    if (hideMode !== "off") {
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
      return;
    }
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
  }, [quranWords, controlledSelection, hideMode]);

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
    setRangeHighlight("off");
    setHideMode("off");
    setRevealedWords([]);
    setLastWordEvent("");
  }, []);

  const handleLoad = useCallback((layout: PageLayout) => {
    const seen = new Set<string>();
    const out: VerseRef[] = [];
    for (const line of layout.lines) {
      if (line.lineType !== "text") continue;
      for (const word of line.words) {
        if (word.verse <= 0) continue;
        const key = `${word.surah}:${word.verse}`;
        if (!seen.has(key)) {
          seen.add(key);
          out.push({ surah: word.surah, verse: word.verse });
        }
      }
    }
    setPageVerses(out);
  }, []);

  const toggleMobileMenu = useCallback(() => {
    setIsMobileMenuOpen((prev) => !prev);
  }, []);

  const closeMobileMenu = useCallback(() => {
    setIsMobileMenuOpen(false);
  }, []);

  const controlsProps: PlaygroundControlsProps = {
    theme,
    mushafLayout,
    setMushafLayout,
    fontVariant,
    setFontVariant,
    selectedVariant,
    fontOptions,
    ornamentStyle,
    setOrnamentStyle,
    numberingSystem,
    setNumberingSystem,
    ahkam,
    setAhkam,
    surahNameFont,
    setSurahNameFont,
    verticalPadding,
    setVerticalPadding,
    fitScaleOption,
    setFitScaleOption,
    measuredFitScale,
    controlledSelection,
    setControlledSelection,
    selectedWordId,
    clearSelection,
    customBackground,
    setCustomBackground,
    lastWordEvent,
    rangeHighlight,
    setRangeHighlight,
    hideMode,
    setHideMode: (value) => {
      setHideMode(value);
      setRevealedWords([]);
    },
    maskStyle,
    setMaskStyle,
    hideAyahMarkers,
    setHideAyahMarkers,
    resetReveals: () => setRevealedWords([]),
    themeToggle: () =>
      setTheme((prev) => (prev === "light" ? "dark" : "light")),
  };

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
              <PlaygroundControls {...controlsProps} />
            </div>
          )}
        </div>

        {isMobile && isMobileMenuOpen && (
          <div className="mobile-menu">
            <div className="mobile-controls">
              <PlaygroundControls {...controlsProps} onAfterChange={closeMobileMenu} />
            </div>
          </div>
        )}
      </header>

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
          highlightedVerseRange={highlightedVerseRange}
          highlightedWords={highlightedWords}
          hidden={hidden}
          revealedWords={revealedWords}
          maskStyle={maskStyle}
          hideAyahMarkers={hideAyahMarkers}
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
