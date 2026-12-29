import {
  registerOpenQuranView,
  type OpenQuranViewElement,
} from "open-quran-view/view/web";
import {
  defaultFontVariant,
  listFontVariants,
  listOrnamentStyles,
  setDataBaseUrl,
  type MaskStyle,
  type PageLayout,
  type VerseRef,
  type WordLocation,
} from "open-quran-view/core";

declare global {
  interface HTMLElementTagNameMap {
    "open-quran-view": OpenQuranViewElement;
  }
}

interface WordTafseer {
  text: string;
  tafseer: string;
  verse: number;
  surah: number;
}

interface VerseTafseer {
  tafseer: string;
  verse: number;
  surah: number;
}

type WordMap = Record<string, WordTafseer | VerseTafseer>;

// Vite hashes the package's manifest URLs, so serve the copied packs instead.
setDataBaseUrl("/data/packs/text");

registerOpenQuranView();

const viewer = document.getElementById("quran-viewer") as OpenQuranViewElement;
const pageInput = document.getElementById("page-input") as HTMLInputElement;
const themeSelect = document.getElementById(
  "theme-select",
) as HTMLSelectElement;
const mushafSelect = document.getElementById(
  "mushaf-select",
) as HTMLSelectElement;
const fontSelect = document.getElementById(
  "font-select",
) as HTMLSelectElement;
const ornamentSelect = document.getElementById(
  "ornament-select",
) as HTMLSelectElement;
const numberingSelect = document.getElementById(
  "numbering-select",
) as HTMLSelectElement;
const goBtn = document.getElementById("go-btn") as HTMLButtonElement;
const prevBtn = document.getElementById("prev-btn") as HTMLButtonElement;
const nextBtn = document.getElementById("next-btn") as HTMLButtonElement;
const wordInfo = document.getElementById("word-info") as HTMLDivElement;
const tafseerDialog = document.getElementById(
  "tafseer-dialog",
) as HTMLDialogElement;
const tafseerContent = document.getElementById(
  "tafseer-content",
) as HTMLDivElement;
const autoHighlightWord = document.getElementById(
  "auto-highlight-word",
) as HTMLInputElement;
const clearHighlightsBtn = document.getElementById(
  "clear-highlights-btn",
) as HTMLButtonElement;
const ahkamToggle = document.getElementById("ahkam-toggle") as HTMLInputElement;
const headerFontSelect = document.getElementById(
  "header-font-select",
) as HTMLSelectElement;
const paddingSelect = document.getElementById(
  "padding-select",
) as HTMLSelectElement;
const scaleSelect = document.getElementById(
  "scale-select",
) as HTMLSelectElement;
const fitScaleInfo = document.getElementById(
  "fit-scale-info",
) as HTMLSpanElement;
const controlledSelection = document.getElementById(
  "controlled-selection",
) as HTMLInputElement;
const customBgToggle = document.getElementById(
  "custom-bg-toggle",
) as HTMLInputElement;
const bgColor = document.getElementById("bg-color") as HTMLInputElement;
const rangeHighlightSelect = document.getElementById(
  "range-highlight-select",
) as HTMLSelectElement;
const hiddenModeSelect = document.getElementById(
  "hidden-mode-select",
) as HTMLSelectElement;
const maskStyleSelect = document.getElementById(
  "mask-style-select",
) as HTMLSelectElement;
const hideMarkersToggle = document.getElementById(
  "hide-markers-toggle",
) as HTMLInputElement;
const resetRevealsBtn = document.getElementById(
  "reset-reveals-btn",
) as HTMLButtonElement;

let pageVerses: VerseRef[] = [];
let revealedWords: WordLocation[] = [];

function extractPageVerses(layout: PageLayout): VerseRef[] {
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
  return out;
}

function firstThreeRange(): { from: VerseRef; to: VerseRef } | null {
  if (pageVerses.length === 0) return null;
  const from = pageVerses[0];
  const to = pageVerses[Math.min(2, pageVerses.length - 1)];
  return { from, to };
}

