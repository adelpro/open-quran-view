import { getLayout, LAYOUTS, usesGlobalFont } from "../registry/layouts";
import type { PackRef } from "../registry/types";
import { getDefaultFontVariant } from "./static/font-defaults";
import { staticFonts } from "./static/fonts";
import { getSurahNameFontUrl as getSurahNameFontUrlStatic } from "./static/data";
import type { MushafLayout } from "./types";

interface GlobalWithFonts {
  fonts?: FontFaceSet;
}

type FontUrls = Record<string, Record<string | number, string | undefined> | undefined>;
const fontUrls: FontUrls = staticFonts;
const singleFonts = new Map<string, Promise<void>>();
const unicodeFonts = LAYOUTS["hafs-unicode"].fonts;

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

function loadSingleFont(ref: PackRef): Promise<void> {
  const { id, family } = getDefaultFontVariant(ref.id);
  const url = fontUrls[ref.id]?.[id];
  if (!url) throw new Error(`Font not found: ${ref.id}/${id}`);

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

export function surahNumberToFontCode(surahNumber: number): string {
  return `surah${String(surahNumber).padStart(3, "0")}`;
}

export async function getSurahNameFontBuffer(): Promise<ArrayBuffer> {
  const fontUrl = getSurahNameFontUrlStatic();
  const response = await fetch(fontUrl);
  if (!response.ok) {
    throw new Error(
      `Failed to load surah-name font from ${fontUrl}: ${response.status} ${response.statusText}`,
    );
  }
  return response.arrayBuffer();
}

export async function getSurahNameFontUrl(): Promise<string> {
  return getSurahNameFontUrlStatic();
}

export async function loadSurahNameFont(): Promise<void> {
  return loadOnce("SurahNameFont", async () => {
    const url = await getSurahNameFontUrl();
    await registerFont("SurahNameFont", `url(${url})`);
  });
}

export async function loadDigitalKhattFont(): Promise<void> {
  return loadSingleFont(unicodeFonts.text);
}

export async function loadAyatMarkerFont(): Promise<void> {
  return loadSingleFont(unicodeFonts.ayah);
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
  const url = ref?.strategy === "per-page" ? fontUrls[ref.id]?.[page] : undefined;
  if (!url) throw new Error(`Font not found: ${layout}/${page}`);
  return url;
}

export async function loadFont(layout: MushafLayout, page: number): Promise<void> {
  const fonts = getLayout(layout)?.fonts;
  if (fonts?.text.strategy === "single") {
    await loadSingleFont(fonts.text);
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