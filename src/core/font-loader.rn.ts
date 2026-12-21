// React Native resolves bundled font assets on demand and registers them with expo-font.
import * as Font from "expo-font";
import { getLayout, usesGlobalFont } from "../registry/layouts";
import type { PackRef } from "../registry/types";
import { getFontVariant } from "./static/font-defaults";
import { surahNameAssets, staticFonts } from "./static/fonts.rn";
import type { MushafLayout } from "./types";
import {
  getSurahNameFont,
  surahNameCode,
  type SurahNameFontId,
} from "../registry/surah-name-fonts";

type FontThunk = () => number;
type FontAssets = Record<string, Record<string | number, FontThunk | undefined> | undefined>;
const fontAssets: FontAssets = staticFonts;
const loaded = new Map<string, Promise<void>>();

function loadOnce(family: string, asset: FontThunk): Promise<void> {
  const cached = loaded.get(family);
  if (cached) return cached;
  const pending = Promise.resolve()
    .then(() => Font.loadAsync({ [family]: asset() }))
    .catch((error) => {
      if (loaded.get(family) === pending) loaded.delete(family);
      throw error;
    });
  loaded.set(family, pending);
  return pending;
}

function loadSingleFont(
  ref: PackRef & { variant?: string },
  requested?: string,
): Promise<void> {
  const { id, family } = getFontVariant(ref.id, requested ?? ref.variant, ref.variant);
  const asset = fontAssets[ref.id]?.[id];
  if (!asset) throw new Error(`No font asset for ${ref.id}/${id}`);
  return loadOnce(family, asset);
}

export async function loadFont(
  layout: MushafLayout,
  page: number,
  variant?: string,
): Promise<void> {
  const fonts = getLayout(layout)?.fonts;
  if (!fonts) throw new Error(`No font loader for layout: ${layout}`);
  if (fonts.text.strategy === "single") {
    await loadSingleFont(fonts.text, variant);
    if (fonts.ayah) await loadSingleFont(fonts.ayah);
    return;
  }

  const asset = fontAssets[fonts.text.id]?.[page];
  if (!asset) throw new Error(`No font asset for ${layout}/p${page}`);
  await loadOnce(`QuranFont-${layout}-p${page}`, asset);
}

export async function loadBismillahFont(layout: MushafLayout): Promise<void> {
  if (usesGlobalFont(layout)) return;
  return loadFont(layout, 1);
}

export async function loadSurahNameFont(
  id?: SurahNameFontId,
): Promise<void> {
  const font = getSurahNameFont(id);
  const asset = surahNameAssets[font.id];
  if (!asset) throw new Error(`No surah-name asset for ${font.id}`);
  // Faces with gaps (QUL has no Al-Fatiha glyph) fall back to the default
  // face per surah, so keep that face loaded alongside the requested one.
  const fallback = getSurahNameFont();
  if (fallback.id === font.id) return loadOnce(font.family, asset);
  const fallbackAsset = surahNameAssets[fallback.id];
  if (!fallbackAsset) {
    throw new Error(`No surah-name asset for ${fallback.id}`);
  }
  await Promise.all([
    loadOnce(font.family, asset),
    loadOnce(fallback.family, fallbackAsset),
  ]);
}

export async function loadAyatMarkerFont(
  layout: MushafLayout = "hafs-tanzil-unicode",
): Promise<void> {
  const ayah = getLayout(layout)?.fonts.ayah;
  if (!ayah) throw new Error(`No ayah marker font for layout: ${layout}`);
  return loadSingleFont(ayah);
}

/** Surah 1 -> "surah001", surah 114 -> "surah114" (or QUL's hyphenated form). */
export function surahNumberToFontCode(
  surahNumber: number,
  id?: SurahNameFontId,
): string {
  return surahNameCode(id, surahNumber);
}

/** Exposed for tests: clear the font load cache. */
export function __resetFontCacheForTests(): void {
  loaded.clear();
}