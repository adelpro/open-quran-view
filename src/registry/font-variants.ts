import {
  getDefaultFontVariantId,
  listFontVariants as listPackFontVariants,
  type FontVariant,
} from "../core/static/font-defaults";
import { getLayout } from "./layouts";

/** A face a layout's text pack can draw, ready for a picker. */
export type FontVariantOption = FontVariant;

/**
 * Every face the layout's text pack ships, in manifest order. The list is
 * generated from the pack manifests, so it needs no fetch and works the same
 * on web and React Native.
 */
export function listFontVariants(layout: string): FontVariantOption[] {
  const ref = getLayout(layout)?.fonts.text;
  if (ref?.strategy !== "single") return [];
  const excluded = ref.exclude ?? [];
  const shipped = listPackFontVariants(ref.id).filter(
    (variant) => !excluded.includes(variant.id),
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