function syncRangeAndMask(): void {
  const rangeMode = rangeHighlightSelect.value;
  if (rangeMode === "page") {
    viewer.verseRangeHighlight = "page";
  } else if (rangeMode === "first3") {
    viewer.verseRangeHighlight = firstThreeRange();
  } else {
    viewer.verseRangeHighlight = null;
  }

  const hideMode = hiddenModeSelect.value;
  if (hideMode === "page") {
    viewer.hiddenRange = "page";
  } else if (hideMode === "bottom-half") {
    viewer.hiddenRange = { lines: [8, 15] };
  } else if (hideMode === "first3") {
    viewer.hiddenRange = firstThreeRange();
  } else {
    viewer.hiddenRange = undefined;
  }

  viewer.maskStyle = maskStyleSelect.value as MaskStyle;
  viewer.hideAyahMarkers = hideMarkersToggle.checked;
  viewer.revealedWords = revealedWords;
}

/**
 * Fills the face picker for a layout and selects the layout's own face, so
 * the control always shows the concrete face that is being drawn.
 */
function populateFontOptions(layout: string): void {
  const variants = listFontVariants(layout);
  fontSelect.innerHTML = "";
  for (const variant of variants) {
    const option = document.createElement("option");
    option.value = variant.id;
    option.textContent = `Font: ${variant.label}`;
    fontSelect.appendChild(option);
  }
  fontSelect.value = defaultFontVariant(layout) ?? variants[0]?.id ?? "";
}

/** Fills the decoration picker from the vendored ornament sets. */
function populateOrnamentOptions(): void {
  const options = [
    { id: "auto", label: "match layout" },
    { id: "none", label: "none" },
    ...listOrnamentStyles().map((style) => ({
      id: style.id,
      label: style.label,
    })),
  ];
  ornamentSelect.innerHTML = "";
  for (const option of options) {
    const el = document.createElement("option");
    el.value = option.id;
    el.textContent = `Ornaments: ${option.label}`;
    ornamentSelect.appendChild(el);
  }
}

populateFontOptions(mushafSelect.value);
populateOrnamentOptions();

/**
 * Phones are taller than the printed page ratio (0.7), so a height-driven page
 * would leave a wide empty band under the mushaf: fill there. A box that is
 * wider than the ratio keeps the page (centred) instead of stretching the
 * words apart, and larger screens keep the 600x850 demo page.
 */
const desktopQuery = window.matchMedia("(min-width: 768px)");

function applyViewerSizing(): void {
  if (desktopQuery.matches) {
    viewer.removeAttribute("fit");
    viewer.setAttribute("width", "600");
    viewer.setAttribute("height", "850");
    return;
  }
  const width = viewer.clientWidth;
  const height = viewer.clientHeight;
  viewer.removeAttribute("width");
  viewer.removeAttribute("height");
  viewer.setAttribute(
    "fit",
    width > 0 && height > 0 && width / height <= 0.75 ? "fill" : "height",
  );
}

applyViewerSizing();
desktopQuery.addEventListener("change", applyViewerSizing);
new ResizeObserver(applyViewerSizing).observe(viewer);

let quranWords: WordMap = {};

fetch("/data/tafseers/quran-words.json")
  .then((res) => res.json())
  .then((data) => {
    quranWords = data as WordMap;
  })
  .catch(console.error);

function closeTafseerDialog() {
  tafseerDialog.close();
  tafseerContent.innerHTML = "";
  if (controlledSelection.checked) viewer.selectedWordId = null;
}

tafseerDialog.addEventListener("click", (e) => {
  if (e.target === tafseerDialog) {
    closeTafseerDialog();
  }
});

goBtn.addEventListener("click", () => {
  const page = parseInt(pageInput.value, 10);
  if (page >= 1 && page <= 604) {
    viewer.setAttribute("page", String(page));
  }
});

pageInput.addEventListener("keypress", (e: KeyboardEvent) => {
  if (e.key === "Enter") {
    const page = parseInt(pageInput.value, 10);
    if (page >= 1 && page <= 604) {
      viewer.setAttribute("page", String(page));
    }
  }
});

