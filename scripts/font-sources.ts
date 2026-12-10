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
type PinnedFont = {
  /** Direct file URL, or an archive when `archive`/`zip` is set. */
  url: string;
  /** Entry to extract from the .tgz before hashing (`package/arabic.otf`). */
  archive?: { path: string };
  /** Entry to extract from the ZIP before hashing (`UthmanicWarsh V21.ttf`). */
  zip?: { path: string };
  sha256: string;
  bytes: number;
  /** Redistributable licence text. Absent when the upstream ships none. */
  licenseUrl?: string;
  licenseSha256?: string;
  licenseBytes?: number;
};
type CommittedOnly = {
  url?: never;
  archive?: never;
  zip?: never;
  licenseUrl?: never;
  licenseSha256?: never;
  licenseBytes?: never;
};
type SingleFontSource = Omit<FontVariant, "bytes" | "sha256" | "coverage" | "selectable"> &
  (PinnedFont | CommittedOnly);

type FontPackSource =
  | PageFontSource
  | {
      strategy: "single";
      role: "text" | "ayah";
      default: string;
      variants: SingleFontSource[];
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

const AMIRI = {
  id: "amiri",
  label: "Amiri",
  family: "Amiri",
  file: "Amiri-Regular.ttf",
  format: "ttf",
  url: "https://raw.githubusercontent.com/google/fonts/main/ofl/amiri/Amiri-Regular.ttf",
  sha256: "ab391c4147d054c48976e98322ad0eefe1427aa0e0502a12a4c75d80a70cfcd7",
  bytes: 431116,
  license: "OFL-1.1",
  licenseUrl: "https://raw.githubusercontent.com/google/fonts/main/ofl/amiri/OFL.txt",
  licenseSha256: "72de68e5954f4fdd24702292ef5a32f003ca960ec9330dc86e5eefb5dffb9b22",
  licenseBytes: 4389,
} satisfies SingleFontSource;

const SCHEHERAZADE = {
  id: "scheherazade-new",
  label: "Scheherazade New",
  family: "Scheherazade New",
  file: "ScheherazadeNew-Regular.ttf",
  format: "ttf",
  url: "https://raw.githubusercontent.com/google/fonts/main/ofl/scheherazadenew/ScheherazadeNew-Regular.ttf",
  sha256: "794bac8dc9e83d1d620bc471ea694f5f31d0965ce8006490a79dfc51a2d283b3",
  bytes: 331504,
  license: "OFL-1.1",
  licenseUrl: "https://raw.githubusercontent.com/google/fonts/main/ofl/scheherazadenew/OFL.txt",
  licenseSha256: "5b9fd21ce2377fc542debebd9edfe1c48f2d3525e78a2a8abdba4a0ec3280163",
  licenseBytes: 4495,
} satisfies SingleFontSource;

const NOTO_NASKH = {
  id: "noto-naskh-arabic",
  label: "Noto Naskh Arabic",
  family: "Noto Naskh Arabic",
  // The variable file is what google/fonts publishes for this family; it is
  // committed under a static name because that is what the loader serves.
  file: "NotoNaskhArabic.ttf",
  format: "ttf",
  url: "https://raw.githubusercontent.com/google/fonts/main/ofl/notonaskharabic/NotoNaskhArabic%5Bwght%5D.ttf",
  sha256: "67b5a525a661b607971fbd3f96a81b89d3a768e74534fca84f18ac97e6fab72f",
  bytes: 307592,
  license: "OFL-1.1",
  licenseUrl: "https://raw.githubusercontent.com/google/fonts/main/ofl/notonaskharabic/OFL.txt",
  licenseSha256: "a7a5a25eb188bf1cd96982030d53e23c33485c69b1044a562254226857ee13af",
  licenseBytes: 4382,
} satisfies SingleFontSource;

/**
 * The complex's own EULA permits use, copying and distribution of the
 * unmodified font and forbids modification, subsetting, conversion and sale.
 * It is not a redistributable licence file, so the terms are quoted in
 * THIRD-PARTY-NOTICES.md and no `licenses/` text is committed for this face.
 */
const KFGQPC_HAFS = {
  id: "kfgqpc-hafs",
  label: "KFGQPC Uthmanic Script HAFS",
  family: "KFGQPC Hafs",
  file: "UthmanicHafs.otf",
  format: "otf",
  url: "https://registry.npmjs.org/kfgqpc-uthmanic-script-hafs-regular/-/kfgqpc-uthmanic-script-hafs-regular-1.0.0.tgz",
  archive: { path: "package/arabic.otf" },
  sha256: "59e20b2403687a67854fd199861abed3528068c035d2689898465d5faf39bb31",
  bytes: 246428,
  license: "KFGQPC EULA (use and unmodified distribution only)",
} satisfies SingleFontSource;

/**
 * The face the King Fahd Hafs print itself uses. Committed unmodified: the EULA
 * forbids conversion, subsetting and sale, so no WOFF2 and no per-page faces.
 */
const KFGQPC_HAFS_V30 = {
  id: "kfgqpc-hafs-v30",
  label: "KFGQPC Hafs V3.0",
  family: "KFGQPC Hafs V3",
  file: "KFGQPC-Hafs-V30.ttf",
  format: "ttf",
  license: "KFGQPC EULA (use and unmodified distribution only)",
} satisfies SingleFontSource;

/**
 * V21 is the print the QUD corpus matches: V30 moves to extended KFGQPC
 * codepoints and splits two tokens differently. The face ships as the TTF the
 * package contains, because the EULA forbids conversion and subsetting.
 */
const KFGQPC_WARSH = {
  id: "kfgqpc-warsh",
  label: "KFGQPC Uthmanic Script Warsh (V21)",
  family: "KFGQPC Warsh",
  file: "UthmanicWarsh.ttf",
  format: "ttf",
  url: "https://fonts.qurancomplex.gov.sa/files/fonts/warsh-2.1.zip",
  zip: { path: "UthmanicWarsh V21.ttf" },
  sha256: "57e48b5ac7bd7c17fb1f727853376dc9fd01e49d7cfad4dc851981991159cca1",
  bytes: 256132,
  license: "KFGQPC EULA (use and unmodified distribution only)",
} satisfies SingleFontSource;

export const FONT_SOURCES: Record<string, FontPackSource | undefined> = {
  ...QCF_FONT_SOURCES,
  "hafs-text": {
    strategy: "single",
    role: "text",
    default: "kfgqpc-hafs-v30",
    variants: [KFGQPC_HAFS_V30, AMIRI, SCHEHERAZADE, NOTO_NASKH],
    sources: [
      {
        layer: "font",
        name: "KFGQPC Hafs V3.0 (V30)",
        url: "https://fonts.qurancomplex.gov.sa/files/fonts/hafs-3.0.zip",
        version: "hafs-3.0.zip, member KFGQPC Hafs V30.ttf, 301,356 bytes",
        sha256: "c9dd7e71a454565b13d89e5e6f2663a918acb0a20a23eea31eccb32a3aeec47a",
        license: "KFGQPC EULA (use and unmodified distribution only)",
        notes: "Committed unmodified: no conversion, no subsetting, no WOFF2.",
      },
      ...[AMIRI, SCHEHERAZADE, NOTO_NASKH].map((face) => ({
        layer: "font" as const,
        name: face.label,
        url: face.url,
        version: `committed binary, sha256 ${face.sha256}`,
        sha256: face.sha256,
        license: face.license,
      })),
    ],
  },
  "hafs-unicode-text": {
    strategy: "single",
    role: "text",
    default: "amiri",
    variants: [AMIRI, SCHEHERAZADE, NOTO_NASKH, KFGQPC_HAFS],
    sources: [
      ...[AMIRI, SCHEHERAZADE, NOTO_NASKH, KFGQPC_HAFS].map((face) => ({
        layer: "font" as const,
        name: face.label,
        url: face.url,
        version: `committed binary, sha256 ${face.sha256}`,
        sha256: face.sha256,
        license: face.license,
      })),
      {
        layer: "font" as const,
        name: "Amiri / Scheherazade New / Noto Naskh Arabic (OFL text)",
        url: "https://raw.githubusercontent.com/google/fonts/main/ofl/amiri/OFL.txt",
        license: "OFL-1.1",
        notes: "Each face's OFL text is committed beside it in licenses/.",
      },
      {
        layer: "font" as const,
        name: "KFGQPC Uthmanic Script HAFS (EULA)",
        url: "https://fonts.qurancomplex.gov.sa",
        license: "KFGQPC EULA (use and unmodified distribution only)",
        notes:
          "No licence file is redistributable. The .tgz in the variant URL mirrors arabicfonts.net; package/arabic.otf is the face.",
      },
    ],
  },
  "warsh-text": {
    strategy: "single",
    role: "text",
    default: "kfgqpc-warsh",
    variants: [KFGQPC_WARSH, AMIRI, SCHEHERAZADE, NOTO_NASKH],
    sources: [
      {
        layer: "font",
        name: "KFGQPC Uthmanic Script Warsh (V21)",
        url: "https://fonts.qurancomplex.gov.sa/files/fonts/warsh-2.1.zip",
        version: "warsh-2.1.zip, member UthmanicWarsh V21.ttf, 256,132 bytes",
        sha256: "57e48b5ac7bd7c17fb1f727853376dc9fd01e49d7cfad4dc851981991159cca1",
        license: "KFGQPC EULA (use and unmodified distribution only)",
        notes:
          "Committed unmodified: the EULA forbids conversion, subsetting and sale, so no WOFF2 and no per-page faces. The face covers all 62 codepoints the Warsh text uses.",
      },
      ...[AMIRI, SCHEHERAZADE, NOTO_NASKH].map((face) => ({
        layer: "font" as const,
        name: face.label,
        url: face.url,
        version: `committed binary, sha256 ${face.sha256}`,
        sha256: face.sha256,
        license: face.license,
      })),
      {
        layer: "font" as const,
        name: "Amiri / Scheherazade New / Noto Naskh Arabic (OFL text)",
        url: "https://raw.githubusercontent.com/google/fonts/main/ofl/amiri/OFL.txt",
        license: "OFL-1.1",
        notes: "Each face's OFL text is committed beside it in licenses/.",
      },
    ],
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
