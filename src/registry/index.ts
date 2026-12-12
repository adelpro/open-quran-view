import { getLayout } from "./layouts";
import { getFontVariant, listFontVariants } from "../core/static/font-defaults";

export { LAYOUT_IDS, isLayoutId, type LayoutId } from "./ids";
export {
  DEFAULT_SURAH_NAME_FONT,
  SURAH_NAME_FONTS,
  getSurahNameFont,
  listSurahNameFonts,
  resolveSurahName,
  surahNameCode,
  type SurahNameFontDescriptor,
  type SurahNameFontId,
} from "./surah-name-fonts";
export {
  listFontVariants,
  defaultFontVariant,
  type FontVariantOption,
} from "./font-variants";
export {
  LAYOUTS,
  ORNAMENT_STYLES,
  getLayout,
  requireLayout,
  listLayouts,
  getLayoutPageCount,
  isTextLayout,
  usesGlobalFont,
  getOrnamentStyle,
  isOrnamentStyle,
  listOrnamentStyles,
  type OrnamentChoice,
  type OrnamentStyle,
} from "./layouts";
export type {
  AyahSpace,
  Encoding,
  FontRef,
  LayoutDescriptor,
  OrnamentAsset,
  PackRef,
  PrintEdition,
  Riwaya,
  TajweedStrategy,
  Tariq,
} from "./types";

/**
 * Family name the renderer should use for word text. `requested` is a face id
 * from {@link listFontVariants}; it falls back to the layout's own face when
 * the id is unknown, and to the pack default when the layout names none.
 */
export function getTextFontFamily(id: string, requested?: string): string {
  const ref = getLayout(id)?.fonts.text;
  if (ref?.strategy !== "single") return "QuranFont";
  // An opt-in pack has no bundled manifest, so the descriptor carries the
  // family the loader will register from the CDN.
  if (listFontVariants(ref.id).length === 0 && ref.family) return ref.family;
  return getFontVariant(ref.id, requested, ref.variant).family;
}

/**
 * CSS font-family stack for a layout's word text. Per-page layouts share the
 * "QuranFont" family, which the loader registers per page; a single-face
 * layout names its own family so Warsh never falls back to the Hafs face.
 */
export function getTextFontStack(id: string, requested?: string): string {
  const family = getTextFontFamily(id, requested);
  const fallbacks =
    family === "QuranFont"
      ? ["system-ui", "-apple-system", "sans-serif"]
      : ['"Scheherazade New"', '"Amiri"', "system-ui", "-apple-system", "sans-serif"];
  return [`"${family}"`, ...fallbacks]
    .filter((entry, index, all) => all.indexOf(entry) === index)
    .join(", ");
}
