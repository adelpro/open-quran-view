import { useEffect, useState } from "react";
import {
  loadAyatMarkerFont,
  loadBismillahFont,
  loadFont,
  loadSurahNameFont,
} from "../../../core/font-loader.rn";
import type { MushafLayout } from "../../../core/types";
import { getLayout, usesGlobalFont } from "../../../registry/layouts";
import type { SurahNameFontId } from "../../../registry/surah-name-fonts";

export type FontsState = {
  ready: boolean;
  error: Error | null;
};

type KeyedFontsState = FontsState & {
  key: string;
};

const readyFontKeys = new Set<string>();

/** Clears the synchronous ready-font key cache (intended for tests). */
export function clearReadyFontsCache(): void {
  readyFontKeys.clear();
}

/**
 * Loads every font needed to render a given (layout, page) combination:
 *   - loadFont(layout, page)        → per-page QCF or the single text face
 *   - loadBismillahFont(layout)     → page 1's font for hafs-{v2,v4}
 *   - loadSurahNameFont()           → surah-name display font
 *   - loadAyatMarkerFont(layout)    → only for layouts that have an ayah face
 *
 * Cancels in-flight loads if the font key changes before they resolve.
 * Global-font layouts omit `page` from the ready key so page flips remain
 * synchronously ready without flashing a loading state.
 */
export function useFonts(
  layout: MushafLayout,
  page: number,
  variant?: string,
  surahNameFont?: SurahNameFontId,
): FontsState {
  const isGlobal = usesGlobalFont(layout);
  const fontKey = isGlobal
    ? `${layout}:${variant ?? ""}:${surahNameFont ?? ""}`
    : `${layout}:${page}:${variant ?? ""}:${surahNameFont ?? ""}`;
  const isSyncReady = readyFontKeys.has(fontKey);

  const [state, setState] = useState<KeyedFontsState>(() => ({
    key: fontKey,
    ready: isSyncReady,
    error: null,
  }));

  useEffect(() => {
    if (readyFontKeys.has(fontKey)) {
      setState((prev) =>
        prev.key === fontKey && prev.ready && !prev.error
          ? prev
          : { key: fontKey, ready: true, error: null },
      );
      return;
    }

    let cancelled = false;
    setState({ key: fontKey, ready: false, error: null });

    (async () => {
      try {
        await loadFont(layout, isGlobal ? 1 : page, variant);
        await loadBismillahFont(layout);
        await loadSurahNameFont(surahNameFont);
        if (getLayout(layout)?.fonts.ayah) {
          await loadAyatMarkerFont(layout);
        }
        readyFontKeys.add(fontKey);
        if (!cancelled) {
          setState({ key: fontKey, ready: true, error: null });
        }
      } catch (err) {
        if (!cancelled) {
          setState({
            key: fontKey,
            ready: false,
            error: err instanceof Error ? err : new Error(String(err)),
          });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [fontKey, isGlobal, layout, page, variant, surahNameFont]);

  if (isSyncReady) {
    return { ready: true, error: null };
  }
  return state.key === fontKey
    ? { ready: state.ready, error: state.error }
    : { ready: false, error: null };
}