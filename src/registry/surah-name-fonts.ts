/**
 * The bundled surah-name ligature faces. The renderer prints a code
 * (`surah001`) and the font substitutes the calligraphy, so a face is a
 * family name, a code style and the files that back it.
 *
 * v4 stays the default: existing callers pass nothing and keep the exact
 * family and code they always drew.
 */
export type SurahNameFontId = "v4" | "v2" | "qul";

export type SurahNameFontDescriptor = {
  id: SurahNameFontId;
  label: string;
  family: string;
  /** TTF file in `src/data/shared`. */
  file: string;
  /** Face the browser loads: woff2 when the set shipped one, else the ttf. */
  webFile: string;
  codeStyle: "plain" | "hyphen";
  /** Surahs this face cannot draw; they fall back to the default face. */
  missingSurahs: readonly number[];
  license: string;
  licenseUrl?: string;
};

export const DEFAULT_SURAH_NAME_FONT: SurahNameFontId = "v4";

export const SURAH_NAME_FONTS: Record<
  SurahNameFontId,
  SurahNameFontDescriptor
> = {
  v4: {
    id: "v4",
    label: "Mushaf V4",
    family: "SurahNameFont",
    file: "surah-name-v4.ttf",
    webFile: "surah-name-v4.woff2",
    codeStyle: "plain",
    missingSurahs: [],
    license: "unrecorded",
  },
  v2: {
    id: "v2",
    label: "KFGQPC V2",
    family: "SurahNameV2",
    file: "surah-name-v2.ttf",
    // No woff2 for this face; the 580 KB ttf is cached and opt-in.
    webFile: "surah-name-v2.ttf",
    codeStyle: "plain",
    missingSurahs: [],
    license: "KFGQPC",
    licenseUrl: "https://fonts.quran.ws/fonts/surah-name-v2",
  },
  qul: {
    id: "qul",
    label: "QUL header",
    family: "SurahNameQul",
    file: "header-surah-name.ttf",
    webFile: "header-surah-name.woff2",
    codeStyle: "hyphen",
    // The font has no Al-Fatiha glyph; page 1 must never show tofu.
    missingSurahs: [1],
    license: "CC BY 4.0",
    licenseUrl:
      "https://qul.tarteel.ai/resources/font/surah-name-header-font",
  },
};

const FONT_ORDER: readonly SurahNameFontId[] = ["v4", "v2", "qul"];

export function listSurahNameFonts(): SurahNameFontDescriptor[] {
  return FONT_ORDER.map((id) => SURAH_NAME_FONTS[id]);
}

/** A stored id from an older build must resolve, never throw. */
export function getSurahNameFont(
  id?: string | null,
): SurahNameFontDescriptor {
  if (id && Object.prototype.hasOwnProperty.call(SURAH_NAME_FONTS, id)) {
    return SURAH_NAME_FONTS[id as SurahNameFontId];
  }
  return SURAH_NAME_FONTS[DEFAULT_SURAH_NAME_FONT];
}

/** `surah001` for the plain faces, `surah-002` for QUL. */
export function surahNameCode(
  fontId: string | undefined,
  surahNumber: number,
): string {
  const font = getSurahNameFont(fontId);
  const digits = String(surahNumber).padStart(3, "0");
  return font.codeStyle === "hyphen" ? `surah-${digits}` : `surah${digits}`;
}

/** The family and code a header should draw, applying the face's gaps. */
export function resolveSurahName(
  fontId: string | undefined,
  surahNumber: number,
): { family: string; code: string } {
  const requested = getSurahNameFont(fontId);
  const font = requested.missingSurahs.includes(surahNumber)
    ? SURAH_NAME_FONTS[DEFAULT_SURAH_NAME_FONT]
    : requested;
  return {
    family: font.family,
    code: surahNameCode(font.id, surahNumber),
  };
}
