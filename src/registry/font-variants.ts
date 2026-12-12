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
  return listPackFontVariants(ref.id).filter((variant) => !excluded.includes(variant.id));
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
