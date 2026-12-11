import { getLayout } from "./layouts";
import { getDefaultFontVariant } from "../core/static/font-defaults";

export { LAYOUT_IDS, isLayoutId, type LayoutId } from "./ids";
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

/** Family name the renderer should use for word text. */
export function getTextFontFamily(id: string): string {
  const ref = getLayout(id)?.fonts.text;
  return ref?.strategy === "single"
    ? getDefaultFontVariant(ref.id).family
    : "QuranFont";
}

/**
 * CSS font-family stack for a layout's word text. Per-page layouts share the
 * "QuranFont" family, which the loader registers per page; a single-face
 * layout names its own family so Warsh never falls back to the Hafs face.
 */
export function getTextFontStack(id: string): string {
  const family = getTextFontFamily(id);
  const fallbacks =
    family === "QuranFont"
      ? ["system-ui", "-apple-system", "sans-serif"]
      : ['"Scheherazade New"', '"Amiri"', "system-ui", "-apple-system", "sans-serif"];
  return [`"${family}"`, ...fallbacks]
    .filter((entry, index, all) => all.indexOf(entry) === index)
    .join(", ");
}
