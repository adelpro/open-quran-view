import { useEffect, useState } from "react";
import {
  loadAyatMarkerFont,
  loadBismillahFont,
  loadFont,
  loadSurahNameFont,
} from "../../../core/font-loader.rn";
import type { MushafLayout } from "../../../core/types";
import { getLayout } from "../../../registry/layouts";
import type { SurahNameFontId } from "../../../registry/surah-name-fonts";

export type FontsState = {
  ready: boolean;
  error: Error | null;
};

/**
 * Loads every font needed to render a given (layout, page) combination:
 *   - loadFont(layout, page)        → per-page QCF or the single text face
 *   - loadBismillahFont(layout)     → page 1's font for hafs-{v2,v4}
 *   - loadSurahNameFont()           → surah-name display font
 *   - loadAyatMarkerFont(layout)    → only for layouts that have an ayah face
 *
 * Cancels in-flight loads if (layout, page) changes before they resolve.
 * Module-level dedup inside font-loader.rn means re-navigating to the same
 * page does not re-fetch.
 */
export function useFonts(
  layout: MushafLayout,
  page: number,
  variant?: string,
  surahNameFont?: SurahNameFontId,
): FontsState {
  const [state, setState] = useState<FontsState>({
    ready: false,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;
    setState({ ready: false, error: null });

    (async () => {
      try {
        await loadFont(layout, page, variant);
        await loadBismillahFont(layout);
        await loadSurahNameFont(surahNameFont);
        if (getLayout(layout)?.fonts.ayah) {
          await loadAyatMarkerFont(layout);
        }
        if (!cancelled) {
          setState({ ready: true, error: null });
        }
      } catch (err) {
        if (!cancelled) {
          setState({
            ready: false,
            error: err instanceof Error ? err : new Error(String(err)),
          });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [layout, page, variant, surahNameFont]);

  return state;
}