import { getLayout } from "./layouts";
import { getDefaultFontVariant } from "../core/static/font-defaults";

export { LAYOUT_IDS, isLayoutId, type LayoutId } from "./ids";
export {
  LAYOUTS,
  getLayout,
  requireLayout,
  listLayouts,
  getLayoutPageCount,
  isTextLayout,
  usesGlobalFont,
  hasTajweedData,
  getTajweedProfile,
} from "./layouts";
export type {
  AyahSpace,
  Encoding,
  FontRef,
  LayoutDescriptor,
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