prevBtn.addEventListener("click", () => {
  const currentPage = parseInt(viewer.getAttribute("page") || "1", 10);
  viewer.setAttribute("page", String(Math.max(1, currentPage - 1)));
  pageInput.value = viewer.getAttribute("page") || "1";
});

nextBtn.addEventListener("click", () => {
  const currentPage = parseInt(viewer.getAttribute("page") || "1", 10);
  viewer.setAttribute("page", String(Math.min(604, currentPage + 1)));
  pageInput.value = viewer.getAttribute("page") || "1";
});

themeSelect.addEventListener("change", () => {
  viewer.setAttribute("theme", themeSelect.value);
});

mushafSelect.addEventListener("change", () => {
  viewer.setAttribute("mushaf-layout", mushafSelect.value);
  populateFontOptions(mushafSelect.value);
  viewer.setAttribute("font-variant", fontSelect.value);
});

fontSelect.addEventListener("change", () => {
  viewer.setAttribute("font-variant", fontSelect.value);
});

ornamentSelect.addEventListener("change", () => {
  viewer.setAttribute("ornament-style", ornamentSelect.value);
});

numberingSelect.addEventListener("change", () => {
  viewer.setAttribute("numbering-system", numberingSelect.value);
});

ahkamToggle.addEventListener("change", () => {
  viewer.setAttribute("ahkam", ahkamToggle.checked ? "true" : "false");
});

headerFontSelect.addEventListener("change", () => {
  viewer.setAttribute("surah-name-font", headerFontSelect.value);
});

paddingSelect.addEventListener("change", () => {
  if (paddingSelect.value === "default") {
    viewer.removeAttribute("vertical-padding");
  } else {
    viewer.setAttribute("vertical-padding", paddingSelect.value);
  }
});

scaleSelect.addEventListener("change", () => {
  if (scaleSelect.value === "auto") {
    viewer.removeAttribute("fit-scale-override");
  } else {
    viewer.setAttribute("fit-scale-override", scaleSelect.value);
  }
});

controlledSelection.addEventListener("change", () => {
  // undefined removes the attribute (internal selection); null writes an empty
  // attribute so the component treats selection as controlled null.
  viewer.selectedWordId = controlledSelection.checked ? null : undefined;
});

function applyBackground(): void {
  if (customBgToggle.checked) {
    viewer.setAttribute("background-color", bgColor.value);
  } else {
    viewer.removeAttribute("background-color");
  }
}

customBgToggle.addEventListener("change", applyBackground);
bgColor.addEventListener("input", applyBackground);

clearHighlightsBtn.addEventListener("click", () => {
  viewer.removeAttribute("highlighted-verse");
  viewer.setAttribute("highlighted-words", "[]");
  rangeHighlightSelect.value = "off";
  hiddenModeSelect.value = "off";
  revealedWords = [];
  syncRangeAndMask();
  if (controlledSelection.checked) viewer.selectedWordId = null;
});

rangeHighlightSelect.addEventListener("change", syncRangeAndMask);
hiddenModeSelect.addEventListener("change", () => {
  revealedWords = [];
  syncRangeAndMask();
});
maskStyleSelect.addEventListener("change", syncRangeAndMask);
hideMarkersToggle.addEventListener("change", syncRangeAndMask);
resetRevealsBtn.addEventListener("click", () => {
  revealedWords = [];
  viewer.revealedWords = [];
});

viewer.addEventListener("fitScale", (e: Event) => {
  const detail = (e as CustomEvent<number>).detail;
  fitScaleInfo.textContent = `fitScale: ${detail.toFixed(3)}`;
});

viewer.addEventListener("load", (e: Event) => {
  const layout = (e as CustomEvent<PageLayout>).detail;
  if (layout?.lines) {
    pageVerses = extractPageVerses(layout);
    syncRangeAndMask();
  }
});

