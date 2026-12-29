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
export * from "./word-tajweed";
export { formatVerseNumber, type NumberingSystem } from "./verse-number";
export {
  isWordHighlighted,
  matchesWordLocation,
  type MatchableWord,
} from "./word-location";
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
  getCachedPage,
  prefetchPage,
  loadPages,
  loadPage,
  loadAllPages,
  loadSurahs,
  loadJuzs,
  getSurah,
  getJuz,
  getSurahByPage,
  clearCache,
} from "./data-loader";

export {
  setDataIntegrity,
  getDataIntegrity,
  setDataBaseUrl,
  getDataBaseUrl,
  getTextPackBaseUrl,
  getTextPackId,
  getTextPackPageCount,
  getPageChunkUrl,
  getPackIndexUrl,
  getPackManifestUrl,
  loadPackIndex,
  loadPackManifest,
  clearPackCache,
  parsePageResponse,
  type DataIntegrity,
  type PackFile,
  type PackIndex,
  type PackManifest,
  type PackSource,
  type PackSurahRange,
  type PackTotals,
} from "./packs";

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
  getTextFontStack,
  listFontVariants,
  defaultFontVariant,
  type FontVariantOption,
  getOrnamentStyle,
  isOrnamentStyle,
  listOrnamentStyles,
  ORNAMENT_STYLES,
  type OrnamentChoice,
  type OrnamentStyle,
  type AyahSpace,
  type Encoding,
  type FontRef,
  type LayoutDescriptor,
  type LayoutId,
  type OrnamentAsset,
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

export {
  getFontFileUrl,
  loadFontPack,
  pickFontVariant,
  type FontPackManifest,
  type FontVariant,
} from "./font-packs";

export {
  loadFont,
  loadBismillahFont,
  loadSurahNameFont,
  loadAyatMarkerFont,
  surahNumberToFontCode,
  getFontUrl,
  getFontBuffer,
} from "./font-loader";

export {
  getPackBaseUrl,
  getPagesUrl,
  getSurahFrameUrl,
  getAyahMarker,
  getSurahHeader,
} from "./static/data";

export {
  createLayoutCalculator,
  type LineLayout,
  type WordLayout,
  type PageMetrics,
  type PageLayout,
  type LayoutCalculatorOptions,
} from "./layout-calculator";

export {
  BASE_FONT_SIZE_DIVISOR,
  baseFontSizeForLineHeight,
  lineFitScale,
  pageFitScale,
  scaleFromLineWidths,
  type FitLine,
  type FitLineBox,
  type FitWord,
} from "./page-fit";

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
} from "./lookup";

export { getBismillahWords, clearBismillahCache } from "./bismillah";
