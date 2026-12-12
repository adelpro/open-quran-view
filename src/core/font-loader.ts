import { getLayout, usesGlobalFont } from "../registry/layouts";
import type { PackRef } from "../registry/types";
import { getFontFileUrl, loadFontPack, pickFontVariant } from "./font-packs";
import { getDataBaseUrl } from "./packs";
import { getFontVariant, listFontVariants } from "./static/font-defaults";
import { getSurahNameFontUrl as getSurahNameFontUrlStatic } from "./static/data";
import type { MushafLayout } from "./types";
import {
  getSurahNameFont,
  surahNameCode,
  type SurahNameFontId,
} from "../registry/surah-name-fonts";

interface GlobalWithFonts {
  fonts?: FontFaceSet;
}

const singleFonts = new Map<string, Promise<void>>();

async function registerFont(family: string, source: string | ArrayBuffer): Promise<void> {
  const fontFace = new FontFace(family, source);
  await fontFace.load();

  if (typeof document !== "undefined" && document.fonts) {
    document.fonts.add(fontFace);
  } else {
    (globalThis as GlobalWithFonts).fonts?.add(fontFace);
  }
}

function loadOnce(family: string, load: () => Promise<void>): Promise<void> {
  const cached = singleFonts.get(family);
  if (cached) return cached;
  const pending = load().catch((error) => {
    singleFonts.delete(family);
    throw error;
  });
  singleFonts.set(family, pending);
  return pending;
}

function fetchFont(family: string, url: string): Promise<void> {
  return loadOnce(family, async () => {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(
        `Failed to load ${family} font from ${url}: ${response.status} ${response.statusText}`,
      );
    }
    await registerFont(family, await response.arrayBuffer());
  });
}

/**
 * An opt-in riwaya's faces are not in the package: its manifest and files come
 * from the same base URL as its text pack.
 */
async function loadRemoteFont(
  ref: PackRef & { variant?: string },
  requested?: string,
): Promise<void> {
  const base = getDataBaseUrl();
  if (!base) {
    throw new Error(
      `Font pack ${ref.id} is not bundled. Call setDataBaseUrl() with its pack root before loading ${ref.id}.`,
    );
  }
  const manifest = await loadFontPack(ref);
  if (!manifest) {
    throw new Error(`Font pack ${ref.id} is not available under ${base}`);
  }
  const variant = pickFontVariant(manifest, requested);
  return fetchFont(variant.family, `${base}${ref.id}/${variant.file}`);
}

function loadSingleFont(
  ref: PackRef & { variant?: string },
  requested?: string,
): Promise<void> {
  const wanted = requested ?? ref.variant;
  if (listFontVariants(ref.id).length === 0) return loadRemoteFont(ref, wanted);
  const { id, family } = getFontVariant(ref.id, wanted, ref.variant);
  return fetchFont(family, getFontFileUrl(ref.id, id));
}

export function surahNumberToFontCode(
  surahNumber: number,
  id?: SurahNameFontId,
): string {
  return surahNameCode(id, surahNumber);
}

export async function getSurahNameFontBuffer(
  id?: SurahNameFontId,
): Promise<ArrayBuffer> {
  const fontUrl = getSurahNameFontUrlStatic(getSurahNameFont(id).id);
  const response = await fetch(fontUrl);
  if (!response.ok) {
    throw new Error(
      `Failed to load surah-name font from ${fontUrl}: ${response.status} ${response.statusText}`,
    );
  }
  return response.arrayBuffer();
}

export async function getSurahNameFontUrl(
  id?: SurahNameFontId,
): Promise<string> {
  return getSurahNameFontUrlStatic(getSurahNameFont(id).id);
}

export async function loadSurahNameFont(
  id?: SurahNameFontId,
): Promise<void> {
  const font = getSurahNameFont(id);
  return loadOnce(font.family, async () => {
    const url = await getSurahNameFontUrl(font.id);
    await registerFont(font.family, `url(${url})`);
  });
}

/**
 * Loads the ayah-marker face a layout draws its end markers with. The default
 * keeps the historical call shape; every global-font layout passes its own id.
 */
export async function loadAyatMarkerFont(
  layout: MushafLayout = "hafs-tanzil-unicode",
): Promise<void> {
  const ayah = getLayout(layout)?.fonts.ayah;
  if (!ayah) throw new Error(`No ayah marker font for layout: ${layout}`);
  return loadSingleFont(ayah);
}

export async function getFontBuffer(
  layout: MushafLayout,
  page: number,
): Promise<ArrayBuffer> {
  if (!layout) {
    console.error(
      `OpenQuranView Error: 'layout' is undefined for page ${page}`,
    );
    throw new Error("Layout is required to load fonts.");
  }
  if (!page) {
    console.error(`OpenQuranView Error: 'page' is undefined`);
    throw new Error("Page number is required.");
  }

  const fontUrl = getFontUrl(layout, page);
  const response = await fetch(fontUrl);
  if (!response.ok) {
    throw new Error(
      `Failed to load font. \nExpected: ${fontUrl} \nStatus: ${response.status}`,
    );
  }

  return response.arrayBuffer();
}

export function getFontUrl(layout: MushafLayout, page: number): string {
  const ref = getLayout(layout)?.fonts.text;
  if (ref?.strategy !== "per-page") throw new Error(`Font not found: ${layout}/${page}`);
  return getFontFileUrl(ref.id, page);
}

export async function loadFont(
  layout: MushafLayout,
  page: number,
  variant?: string,
): Promise<void> {
  const fonts = getLayout(layout)?.fonts;
  if (fonts?.text.strategy === "single") {
    await loadSingleFont(fonts.text, variant);
    if (fonts.ayah) await loadSingleFont(fonts.ayah);
    return;
  }

  await registerFont("QuranFont", `url(${getFontUrl(layout, page)})`);
}

export async function loadBismillahFont(layout: MushafLayout): Promise<void> {
  if (usesGlobalFont(layout)) return;
  await registerFont("BismillahFont", `url(${getFontUrl(layout, 1)})`);
}

export async function preloadAllFonts(layout: MushafLayout): Promise<void> {
  for (let page = 1; page <= 604; page++) {
    await loadFont(layout, page);
  }
}