function handleWordActivation(e: Event, via: "click" | "longpress") {
  const detail = (e as CustomEvent).detail as {
    id: number;
    surahNumber?: number;
    ayahNumber?: number;
    position?: number;
    text?: string;
    charType?: string;
  };

  if (
    hiddenModeSelect.value !== "off" &&
    detail.surahNumber != null &&
    detail.ayahNumber != null &&
    detail.position != null
  ) {
    const exists = revealedWords.some((w) => w.id === detail.id);
    revealedWords = exists
      ? revealedWords.filter((w) => w.id !== detail.id)
      : [
          ...revealedWords,
          {
            surah: detail.surahNumber,
            verse: detail.ayahNumber,
            position: detail.position,
            id: detail.id,
          },
        ];
    viewer.revealedWords = revealedWords;
    wordInfo.innerHTML = `<strong>${exists ? "Word Hidden" : "Word Revealed"}:</strong> ${detail.text ?? ""} (${detail.surahNumber}:${detail.ayahNumber}:${detail.position})`;
    return;
  }

  if (controlledSelection.checked) {
    viewer.selectedWordId = detail.id;
  }

  if (autoHighlightWord.checked && !controlledSelection.checked) {
    viewer.setAttribute(
      "highlighted-words",
      JSON.stringify([
        {
          surah: detail.surahNumber,
          verse: detail.ayahNumber,
          position: detail.position,
        },
      ]),
    );
  }

  if (detail.charType === "end") {
    const verseKey = `${detail.surahNumber}:${detail.ayahNumber}`;
    const verseTafseer = quranWords[verseKey] as VerseTafseer | undefined;
    if (verseTafseer) {
      tafseerContent.innerHTML = `
        <div class="tafseer-header">
          <span class="tafseer-surah">سورة ${verseTafseer.surah}</span>
          <span class="tafseer-verse">آية ${verseTafseer.verse}</span>
        </div>
        <div class="tafseer-text">${verseTafseer.tafseer}</div>
        <div class="tafseer-actions">
          <button class="tafseer-close" id="tafseer-close-btn">إغلاق</button>
        </div>
      `;
      tafseerDialog.showModal();
      document
        .getElementById("tafseer-close-btn")
        ?.addEventListener("click", closeTafseerDialog);

      viewer.setAttribute(
        "highlighted-verse",
        JSON.stringify({
          surah: detail.surahNumber,
          verse: detail.ayahNumber,
        }),
      );
      return;
    }
  }

  if (detail.charType === "word" && detail.position) {
    const wordKey = `${detail.surahNumber}:${detail.ayahNumber}:${detail.position}`;
    const wordTafseer = quranWords[wordKey] as WordTafseer | undefined;
    if (wordTafseer) {
      tafseerContent.innerHTML = `
        <div class="tafseer-header">
          <span class="tafseer-surah">سورة ${wordTafseer.surah}</span>
          <span class="tafseer-position">الموقع - ${detail.position}</span>
          <span class="tafseer-verse">آية ${wordTafseer.verse}</span>
        </div>
        <div class="tafseer-word">${wordTafseer.text}</div>
        <div class="tafseer-text">${wordTafseer.tafseer}</div>
        <div class="tafseer-actions">
          <button class="tafseer-close" id="tafseer-close-btn">إغلاق</button>
        </div>
      `;
      tafseerDialog.showModal();
      document
        .getElementById("tafseer-close-btn")
        ?.addEventListener("click", closeTafseerDialog);
      return;
    }
  }

  wordInfo.innerHTML = `
    <strong>${via === "longpress" ? "Word Long Pressed" : "Word Clicked"}:</strong><br>
    ID: ${detail.id} | Surah: ${detail.surahNumber ?? "N/A"} | Ayah: ${detail.ayahNumber ?? "N/A"}
    | Position: ${detail.position ?? "N/A"} | Char: ${detail.charType ?? "N/A"}
    | Text: ${detail.text ?? "N/A"}
  `;
}

viewer.addEventListener("wordClick", (e: Event) => handleWordActivation(e, "click"));
viewer.addEventListener("wordLongPress", (e: Event) =>
  handleWordActivation(e, "longpress"),
);

viewer.addEventListener("pageChange", (e: Event) => {
  const detail = (e as CustomEvent<number>).detail;
  pageInput.value = String(detail);
  revealedWords = [];
  viewer.revealedWords = [];
});

console.log("Open Quran View web example loaded successfully");
