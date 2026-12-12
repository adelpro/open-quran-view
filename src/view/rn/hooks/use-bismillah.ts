import { useMemo } from "react";
import { getBismillahFromJson } from "../../../core/data-loader.rn";
import type { MushafLayout, Word } from "../../../core/types";

/**
 * The basmala words for a layout, read from the pack's bundled
 * `bismillah.json`. Synchronous because Metro resolves the require at bundle
 * time. Empty when the pack ships no basmala file.
 */
export function useBismillah(layout: MushafLayout): Word[] {
  return useMemo(() => getBismillahFromJson(layout) ?? [], [layout]);
}
