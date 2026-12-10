export * from "./types";

export {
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
  hasTajweedData,
  getTajweedProfile,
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

export { getPackBaseUrl, getPagesUrl, getSurahFrameUrl, getTajweedPackBaseUrl } from "./static/data";

export {
  createLayoutCalculator,
  type LineLayout,
  type WordLayout,
  type PageMetrics,
  type PageLayout,
  type LayoutCalculatorOptions,
} from "./layout-calculator";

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

export {
  loadTajweed,
  clearTajweedCache,
  getTajweedRuns,
  buildWordRuns,
  TAJWEED_RULES,
  TAJWEED_COLORS,
  type TajweedRule,
  type TajweedRun,
  type TajweedWord,
  type TajweedData,
  type TajweedSegment,
} from "./tajweed";
