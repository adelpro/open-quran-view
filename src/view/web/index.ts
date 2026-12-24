import {
  formatVerseNumber,
  getAyahMarker,
  getBismillahWords,
  findVerseRuns,
  getSurahHeader,
  isWordHighlighted as wordIsHighlighted,
  loadPage,
  loadFont,
  loadSurahs,
  loadSurahNameFont,
  loadAyatMarkerFont,
  baseFontSizeForLineHeight,
  createLayoutCalculator,
  getCachedPage,
  pageFitScale,
  type FitLine,
  type FitWord,
  type MushafLayout,
  type NumberingSystem,
  type OrnamentAsset,
  type OrnamentChoice,
  type PageLayout,
  type Surah,
  type Word,
  type WordClickedData,
  type WordLocation,
} from "../../core";
import { wordSegments } from "../../core/word-tajweed";
import { fitSurahName } from "../shared/surah-name-fit";
import { createLongPressDetector } from "../shared/long-press";

export { prefetchPage } from "../../core";
import {
  getLayout,
  getOrnamentStyle,
  getTextFontStack,
  resolveSurahName,
  usesGlobalFont,
  type OrnamentStyle,
  type SurahNameFontId,
} from "../../registry";

/** Printed mushaf proportion (Al-Madinah standard edition, ~14x20 cm). */
const MUSHAF_RATIO = 0.7;

