import type { FontPackManifest, FontVariant } from "../src/core/font-packs.shared";
import type { PackSource } from "../src/core/packs";

type PageFontFile = Extract<FontPackManifest, { strategy: "per-page" }>["files"][number];
type FontPlatform = PageFontFile["platform"];
type PageFontSource = {
  strategy: "per-page";
  files: Record<FontPlatform, (page: number) => string>;
  upstream: Record<FontPlatform, string>;
  sources: PackSource[];
};
type FontPackSource =
  | PageFontSource
  | {
      strategy: "single";
      role: "text" | "ayah";
      default: string;
      variants: Omit<FontVariant, "bytes" | "sha256">[];
      sources: PackSource[];
    };

const QURAN_FONT_LICENSE = "unverified - Quran Foundation asset, no licence file published";
const V2_LEGACY_TTF = "https://static.qurancdn.com/fonts/quran/hafs/v2/ttf/p{N}.ttf";
const V2_LEGACY_WOFF2 = "https://static.qurancdn.com/fonts/quran/hafs/v2/woff2/p{N}.woff2";

function qcfPageFonts(
  name: string,
  upstreamPath: string,
  additionalSources: PackSource[],
): PageFontSource {
  const base = `https://verses.quran.foundation/fonts/quran/hafs/${upstreamPath}`;
  const upstream = {
    web: `${base}/woff2/p{N}.woff2`,
    rn: `${base}/ttf/p{N}.ttf`,
  };
  return {
    strategy: "per-page",
    files: {
      web: (page) => `web/p${page}.woff2`,
      rn: (page) => `rn/p${page}.ttf`,
    },
    upstream,
    sources: [{
      layer: "font",
      name: `${name} (WOFF2)`,
      url: upstream.web,
      license: QURAN_FONT_LICENSE,
      notes: "Web files and input to local RN conversions when recorded on the file.",
    }, {
      layer: "font",
      name: `${name} (direct TTF)`,
      url: upstream.rn,
      license: QURAN_FONT_LICENSE,
      notes: "RN download endpoint. The per-file source identifies the acquired bytes.",
    }, ...additionalSources],
  };
}

export function fontSourceUrl(template: string, page: number): string {
  return template.replace("{N}", String(page));
}

export const QCF_FONT_SOURCES = {
  "hafs-qcf-v2-pages": qcfPageFonts("QCF V2 page fonts", "v2", [{
    layer: "font",
    name: "QCF V2 page fonts (legacy Quran CDN TTF)",
    url: V2_LEGACY_TTF,
    license: QURAN_FONT_LICENSE,
  }, {
    layer: "font",
    name: "QCF V2 page fonts (legacy Quran CDN WOFF2)",
    url: V2_LEGACY_WOFF2,
    license: QURAN_FONT_LICENSE,
  }]),
  "hafs-qcf-v4-pages": qcfPageFonts("QCF V4 COLRv1 page fonts", "v4/colrv1", [{
    layer: "font",
    name: "QCF V4 COLRv1 page fonts (repository archive)",
    url: "https://github.com/adelpro/open-quran-view",
    license: QURAN_FONT_LICENSE,
    notes:
      "Some committed fonts differ from current CDN responses. The per-file URLs pin their exact " +
      "archived WOFF2 or TTF bytes; the original acquisition method of those archived TTFs is not independently verified.",
  }]),
};

export const FONT_SOURCES: Record<string, FontPackSource | undefined> = {
  ...QCF_FONT_SOURCES,
  "hafs-unicode-text": {
    strategy: "single",
    role: "text",
    default: "digitalkhatt-madina",
    variants: [{
      id: "digitalkhatt-madina",
      label: "DigitalKhatt Madina",
      family: "DigitalKhatt",
      file: "digitalkhatt-madina.otf",
      format: "otf",
      license: "OFL-1.1",
    }],
    sources: [{
      layer: "font",
      name: "DigitalKhatt",
      url: "https://github.com/DigitalKhatt",
      version: "committed binary, upstream revision not recorded (commit d1c9bcd)",
      license: "OFL-1.1",
    }],
  },
  "ayah-quran-2": {
    strategy: "single",
    role: "ayah",
    default: "ayat-quran-2",
    variants: [{
      id: "ayat-quran-2",
      label: "AyatQuran2",
      family: "AyatMarker",
      file: "ayat-quran-2.ttf",
      format: "ttf",
      license: "unverified",
    }],
    sources: [{
      layer: "font",
      name: "AyatQuran2-PVKGm (ayah marker glyphs)",
      url: "https://github.com/adelpro/open-quran-view/blob/aae624a71c5e4b0b4cb780ec851f5ac6b6591532/src/data/fonts/hafs-unicode/AyatQuran2-PVKGm.ttf",
      version: "committed binary, upstream revision not recorded",
      license: "unverified",
    }],
  },
};
