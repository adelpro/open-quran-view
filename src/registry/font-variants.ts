import {
  getDefaultFontVariantId,
  listFontVariants as listPackFontVariants,
  type FontVariant,
} from "../core/static/font-defaults";
import { getLayout } from "./layouts";

/** A face a layout's text pack can draw, ready for a picker. */
export type FontVariantOption = FontVariant;

/**
 * Faces a text pack ships for coverage or fallback that do NOT draw that
 * riwaya's letterforms. The Warsh pack carries Scheherazade New and Noto Naskh
 * Arabic, but both draw the Hafs/Naskh kaf (hamza), qaf (two dots), feh (dot
 * above) and noon (one dot); the Warsh text relies on KFGQPC Warsh mapping the
 * plain U+0643/0642/0641/0646 to the Maghribi forms. Offering a generic face
 * therefore paints the wrong riwaya even though the cmap is complete.
 */
const WRONG_RIWAYA_FACES: Record<string, readonly string[]> = {
  "warsh-text": ["scheherazade-new", "noto-naskh-arabic"],
};

/**
 * Every face the layout's text pack can draw, in manifest order. The list is
 * generated from the pack manifests, so it needs no fetch and works the same
 * on web and React Native. Faces that cannot draw the layout's riwaya are
 * dropped: a complete cmap is not enough when the letterforms are Hafs.
 */
export function listFontVariants(layout: string): FontVariantOption[] {
  const ref = getLayout(layout)?.fonts.text;
  if (ref?.strategy !== "single") return [];
  const excluded = ref.exclude ?? [];
  const wrongRiwaya = WRONG_RIWAYA_FACES[ref.id] ?? [];
  const shipped = listPackFontVariants(ref.id).filter(
    (variant) =>
      !excluded.includes(variant.id) && !wrongRiwaya.includes(variant.id),
  );
  if (shipped.length > 0) return shipped;
  // An opt-in pack has no bundled manifest, so the descriptor names its one
  // face. The picker still shows that face instead of an empty list.
  return ref.variant && ref.family
    ? [{ id: ref.variant, family: ref.family, label: ref.label ?? ref.family }]
    : [];
}

/**
 * The face id the layout draws with when the caller asks for nothing: the
 * layout's own choice, else the pack default.
 */
export function defaultFontVariant(layout: string): string | undefined {
  const ref = getLayout(layout)?.fonts.text;
  if (ref?.strategy !== "single") return undefined;
  return ref.variant ?? getDefaultFontVariantId(ref.id);
}
