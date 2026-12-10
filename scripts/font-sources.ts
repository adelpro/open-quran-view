import type { FontPackManifest, FontVariant } from "../src/core/font-packs.shared";
import type { PackSource } from "../src/core/packs";

type PageFontFile = Extract<FontPackManifest, { strategy: "per-page" }>["files"][number];
type FontPackSource = { sources: PackSource[] } & (
  | {
      strategy: "per-page";
      files: Record<PageFontFile["platform"], (page: number) => string>;
    }
  | {
      strategy: "single";
      role: "text" | "ayah";
      default: string;
      variants: Omit<FontVariant, "bytes" | "sha256">[];
    }
);

function qcfPageFonts(name: string, upstreamPath: string): FontPackSource {
  return {
    strategy: "per-page",
    files: {
      web: (page) => `web/p${page}.woff2`,
      rn: (page) => `rn/p${page}.ttf`,
    },
    sources: [{
      layer: "font",
      name,
      url: `https://verses.quran.foundation/fonts/quran/hafs/${upstreamPath}/woff2/p{N}.woff2`,
      version: "604 pages, p1..p604",
      license: "unverified - Quran Foundation asset, no licence file published",
      notes: "Web WOFF2 originals and the corresponding TTF conversions for React Native.",
    }],
  };
}

export const FONT_SOURCES: Record<string, FontPackSource | undefined> = {
  "hafs-qcf-v2-pages": qcfPageFonts("QCF V2 page fonts", "v2"),
  "hafs-qcf-v4-pages": qcfPageFonts("QCF V4 COLRv1 page fonts", "v4/colrv1"),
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
