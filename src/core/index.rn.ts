// RN barrel — re-exports the same types and core logic as src/core/index.ts,
// but resolves to RN-safe modules (no `import.meta.url`, no `fetch`, no
// `FontFace`). Consumed via the package.json `./view/rn` export path,
// which Metro pulls in directly from `dist/core/...` in the published
// package (or from `src/core/...` in the workspace playground via the
// yarn workspace symlink).

export * from "./types";
export { AHKAM_PALETTE, type AhkamPaletteKey } from "./ahkam-palette";
export {
  AHKAM_COLOR_CLASSES,
  HAFS_AHKAM_CLASSES,
  WARSH_AHKAM_CLASSES,
  getAhkamClassesForLayout,
  getAhkamRuleColors,
  layoutHasAhkam,
  type AhkamColorClass,
} from "./ahkam-classes";

export { formatVerseNumber, type NumberingSystem } from "./verse-number";
export {
  compareVerseRef,
  findVerseRangeRuns,
  findVerseRuns,
  findWordRuns,
  isVerseInRange,
  unionRect,
  type Rect,
  type VerseRange,
  type VerseRangeHighlight,
  type VerseRef,
  type VerseRun,
} from "./verse-highlight";
export {
  isHeaderHidden,
  isWordHidden,
  type HiddenInput,
  type HiddenOptions,
  type HiddenTarget,
  type MaskStyle,
} from "./memorization";

export {
  LAYOUT_IDS,
  LAYOUTS,
  isLayoutId,
  listLayouts,
  getLayout,
  requireLayout,
  getLayoutPageCount,
  isTextLayout,
  usesGlobalFont,
  getTextFontFamily,
  listFontVariants,
  defaultFontVariant,
  type FontVariantOption,
  type AyahSpace,
  type Encoding,
  type FontRef,
  type LayoutDescriptor,
  type LayoutId,
  type PackRef,
  type PrintEdition,
  type TajweedStrategy,
  type Tariq,
} from "../registry";

export {
  listSurahNameFonts,
  resolveSurahName,
  surahNameCode,
  type SurahNameFontId,
} from "../registry";

export { loadFontPack, pickFontVariant, type FontPackManifest, type FontVariant } from "./font-packs.rn";

export {
  getPageForVerse,
  getVerseLocation,
  getNavigation,
  getPageRangeForSurah,
  getFirstVerseOfPage,
  getLastVerseOfPage,
  getWordLocation,
  type VerseLocation,
  type NavigationInfo,
} from "./lookup.rn";

export {
  createLayoutCalculator,
  type LineLayout,
  type WordLayout,
  type PageMetrics,
  type PageLayout,
  type LayoutCalculatorOptions,
} from "./layout-calculator";

export { getBismillahWords, clearBismillahCache } from "./bismillah";

// RN-specific loaders and statics:
export {
  getPagesJson,
  getPageFromJson,
  getPackIndexFromJson,
  clearPageCache,
} from "./data-loader.rn";

export {
  loadFont,
  loadBismillahFont,
  loadSurahNameFont,
  loadAyatMarkerFont,
  surahNumberToFontCode,
} from "./font-loader.rn";