function parseNonNegativeNumber(value: string | null): number | undefined {
  if (value === null || value.trim() === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

function parseSurahNameFont(value: string | null): SurahNameFontId | undefined {
  return value === "v4" || value === "v2" || value === "qul" ? value : undefined;
}

/**
 * How the page fills the element: `height` and `width` keep the printed
 * mushaf ratio and centre the page in the element; `fill` uses the whole
 * element box, so a phone gets an edge-to-edge page like a native mushaf app.
 */
type FitMode = "height" | "width" | "fill";

const STYLES = `
  :host {
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
    overflow: hidden;
    font-family: system-ui, -apple-system, sans-serif;
    direction: rtl;
  }

  .quran-viewer {
    width: 100%;
    height: 100%;
    position: relative;
  }

  .quran-loading {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    color: inherit;
  }

  .quran-content {
    width: 100%;
    height: 100%;
    position: relative;
  }

  .quran-line {
    position: absolute;
    left: 0;
    right: 0;
    display: flex;
    align-items: center;
    padding: 2px;
  }

  .quran-line-content {
    display: flex;
    flex-direction: row;
    align-items: center;
    width: 100%;
    gap: 4px;
  }

  .quran-surah-name {
    font-weight: bold;
    font-family: "SurahNameFont", system-ui, -apple-system, sans-serif !important;
    text-align: center;
    width: 100%;
    box-sizing: border-box;
    padding-inline: 12px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .quran-word {
    cursor: pointer;
    padding: 2px 4px;
    border-radius: 4px;
    transition: background 0.2s;
    font-size: 24px;
    /* Inline, not flex: flex children get their own text-shaping context,
       which breaks Arabic joining once a word is split into ahkam runs. */
    display: inline-block;
    vertical-align: middle;
    flex-shrink: 0;
  }

  .quran-word.ayah-end {
    padding: 0px;
    min-width: auto;
    width: auto;
  }

  .quran-nav {
    position: absolute;
    bottom: 20px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    gap: 12px;
    align-items: center;
    padding: 12px;
    border-radius: 50px;
    backdrop-filter: blur(10px);
  }

  .quran-nav button {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 18px;
    transition: all 0.2s ease;
    font-family: system-ui, -apple-system, sans-serif;
    background: transparent;
  }

  .quran-nav button:disabled {
    opacity: 0.3;
    cursor: not-allowed;
  }

  .quran-nav button:not(:disabled):hover {
    background: rgba(255,255,255,0.1);
  }

  .quran-page-display {
    background: transparent;
    border: none;
    font-size: 14px;
    cursor: pointer;
    padding: 6px 12px;
    border-radius: 8px;
    transition: all 0.2s ease;
    font-family: system-ui, -apple-system, sans-serif;
    font-weight: 500;
  }

  .quran-page-display:hover {
    background: rgba(255,255,255,0.05);
  }

  .quran-nav input {
    width: 60px;
    height: 32px;
    text-align: center;
    border-radius: 8px;
    font-size: 14px;
    outline: none;
    font-family: system-ui, -apple-system, sans-serif;
  }

  .quran-highlight-segment {
    position: absolute;
    height: calc(100% - 4px);
    top: 2px;
    z-index: 0;
    pointer-events: none;
    transition: all 0.2s ease;
  }
`;

const TEMPLATE = document.createElement("template");
TEMPLATE.innerHTML = `
  <style>${STYLES}</style>
  <div class="quran-viewer">
    <div class="quran-loading">جاري التحميل...</div>
    <div class="quran-content"></div>
    <div class="quran-nav" style="display: none;">
      <button class="quran-prev" title="السابق">❮</button>
      <button class="quran-page-display"></button>
      <input type="number" class="quran-page-input" min="1" style="display: none;" />
      <button class="quran-next" title="التالي">❯</button>
    </div>
  </div>
`;

export interface OpenQuranViewProps {
  page?: string;
  mushafLayout?: MushafLayout;
  width?: string;
  height?: string;
  theme?: "light" | "dark";
  /** Text face id; see `listFontVariants(layout)`. */
  fontVariant?: string;
  /**
   * How the page fills the element when `width`/`height` are absent:
   * `height` (default) and `width` keep the printed mushaf ratio and centre
   * the page, `fill` uses the whole element box (full-screen phone layout).
   */
  fit?: FitMode;
  ahkam?: string;
  selectedWordId?: string;
  surahNameFont?: string;
  verticalPadding?: string;
  backgroundColor?: string;
  fitScaleOverride?: string;
}

export class OpenQuranView extends HTMLElement {
  private layout: MushafLayout = "hafs-tanzil-unicode";
  private fontVariant: string | undefined;
  private calculator: ReturnType<typeof createLayoutCalculator> | null = null;
  private currentPage: number = 1;
  private totalPages: number = 604;
  private container: HTMLElement;
  private content: HTMLElement;
  private loading: HTMLElement;
  private nav: HTMLElement;
  private pageInput: HTMLInputElement;
  private pageDisplay: HTMLButtonElement;
  private prevBtn: HTMLButtonElement;
  private nextBtn: HTMLButtonElement;
  private fontLoaded: boolean = false;
  private fontFaceSheet: HTMLStyleElement | null = null;
  private showingInput: boolean = false;
  private bismillahWords: Word[] = [];
  private highlightedWords: WordLocation[] = [];
  private highlightedVerse: { surah: number; verse: number } | null = null;
  private wordHighlightColor: string = "rgba(255, 215, 0, 0.5)";
  private verseHighlightColor: string = "rgba(135, 206, 250, 0.25)";
  private showNavigation: boolean = false;
  private ahkam: boolean = true;
  private controlledSelectedWordId: number | null | undefined = undefined;
  private uncontrolledSelectedWordId: number | null = null;
  private ornamentStyle: OrnamentChoice = "auto";
  private numberingSystem: NumberingSystem = "auto";
  private surahs: Surah[] = [];
  private fit: FitMode = "height";
  private surahNameFont: SurahNameFontId | undefined;
  private verticalPadding: number | undefined;
  private backgroundColor: string | undefined;
  private fitScaleOverride: number | undefined;
  private baseFontSize: number = 24;
  private measuredFitScale: number = 1;
  private measuredFitScaleValid: boolean = false;
  private resizeObserver: ResizeObserver | null = null;

  static get observedAttributes(): string[] {
    return [
      "page",
      "mushaf-layout",
      "width",
      "height",
      "theme",
      "highlighted-words",
      "highlighted-verse",
      "word-highlight-color",
      "verse-highlight-color",
      "navigation-controls",
      "ornament-style",
      "numbering-system",
      "font-variant",
      "fit",
      "ahkam",
      "selected-word-id",
      "surah-name-font",
      "vertical-padding",
      "background-color",
      "fit-scale-override",
    ];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot?.appendChild(TEMPLATE.content.cloneNode(true));

    this.container = this.shadowRoot!.querySelector(".quran-viewer")!;
    this.content = this.shadowRoot!.querySelector(".quran-content")!;
    this.loading = this.shadowRoot!.querySelector(".quran-loading")!;
    this.nav = this.shadowRoot!.querySelector(".quran-nav")!;
    this.pageInput = this.shadowRoot!.querySelector(".quran-page-input")!;
    this.pageDisplay = this.shadowRoot!.querySelector(".quran-page-display")!;
    this.prevBtn = this.shadowRoot!.querySelector(".quran-prev")!;
    this.nextBtn = this.shadowRoot!.querySelector(".quran-next")!;

    this.bindEvents();
  }

  connectedCallback(): void {
    this.observeResize();
    window.addEventListener("keydown", this.handleGlobalKeyDown);
    this.initialize();
  }

  disconnectedCallback(): void {
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.calculator = null;
    window.removeEventListener("keydown", this.handleGlobalKeyDown);
  }

  private handleGlobalKeyDown = (event: KeyboardEvent): void => {
    const isFormControl = (node: EventTarget | null): boolean =>
      node instanceof HTMLElement &&
      (node.tagName === "INPUT" ||
        node.tagName === "TEXTAREA" ||
        node.tagName === "SELECT" ||
        node.isContentEditable);
    const path = event.composedPath?.() ?? [];
    if (isFormControl(event.target) || path.some(isFormControl)) return;
    if (event.key === "ArrowLeft") this.goToPage(this.currentPage + 1);
    else if (event.key === "ArrowRight") this.goToPage(this.currentPage - 1);
  };

  attributeChangedCallback(
    name: string,
    oldValue: string,
    newValue: string,
  ): void {
    if (oldValue === newValue) return;

    switch (name) {
      case "page":
        this.currentPage = parseInt(newValue, 10) || 1;
        this.loadFontForPage(this.layout, this.currentPage).then(() => {
          this.renderPage();
        });
        break;
      case "mushaf-layout":
      case "width":
      case "height":
      case "theme":
        this.initialize();
        break;
      case "highlighted-words":
        try {
          this.highlightedWords = JSON.parse(newValue) || [];
          this.applyHighlights();
        } catch (e) {
          console.error("Failed to parse highlighted-words:", e);
        }
        break;
      case "highlighted-verse":
        try {
          this.highlightedVerse = JSON.parse(newValue) || null;
          this.applyHighlights();
        } catch (e) {
          console.error("Failed to parse highlighted-verse:", e);
        }
        break;
      case "word-highlight-color":
        this.wordHighlightColor = newValue || "rgba(255, 215, 0, 0.5)";
        this.applyHighlights();
        break;
      case "verse-highlight-color":
        this.verseHighlightColor = newValue || "rgba(135, 206, 250, 0.25)";
        this.applyHighlights();
        break;
      case "navigation-controls":
        this.showNavigation = newValue === "true";
        this.nav.style.display = this.showNavigation ? "flex" : "none";
        break;
      case "ornament-style":
        this.ornamentStyle = (newValue as OrnamentChoice) || "auto";
        this.renderPage();
        break;
      case "numbering-system":
        this.numberingSystem = (newValue as NumberingSystem) || "auto";
        this.renderPage();
        break;
      case "font-variant":
      case "fit":
        this.initialize();
        break;
      case "ahkam":
        this.ahkam = newValue !== "false";
        this.renderPage();
        break;
      case "selected-word-id":
        this.controlledSelectedWordId = this.readControlledSelectedWordId();
        this.applyHighlights();
        break;
      case "surah-name-font":
      case "vertical-padding":
        this.initialize();
        break;
      case "background-color":
        this.backgroundColor = newValue || undefined;
        this.updateTheme(
          (this.getAttribute("theme") || "light") as "light" | "dark",
        );
        break;
      case "fit-scale-override":
        this.fitScaleOverride = parseNonNegativeNumber(newValue);
        this.applyWordFontSize();
        break;
    }
  }

  private bindEvents(): void {
    this.prevBtn.addEventListener("click", () =>
      this.goToPage(this.currentPage - 1),
    );
    this.nextBtn.addEventListener("click", () =>
      this.goToPage(this.currentPage + 1),
    );

    this.pageDisplay.addEventListener("click", () => {
      this.showingInput = true;
      this.pageDisplay.style.display = "none";
      this.pageInput.style.display = "block";
      this.pageInput.value = String(this.currentPage);
      this.pageInput.focus();
    });

    this.pageInput.addEventListener("blur", () => {
      setTimeout(() => {
        this.showingInput = false;
        this.pageInput.style.display = "none";
        this.pageDisplay.style.display = "block";
      }, 200);
    });

    this.pageInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        const page = parseInt(this.pageInput.value, 10);
        if (page >= 1 && page <= this.totalPages) {
          this.goToPage(page);
        }
        this.pageInput.blur();
      }
    });
  }

  private async initialize(): Promise<void> {
    const prevLayout = this.layout;
    const prevVariant = this.fontVariant;
    const prevSurahNameFont = this.surahNameFont;
    const widthAttr = this.getAttribute("width");
    const heightAttr = this.getAttribute("height");
    const theme = (this.getAttribute("theme") || "light") as "light" | "dark";
    const mushafLayout = this.getAttribute(
      "mushaf-layout",
    ) as MushafLayout | null;
    this.layout = mushafLayout || "hafs-tanzil-unicode";
    this.fontVariant = this.getAttribute("font-variant") || undefined;
    this.ornamentStyle =
      (this.getAttribute("ornament-style") as OrnamentChoice) || this.ornamentStyle;
    this.numberingSystem =
      (this.getAttribute("numbering-system") as NumberingSystem) ||
      this.numberingSystem;
    this.ahkam = this.getAttribute("ahkam") !== "false";
    this.controlledSelectedWordId = this.readControlledSelectedWordId();
    this.surahNameFont = parseSurahNameFont(this.getAttribute("surah-name-font"));
    this.verticalPadding = parseNonNegativeNumber(
      this.getAttribute("vertical-padding"),
    );
    this.backgroundColor = this.getAttribute("background-color") || undefined;
    this.fitScaleOverride = parseNonNegativeNumber(
      this.getAttribute("fit-scale-override"),
    );

    // Reset the font sheet when the layout or the requested face changes, so
    // the next load registers the new family and re-injects the stack.
    if (
      prevLayout !== this.layout ||
      prevVariant !== this.fontVariant ||
      prevSurahNameFont !== this.surahNameFont
    ) {
      if (this.fontFaceSheet) {
        this.fontFaceSheet.remove();
        this.fontFaceSheet = null;
      }
      this.fontLoaded = false;
    }

    const fitAttr = this.getAttribute("fit");
    this.fit = fitAttr === "fill" || fitAttr === "width" ? fitAttr : "height";

    this.applyPageSize(this.pageSize(widthAttr, heightAttr));

    this.updateTheme(theme);

    await this.loadFont();

    this.surahs = await loadSurahs().catch(() => [] as Surah[]);
    this.bismillahWords = await getBismillahWords(this.layout);

    try {
      this.updatePageDisplay();
      this.nav.style.display = this.showNavigation ? "flex" : "none";
      this.renderPage();
    } catch (error) {
      this.loading.textContent = "فشل في تحميل البيانات";
      console.error("Failed to initialize:", error);
    }
  }

  /**
   * One observer for the element's life. It reads the attributes on each
   * callback instead of a closure, so overlapping async re-initialises cannot
   * resurrect a stale size.
   */
  private observeResize(): void {
    if (this.resizeObserver) return;
    this.resizeObserver = new ResizeObserver(() => {
      if (this.clientHeight <= 0) return;
      this.applyPageSize(
        this.pageSize(
          this.getAttribute("width"),
          this.getAttribute("height"),
        ),
      );
      this.renderPage();
    });
    this.resizeObserver.observe(this);
  }

  /**
   * The page box to lay out. An explicit width/height is used as-is, the way
   * the attributes always behaved; otherwise the element's CSS box decides.
   */
  private pageSize(
    widthAttr: string | null,
    heightAttr: string | null,
    boxWidth = this.clientWidth,
    boxHeight = this.clientHeight,
  ): { pageWidth: number; pageHeight: number } {
    const width = widthAttr ? parseInt(widthAttr, 10) : 0;
    const height = heightAttr ? parseInt(heightAttr, 10) : 0;

    if (widthAttr && heightAttr) {
      return { pageWidth: width, pageHeight: height };
    }
    if (widthAttr) {
      return { pageWidth: width, pageHeight: width / MUSHAF_RATIO };
    }
    if (heightAttr) {
      return { pageWidth: height * MUSHAF_RATIO, pageHeight: height };
    }

    const availableWidth = boxWidth || 600;
    const availableHeight = boxHeight || 850;

    if (this.fit === "fill") {
      return { pageWidth: availableWidth, pageHeight: availableHeight };
    }

    if (this.fit === "width") {
      const widthFitHeight = availableWidth / MUSHAF_RATIO;
      return widthFitHeight <= availableHeight
        ? { pageWidth: availableWidth, pageHeight: widthFitHeight }
        : {
            pageWidth: availableHeight * MUSHAF_RATIO,
            pageHeight: availableHeight,
          };
    }

    const heightFitWidth = availableHeight * MUSHAF_RATIO;
    return heightFitWidth <= availableWidth
      ? { pageWidth: heightFitWidth, pageHeight: availableHeight }
      : { pageWidth: availableWidth, pageHeight: availableWidth / MUSHAF_RATIO };
  }

  /** Set the page box and the calculator that lays the text out in it. */
  private applyPageSize(page: {
    pageWidth: number;
    pageHeight: number;
  }): void {
    this.container.style.width = `${page.pageWidth}px`;
    this.container.style.height = `${page.pageHeight}px`;
    this.calculator = createLayoutCalculator({
      ...page,
      verticalPadding: this.verticalPadding,
    });
  }

  /** The CSS stack word text should use for the current layout and face. */
  private get textStack(): string {
    return getTextFontStack(this.layout, this.fontVariant);
  }

  private async loadFont(): Promise<void> {
    if (this.fontLoaded) return;

    await loadFont(this.layout, this.currentPage, this.fontVariant);
    await loadSurahNameFont(this.surahNameFont);
    if (getLayout(this.layout)?.fonts.ayah) {
      await loadAyatMarkerFont(this.layout);
    }

    this.fontFaceSheet = document.createElement("style");
    if (usesGlobalFont(this.layout)) {
      // One global face draws the words; SurahNameFont draws the headers.
      const textStack = this.textStack;
      this.fontFaceSheet.textContent = `
        .quran-word {
          font-family: ${textStack} !important;
        }
        .quran-word.ayah-end {
          font-family: ${textStack} !important;
        }
        .quran-surah-name {
          font-family: "SurahNameFont", system-ui, -apple-system, sans-serif !important;
        }
      `;
    } else {
      // For QCF layouts: use QuranFont for words, SurahNameFont for headers
      this.fontFaceSheet.textContent = `
        .quran-word {
          font-family: "QuranFont", system-ui, -apple-system, sans-serif !important;
        }
        .quran-surah-name {
          font-family: "SurahNameFont", system-ui, -apple-system, sans-serif !important;
        }
      `;
    }
    this.shadowRoot?.appendChild(this.fontFaceSheet);
    this.fontLoaded = true;
  }

  private async loadFontForPage(layout: MushafLayout, page: number): Promise<void> {
    await loadFont(layout, page);
  }

  private updateTheme(theme: "light" | "dark"): void {
    const bgColor = theme === "dark" ? "#1a1a2e" : "#fafafa";
    const textColor = theme === "dark" ? "#fff" : "#333";
    const navBg =
      theme === "dark" ? "rgba(26,26,46,0.85)" : "rgba(255,255,255,0.85)";
    const navBorder =
      theme === "dark" ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.05)";
    const navShadow =
      theme === "dark"
        ? "0 4px 20px rgba(0,0,0,0.5)"
        : "0 4px 20px rgba(0,0,0,0.1)";
    const buttonBorder =
      theme === "dark" ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.1)";
    const buttonColor = theme === "dark" ? "#fff" : "#2c3e50";
    const inputBg =
      theme === "dark" ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.9)";
    const inputBorder =
      theme === "dark" ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.2)";
    const inputColor = theme === "dark" ? "#fff" : "#2c3e50";
    const displayColor =
      theme === "dark" ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.6)";

    this.container.style.background = this.backgroundColor ?? bgColor;
    this.loading.style.color = textColor;

    this.nav.style.background = navBg;
    this.nav.style.border = `1px solid ${navBorder}`;
    this.nav.style.boxShadow = navShadow;

    this.prevBtn.style.border = `1px solid ${buttonBorder}`;
    this.prevBtn.style.color = buttonColor;
    this.nextBtn.style.border = `1px solid ${buttonBorder}`;
    this.nextBtn.style.color = buttonColor;

    this.pageDisplay.style.color = displayColor;

    this.pageInput.style.background = inputBg;
    this.pageInput.style.borderColor = inputBorder;
    this.pageInput.style.color = inputColor;
    this.pageInput.style.border = `1px solid ${inputBorder}`;
  }

  private updatePageDisplay(): void {
    this.pageDisplay.textContent = `${this.currentPage} / ${this.totalPages}`;
  }

  private async renderPage(): Promise<void> {
    if (!this.calculator) return;

    const cached = getCachedPage(this.layout, this.currentPage);
    this.showLoading(!cached);
    this.updatePageDisplay();
    this.prevBtn.disabled = this.currentPage <= 1;
    this.nextBtn.disabled = this.currentPage >= this.totalPages;

    try {
      const quranPage = cached ?? (await loadPage(this.layout, this.currentPage));
      if (!quranPage) {
        throw new Error("Page not found");
      }
      const pageLayout = this.calculator.calculatePageLayout(quranPage);
      await this.renderLayout(pageLayout);
      this.applyHighlights();
      this.showLoading(false);

      this.dispatchEvent(
        new CustomEvent("load", {
          detail: pageLayout,
          bubbles: false,
          composed: true,
        }),
      );
    } catch (error) {
      this.loading.textContent = "فشل في تحميل الصفحة";
      console.error("Failed to load page:", error);
    }
  }

  private ornamentStyleId(): OrnamentStyle | undefined {
    if (this.ornamentStyle === "none") return undefined;
    if (this.ornamentStyle === "auto") return getOrnamentStyle(this.layout);
    return this.ornamentStyle;
  }

  private ayahMarkerAsset(): OrnamentAsset | undefined {
    const style = this.ornamentStyleId();
    return style ? getAyahMarker(style) : undefined;
  }

  private surahHeaderAsset(): OrnamentAsset | undefined {
    const style = this.ornamentStyleId();
    return style ? getSurahHeader(style) : undefined;
  }

  private surahNameFor(surahNumber?: number): string {
    if (!surahNumber) return "";
    return this.surahs.find((surah) => surah.id === surahNumber)?.nameArabic ?? "";
  }

  private slotCss(
    asset: OrnamentAsset,
    inset: number,
    fontSize: number,
    color: string,
  ): string {
    const [viewWidth, viewHeight] = asset.viewBox;
    const [x, y, width, height] = asset.slot;
    const grow = (size: number) => size * (1 - inset * 2);
    return (
      `position:absolute;` +
      `left:${((x + width * inset) / viewWidth) * 100}%;` +
      `top:${((y + height * inset) / viewHeight) * 100}%;` +
      `width:${(grow(width) / viewWidth) * 100}%;` +
      `height:${(grow(height) / viewHeight) * 100}%;` +
      `display:flex;align-items:center;justify-content:center;` +
      `direction:rtl;color:${color};font-size:${fontSize}px;line-height:1;`
    );
  }

  private createAyahMarker(
    asset: OrnamentAsset,
    verse: number,
    height: number,
    color: string,
  ): HTMLElement {
    const [viewWidth, viewHeight] = asset.viewBox;
    const wrap = document.createElement("span");
    wrap.style.cssText =
      `position:relative;display:inline-block;` +
      `width:${height * (viewWidth / viewHeight)}px;height:${height}px;` +
      `flex-shrink:0;`;

    const image = document.createElement("img");
    image.src = asset.url;
    image.alt = "";
    image.decoding = "async";
    image.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;display:block;";

    const label = document.createElement("span");
    label.textContent = formatVerseNumber(verse, this.numberingSystem);
    const slotHeight = (asset.slot[3] / viewHeight) * height;
    label.style.cssText =
      this.slotCss(asset, 0.06, slotHeight * 0.78, color) +
      "font-family:inherit;";

    wrap.append(image, label);
    return wrap;
  }

  private createSurahHeader(
    asset: OrnamentAsset,
    surahNumber: number | undefined,
    height: number,
    color: string,
  ): HTMLElement {
    const [, viewHeight] = asset.viewBox;
    const wrap = document.createElement("span");
    wrap.style.cssText = `position:relative;display:block;width:100%;height:${height}px;`;

    const image = document.createElement("img");
    image.src = asset.url;
    image.alt = "";
    image.decoding = "async";
    image.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;display:block;";

    const label = document.createElement("span");
    label.dataset.surahLabel = "";
    const slotHeight = (asset.slot[3] / viewHeight) * height;
    label.style.cssText =
      this.slotCss(asset, 0.05, slotHeight * 0.62, color) +
      `font-family:${this.textStack};white-space:nowrap;`;

    const text = document.createElement("span");
    text.textContent = this.surahNameFor(surahNumber);
    text.style.cssText =
      "display:inline-block;line-height:1;white-space:nowrap;";
    label.appendChild(text);

    wrap.append(image, label);
    return wrap;
  }

  /** Centre each surah name's glyph ink inside its ornament slot. */
  private fitSurahLabels(): void {
    const labels = this.shadowRoot?.querySelectorAll<HTMLElement>(
      "[data-surah-label]",
    );
    if (!labels || labels.length === 0) return;
    const context = document.createElement("canvas").getContext("2d");
    if (!context) return;

    for (const label of labels) {
      const text = label.firstElementChild as HTMLElement | null;
      if (!text) continue;
      const box = label.getBoundingClientRect();
      if (box.width <= 0 || box.height <= 0) continue;
      const style = getComputedStyle(text);
      const reference = 100;
      context.font = `${reference}px ${style.fontFamily}`;
      const metrics = context.measureText(text.textContent ?? "");
      const ascent = metrics.actualBoundingBoxAscent ?? 0;
      const descent = metrics.actualBoundingBoxDescent ?? 0;
      const layout = fitSurahName(
        {
          width: metrics.width,
          ascent,
          descent,
          fontAscent: metrics.fontBoundingBoxAscent ?? ascent,
          fontDescent: metrics.fontBoundingBoxDescent ?? descent,
        },
        reference,
        { width: box.width, height: box.height },
        parseFloat(getComputedStyle(label).fontSize) || box.height * 0.69,
        {
          paddingX: box.width * 0.02,
          paddingY: box.height * 0.04,
        },
      );
      text.style.fontSize = `${layout.fontSize}px`;
      text.style.transform = `translateY(${layout.offsetY}px)`;
    }
  }

  private readControlledSelectedWordId(): number | null | undefined {
    if (!this.hasAttribute("selected-word-id")) return undefined;
    const raw = (this.getAttribute("selected-word-id") ?? "").trim().toLowerCase();
    if (raw === "" || raw === "null") return null;
    const value = Number(raw);
    return Number.isFinite(value) ? value : null;
  }

  private resolvedSelectedWordId(): number | null {
    return this.controlledSelectedWordId !== undefined
      ? this.controlledSelectedWordId
      : this.uncontrolledSelectedWordId;
  }

  private selectWord(wordId: number): void {
    if (this.controlledSelectedWordId === undefined) {
      this.uncontrolledSelectedWordId = wordId;
    }
    this.applyHighlights();
  }

  private wordClickedData(
    word: Word,
    surahNumber: number,
    ayahNumber: number,
  ): WordClickedData {
    return {
      id: word.id,
      surahNumber,
      ayahNumber,
      position: word.position,
      text: word.text,
      charType: word.charType,
    };
  }

  private attachWordActivation(wordEl: HTMLElement, payload: WordClickedData): void {
    wordEl.setAttribute("data-word-id", String(payload.id));
    wordEl.setAttribute("role", "button");
    wordEl.tabIndex = 0;
    wordEl.setAttribute("aria-pressed", "false");

    const onLongPress = () => {
      this.selectWord(payload.id);
      this.dispatchEvent(
        new CustomEvent("wordLongPress", {
          detail: payload,
          bubbles: false,
          composed: true,
        }),
      );
    };
    let detector = createLongPressDetector(onLongPress);
    wordEl.addEventListener("pointerdown", (event) => detector.start(event));
    wordEl.addEventListener("pointermove", (event) => detector.move(event));
    wordEl.addEventListener("pointerup", () => detector.end());
    wordEl.addEventListener("pointercancel", () => detector.end());
    wordEl.addEventListener("pointerleave", () => detector.end());
    const activate = () => {
      if (detector.didLongPress()) {
        detector.end();
        detector = createLongPressDetector(onLongPress);
        return;
      }
      this.selectWord(payload.id);
      this.dispatchEvent(
        new CustomEvent("wordClick", {
          detail: payload,
          bubbles: false,
          composed: true,
        }),
      );
    };
    wordEl.addEventListener("click", activate);
    wordEl.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        activate();
      }
    });
  }

  private async renderLayout(pageLayout: PageLayout): Promise<void> {
    this.content.innerHTML = "";
    const firstTextLine = pageLayout.lines.find(
      (line) => line.lineType === "text" && line.words.length > 0,
    );
    this.baseFontSize = baseFontSizeForLineHeight(
      firstTextLine?.height ?? pageLayout.metrics.lineHeight,
    );
    const ahkamPrecedence = getLayout(this.layout)?.ahkamPrecedence;

    const CENTERED_PAGES_HORIZONTAL_SET = new Set<number>([
      1, 2, 602, 603, 604,
    ]);

    for (const line of pageLayout.lines) {
      const isCenteredLine =
        line.isCentered || CENTERED_PAGES_HORIZONTAL_SET.has(this.currentPage);

      const lineEl = document.createElement("div");
      lineEl.className = "quran-line";
      lineEl.dataset.line = String(line.lineNumber);
      // Use dynamic line height if available, fallback to metrics
      const lineHeight = line.height || pageLayout.metrics.lineHeight;
      const top = line.y - lineHeight / 2;

      lineEl.style.cssText = `
        height: ${lineHeight}px;
        top: ${top}px;
        justify-content: ${isCenteredLine ? "center" : "flex-end"};
      `;

      const theme = (this.getAttribute("theme") || "light") as "light" | "dark";
      const surahColor = theme === "dark" ? "#fff" : "#2c3e50";
      const wordColor = theme === "dark" ? "#fff" : "#34495e";
      const hoverBg = theme === "dark" ? "#333" : "#e0e0e0";

      const highlightSegment = document.createElement("div");
      highlightSegment.className = "quran-highlight-segment";
      lineEl.appendChild(highlightSegment);

      if (line.lineType === "header") {
        const ornament = this.surahHeaderAsset();
        if (ornament) {
          lineEl.appendChild(
            this.createSurahHeader(
              ornament,
              line.surahNumber,
              lineHeight,
              surahColor,
            ),
          );
        } else {
          const headerFontSize = Math.min(42, Math.max(16, lineHeight - 10));
          const headerLineHeight = Math.max(12, lineHeight - 4);

          const surahEl = document.createElement("div");
          surahEl.className = "quran-surah-name";
          surahEl.style.cssText = `
            color: ${surahColor};
            border: 2px solid ${surahColor};
            height: ${lineHeight}px;
            line-height: ${headerLineHeight}px;
            font-size: ${headerFontSize}px;
            margin: 0;
            padding-block: 0;
          `;

          const resolvedName = line.surahNumber
            ? resolveSurahName(this.surahNameFont, line.surahNumber)
            : { family: resolveSurahName(undefined, 0).family, code: "surah000" };
          surahEl.textContent = resolvedName.code;
          surahEl.style.setProperty(
            "font-family",
            `"${resolvedName.family}", system-ui, -apple-system, sans-serif`,
            "important",
          );

          lineEl.appendChild(surahEl);
        }
      } else if (line.lineType === "bismillah") {
        const lineContent = document.createElement("div");
        lineContent.className = "quran-line-content";
        lineContent.dataset.wordRow = "";
        lineContent.style.cssText = `
          justify-content: ${isCenteredLine ? "center" : "space-between"};
        `;

        for (const word of this.bismillahWords) {
          const wordEl = document.createElement("span");
          wordEl.className = "quran-word";
          wordEl.dataset.word = "";
          wordEl.dataset.surah = "1";
          wordEl.dataset.verse = "0";
          wordEl.dataset.position = String(word.position);

          wordEl.textContent = word.text || `[${word.id}]`;
          wordEl.style.cssText = `
            font-family: ${this.textStack};
            color: ${wordColor};
            height: ${lineHeight}px;
            line-height: ${lineHeight}px;
          `;

          wordEl.addEventListener("mouseenter", () => {
            wordEl.style.background = hoverBg;
          });
          wordEl.addEventListener("mouseleave", () => {
            wordEl.style.background = "transparent";
          });
          this.attachWordActivation(
            wordEl,
            this.wordClickedData(word, 1, 0),
          );

          lineContent.appendChild(wordEl);
        }

        lineEl.appendChild(lineContent);
      } else {
        const lineContent = document.createElement("div");
        lineContent.className = "quran-line-content";
        lineContent.dataset.wordRow = "";
        lineContent.style.cssText = `
          justify-content: ${isCenteredLine ? "center" : "space-between"};
        `;

        for (const word of line.words) {
          const wordEl = document.createElement("span");
          wordEl.className = "quran-word";
          wordEl.dataset.word = "";
          wordEl.dataset.surah = String(word.surah);
          wordEl.dataset.verse = String(word.verse);
          wordEl.dataset.position = String(word.position);

          const isEndMarker =
            word.charType === "end" && usesGlobalFont(this.layout);

          if (isEndMarker) {
            wordEl.classList.add("ayah-end");
            const marker = this.ayahMarkerAsset();
            if (marker) {
              wordEl.appendChild(
                this.createAyahMarker(marker, word.verse, lineHeight, wordColor),
              );
            } else {
              wordEl.textContent = `﴾${formatVerseNumber(
                word.verse,
                this.numberingSystem,
              )}﴿`;
            }
            wordEl.style.cssText = `
              font-family: ${this.textStack};
              color: ${wordColor};
              height: ${lineHeight}px;
              line-height: ${lineHeight}px;
            `;
          } else {
            wordEl.style.cssText = `
              font-family: ${this.textStack};
              color: ${wordColor};
              height: ${lineHeight}px;
              line-height: ${lineHeight}px;
            `;

            if (this.ahkam && word.tajweed && word.tajweed.length > 0) {
              for (const segment of wordSegments(word, ahkamPrecedence)) {
                const segmentEl = document.createElement("span");
                if (segment.color) segmentEl.style.color = segment.color;
                segmentEl.textContent = segment.text;
                wordEl.appendChild(segmentEl);
              }
            } else {
              wordEl.textContent = word.text || `[${word.id}]`;
            }
          }

          wordEl.addEventListener("mouseenter", () => {
            wordEl.style.background = hoverBg;
          });
          wordEl.addEventListener("mouseleave", () => {
            wordEl.style.background = "transparent";
          });
          this.attachWordActivation(
            wordEl,
            this.wordClickedData(word, word.surah, word.verse),
          );

          lineContent.appendChild(wordEl);
        }

        lineEl.appendChild(lineContent);
      }

      this.content.appendChild(lineEl);
    }

    this.fitSurahLabels();
    this.fitText();
  }

  /** Shrink every word on the page by one shared factor until it fits. */
  private fitText(): void {
    if (!this.content) return;
    const firstRow = this.content.querySelector<HTMLElement>(
      "[data-word-row]",
    );
    if (!firstRow || firstRow.getBoundingClientRect().width <= 0) return;
    const context = document.createElement("canvas").getContext("2d");
    if (!context) return;

    const fitLines: FitLine[] = [];
    for (const lineEl of this.content.querySelectorAll<HTMLElement>(
      "[data-line]",
    )) {
      const row = lineEl.querySelector<HTMLElement>("[data-word-row]");
      if (!row) continue;
      const rowStyle = getComputedStyle(row);
      const rowWidth =
        row.getBoundingClientRect().width -
        (parseFloat(rowStyle.paddingLeft) || 0) -
        (parseFloat(rowStyle.paddingRight) || 0);
      if (rowWidth <= 0) continue;
      const gap = parseFloat(rowStyle.columnGap) || 0;
      const words = row.querySelectorAll<HTMLElement>("[data-word]");
      if (words.length === 0) continue;
      const lineHeight = parseFloat(getComputedStyle(lineEl).height) || 0;
      if (lineHeight <= 0) continue;

      let inkHeight = 0;
      const fitWords: FitWord[] = [];
      for (const word of words) {
        const wordStyle = getComputedStyle(word);
        const padding =
          (parseFloat(wordStyle.paddingLeft) || 0) +
          (parseFloat(wordStyle.paddingRight) || 0);
        const inner = word.firstElementChild as HTMLElement | null;
        if (word.querySelector("img")) {
          fitWords.push({
            width:
              inner?.getBoundingClientRect().width ??
              word.getBoundingClientRect().width,
            padding,
            fixed: true,
          });
          continue;
        }
        const textStyle = getComputedStyle(inner ?? word);
        context.font = `${this.baseFontSize}px ${textStyle.fontFamily}`;
        const metrics = context.measureText(word.textContent ?? "");
        fitWords.push({ width: metrics.width, padding });
        inkHeight = Math.max(
          inkHeight,
          (metrics.actualBoundingBoxAscent ?? 0) +
            (metrics.actualBoundingBoxDescent ?? 0),
        );
      }
      if (fitWords.length === 0) continue;
      fitLines.push({
        width: rowWidth,
        gap,
        words: fitWords,
        height: lineHeight,
        inkHeight,
      });
    }

    const scale = Math.max(
      0.5,
      Math.min(
        1,
        pageFitScale(fitLines, { safety: 0.99, minHeightScale: 0.9 }),
      ),
    );
    const previous = this.measuredFitScale;
    const hadMeasurement = this.measuredFitScaleValid;
    this.measuredFitScale = scale;
    this.measuredFitScaleValid = true;
    if (!hadMeasurement || Math.abs(previous - scale) > 0.0005) {
      this.dispatchEvent(
        new CustomEvent("fitScale", {
          detail: scale,
          bubbles: false,
          composed: true,
        }),
      );
    }
    this.applyWordFontSize();
  }

  private applyWordFontSize(): void {
    if (!this.content) return;
    const scale = this.fitScaleOverride ?? this.measuredFitScale;
    const fontSize = this.baseFontSize * scale;
    for (const word of this.content.querySelectorAll<HTMLElement>(
      ".quran-word",
    )) {
      word.style.fontSize = `${fontSize}px`;
    }
  }

  private applyHighlights(): void {
    if (!this.shadowRoot || !this.content) return;

    const wordEls = this.shadowRoot.querySelectorAll(".quran-word");
    const lineEls = this.shadowRoot.querySelectorAll(".quran-line");

    // Clear previous highlights
    wordEls.forEach((el) => {
      const wordEl = el as HTMLElement;
      wordEl.style.background = "transparent";
      wordEl.style.borderRadius = "4px";
      wordEl.style.boxShadow = "none";
      wordEl.style.zIndex = "auto";
      wordEl.style.position = "relative";
    });
    lineEls.forEach((el) => {
      (el as HTMLElement).style.backgroundColor = "transparent";
    });

    // Apply verse highlights first (so word highlights can stay on top)
    if (this.highlightedVerse) {
      const { surah, verse } = this.highlightedVerse;
      const lines = this.shadowRoot.querySelectorAll(".quran-line");

      lines.forEach((lineEl) => {
        const words = Array.from(
          lineEl.querySelectorAll(".quran-word"),
        ) as HTMLElement[];
        const run = findVerseRuns(
          words.map((w) => ({
            surah: Number(w.getAttribute("data-surah")),
            verse: Number(w.getAttribute("data-verse")),
          })),
          { surah, verse },
        )[0];

        const segmentEl = lineEl.querySelector(
          ".quran-highlight-segment",
        ) as HTMLElement;
        if (!segmentEl) return;

        if (run) {
          const firstEl = words[run.startIndex];
          const lastEl = words[run.endIndex];
          const rightEdge = firstEl.offsetLeft + firstEl.offsetWidth;
          const leftEdge = lastEl.offsetLeft;

          segmentEl.style.display = "block";
          segmentEl.style.left = `${leftEdge}px`;
          segmentEl.style.width = `${rightEdge - leftEdge}px`;
          segmentEl.style.backgroundColor = this.verseHighlightColor;
          segmentEl.style.borderTopRightRadius = run.isStart ? "8px" : "0";
          segmentEl.style.borderBottomRightRadius = run.isStart ? "8px" : "0";
          segmentEl.style.borderTopLeftRadius = run.isEnd ? "8px" : "0";
          segmentEl.style.borderBottomLeftRadius = run.isEnd ? "8px" : "0";
        } else {
          segmentEl.style.display = "none";
        }
      });
    }

    // Apply word highlights (these take precedence)
    const selected = this.resolvedSelectedWordId();
    wordEls.forEach((el) => {
      const wordEl = el as HTMLElement;
      const isMatch = wordIsHighlighted(
        {
          id: Number(wordEl.dataset.wordId),
          surah: Number(wordEl.dataset.surah),
          verse: Number(wordEl.dataset.verse),
          position: Number(wordEl.dataset.position),
        },
        this.highlightedWords,
        selected,
      );
      wordEl.setAttribute("aria-pressed", isMatch ? "true" : "false");
      if (isMatch) {
        wordEl.style.backgroundColor = this.wordHighlightColor;
        wordEl.style.zIndex = "2";
      }
    });
  }

  private showLoading(show: boolean): void {
    this.loading.style.display = show ? "block" : "none";
  }

  goToPage(page: number): void {
    const oldPage = this.currentPage;
    page = Math.max(1, Math.min(page, this.totalPages));
    if (page !== oldPage) {
      this.currentPage = page;
      this.renderPage();

      this.dispatchEvent(
        new CustomEvent("pageChange", {
          detail: page,
          bubbles: false,
          composed: true,
        }),
      );
    }
  }

  get selectedWordId(): number | null | undefined {
    return this.controlledSelectedWordId;
  }

  set selectedWordId(value: number | null | undefined) {
    if (value === undefined) this.removeAttribute("selected-word-id");
    else
      this.setAttribute(
        "selected-word-id",
        value === null ? "" : String(value),
      );
  }

  get page(): number {
    return this.currentPage;
  }

  set page(value: number) {
    this.setAttribute("page", String(value));
  }

  get mushafLayoutAttr(): MushafLayout {
    return this.layout;
  }

  set mushafLayoutAttr(value: MushafLayout) {
    this.setAttribute("mushaf-layout", value);
  }

  get wordsHighlight(): WordLocation[] {
    return this.highlightedWords;
  }

  set wordsHighlight(value: WordLocation[]) {
    this.setAttribute("highlighted-words", JSON.stringify(value));
  }

  get verseHighlight(): { surah: number; verse: number } | null {
    return this.highlightedVerse;
  }

  set verseHighlight(value: { surah: number; verse: number } | null) {
    this.setAttribute("highlighted-verse", JSON.stringify(value));
  }

  get wordHighlightColorOverride(): string {
    return this.wordHighlightColor;
  }

  set wordHighlightColorOverride(value: string) {
    this.setAttribute("word-highlight-color", value);
  }

  get verseHighlightColorOverride(): string {
    return this.verseHighlightColor;
  }

  set verseHighlightColorOverride(value: string) {
    this.setAttribute("verse-highlight-color", value);
  }
}

customElements.define("open-quran-view", OpenQuranView);

export type OpenQuranViewElement = OpenQuranView;

export function registerOpenQuranView(): void {
  if (!customElements.get("open-quran-view")) {
    customElements.define("open-quran-view", OpenQuranView);
  }
}

export default OpenQuranView;
