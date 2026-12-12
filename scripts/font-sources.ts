import type { FontVariant } from "../src/core/font-packs.shared";
import type { PackSource } from "../src/core/packs";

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

type FontPackSource = {
  strategy: "single";
  role: "text" | "ayah";
  default: string;
  variants: SingleFontSource[];
  sources: PackSource[];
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
  licenseSha256: "43a9d664d0d2551f5f446bfa9b7c50416e0bf0966ccfb830c7f2356ca9db6328",
  licenseBytes: 4401,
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
 * The rebuilt Warsh face. It draws the Arabic Extended-B letters of the V30
 * edition, which no earlier KFGQPC Warsh face carries. Committed unmodified,
 * for the same EULA reasons as Hafs.
 */
const KFGQPC_WARSH_V30 = {
  id: "kfgqpc-warsh-v30",
  label: "KFGQPC Warsh V30 (Warsh 3.0)",
  family: "KFGQPC Warsh V3",
  file: "KFGQPC-Warsh-V30.ttf",
  format: "ttf",
  url: "https://fonts.qurancomplex.gov.sa/files/fonts/warsh-3.0.zip",
  zip: { path: "warsh-3.0/KFGQPC Warsh V30.ttf" },
  sha256: "3bbbc5322c3f6d7db55747500d81ee3717431c56f830cf141afde957c6410675",
  bytes: 251240,
  license: "KFGQPC EULA (use and unmodified distribution only)",
} satisfies SingleFontSource;

/**
 * The King Fahd Qalun face. Same EULA as Hafs and Warsh: committed
 * unmodified, no WOFF2, no subsetting.
 */
const KFGQPC_QALUN_V30 = {
  id: "kfgqpc-qalun-v30",
  label: "KFGQPC Qalun V3.0",
  family: "KFGQPC Qalun V3",
  file: "KFGQPC-Qalun-V30.ttf",
  format: "ttf",
  url: "https://fonts.qurancomplex.gov.sa/files/fonts/qalun-3.0.zip",
  zip: { path: "qalun-3.0/KFGQPC Qalun V30.ttf" },
  sha256: "8a9e3d5e098d861991022b80c4980f6ecacb540a7218aae0052ba82935238d36",
  bytes: 261_328,
  license: "KFGQPC EULA (use and unmodified distribution only)",
} satisfies SingleFontSource;

const KFGQPC_SUSI_V30 = {
  id: "kfgqpc-susi-v30",
  label: "KFGQPC Susi V3.0",
  family: "KFGQPC Susi V3",
  file: "KFGQPC-Susi-V30.ttf",
  format: "ttf",
  url: "https://fonts.qurancomplex.gov.sa/files/fonts/susi-3.0.zip",
  zip: { path: "susi-3.0/KFGQPC Susi V30.ttf" },
  sha256: "307d92fed0c658e4361a522e2907529463831cebfd6c26b805060ab6b28938d1",
  bytes: 265_320,
  license: "KFGQPC EULA (use and unmodified distribution only)",
} satisfies SingleFontSource;

const KFGQPC_SHUBUH_V30 = {
  id: "kfgqpc-shubah-v30",
  label: "KFGQPC Shubah V3.0",
  family: "KFGQPC Shubah V3",
  file: "KFGQPC-Shubah-V30.ttf",
  format: "ttf",
  url: "https://fonts.qurancomplex.gov.sa/files/fonts/shubah-3.0.zip",
  zip: { path: "shubah-3.0/KFGQPC Shubah V30.ttf" },
  sha256: "33d18146ea1a7f6bb61acf580697bb10f816a1273acbd72f2b069ab76c9d7b9b",
  bytes: 247_100,
  license: "KFGQPC EULA (use and unmodified distribution only)",
} satisfies SingleFontSource;

const KFGQPC_BAZZI_V30 = {
  id: "kfgqpc-bazzi-v30",
  label: "KFGQPC Bazzi V3.0",
  family: "KFGQPC Bazzi V3",
  file: "KFGQPC-Bazzi-V30.ttf",
  format: "ttf",
  url: "https://fonts.qurancomplex.gov.sa/files/fonts/bazzi-3.0.zip",
  zip: { path: "bazzi-3.0/KFGQPC Bazzi V30.ttf" },
  sha256: "af5c64eb81cef698f308312ade9a4d3de98a6e3d810aab33b54c7ac51289edf1",
  bytes: 251_392,
  license: "KFGQPC EULA (use and unmodified distribution only)",
} satisfies SingleFontSource;

const KFGQPC_DOURI_V20 = {
  id: "kfgqpc-douri-v20",
  label: "KFGQPC Douri V2.0",
  family: "KFGQPC Douri Uthmanic Script",
  file: "KFGQPC-Douri-V20.ttf",
  format: "ttf",
  url: "https://fonts.qurancomplex.gov.sa/files/fonts/duri-2.0.zip",
  zip: { path: "UthmanicDouri V20.ttf" },
  sha256: "3a862f8e4ba9b7fd024e2b74981026eb5a901cb292e2b43766795112a35a6b45",
  bytes: 262_344,
  license: "KFGQPC EULA (use and unmodified distribution only)",
} satisfies SingleFontSource;

export const FONT_SOURCES: Record<string, FontPackSource | undefined> = {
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
  // One face only: the V30 text uses Arabic Extended-B, which the OFL faces in
  // warsh-text do not cover, and the V21 KFGQPC face does not carry either.
  "warsh-text": {
    strategy: "single",
    role: "text",
    default: "kfgqpc-warsh-v30",
    // Amiri and Amiri Quran are absent on purpose: they carry 62 and 60 of the
    // 73 codepoints this text uses (no Arabic Extended-B alefs), and the pack
    // ships only faces that draw every character.
    variants: [KFGQPC_WARSH_V30, SCHEHERAZADE, NOTO_NASKH],
    sources: [
      {
        layer: "font",
        name: "KFGQPC Warsh V30 (Warsh 3.0)",
        url: "https://fonts.qurancomplex.gov.sa/files/fonts/warsh-3.0.zip",
        version: "warsh-3.0.zip, member KFGQPC Warsh V30.ttf, 251,240 bytes",
        sha256: "3bbbc5322c3f6d7db55747500d81ee3717431c56f830cf141afde957c6410675",
        license: "KFGQPC EULA (use and unmodified distribution only)",
        notes:
          "Committed unmodified: the EULA forbids conversion, subsetting and sale, so no WOFF2. Covers all 85 codepoints of warsh-v30-604.",
      },
    ],
  },
  "qalun-text": {
    strategy: "single",
    role: "text",
    default: "kfgqpc-qalun-v30",
    // Amiri is absent on purpose: it covers 72 of this edition's 81 printed
    // codepoints, and the pack only ships faces that draw every character.
    variants: [KFGQPC_QALUN_V30, SCHEHERAZADE, NOTO_NASKH],
    sources: [
      {
        layer: "font",
        name: "KFGQPC Qalun V3.0 (Qalun 3.0)",
        url: "https://fonts.qurancomplex.gov.sa/files/fonts/qalun-3.0.zip",
        version: "qalun-3.0.zip, member KFGQPC Qalun V30.ttf, 261,328 bytes",
        sha256: "8a9e3d5e098d861991022b80c4980f6ecacb540a7218aae0052ba82935238d36",
        license: "KFGQPC EULA (use and unmodified distribution only)",
        notes: "Committed unmodified: no conversion, no subsetting, no WOFF2.",
      },
      ...[SCHEHERAZADE, NOTO_NASKH].map((face) => ({
        layer: "font" as const,
        name: face.label,
        url: face.url,
        version: `committed binary, sha256 ${face.sha256}`,
        sha256: face.sha256,
        license: face.license,
      })),
    ],
  },
  "susi-text": {
    strategy: "single",
    role: "text",
    default: "kfgqpc-susi-v30",
    // Amiri is absent: it covers 84 of this edition's 91 printed codepoints.
    variants: [KFGQPC_SUSI_V30, SCHEHERAZADE, NOTO_NASKH],
    sources: [
      {
        layer: "font",
        name: "KFGQPC Susi V3.0 (Susi 3.0)",
        url: "https://fonts.qurancomplex.gov.sa/files/fonts/susi-3.0.zip",
        version: "susi-3.0.zip, member KFGQPC Susi V30.ttf, 265,320 bytes",
        sha256: "307d92fed0c658e4361a522e2907529463831cebfd6c26b805060ab6b28938d1",
        license: "KFGQPC EULA (use and unmodified distribution only)",
        notes: "Committed unmodified: no conversion, no subsetting, no WOFF2.",
      },
      ...[SCHEHERAZADE, NOTO_NASKH].map((face) => ({
        layer: "font" as const,
        name: face.label,
        url: face.url,
        version: `committed binary, sha256 ${face.sha256}`,
        sha256: face.sha256,
        license: face.license,
      })),
    ],
  },
  "shubah-text": {
    strategy: "single",
    role: "text",
    default: "kfgqpc-shubah-v30",
    // Amiri covers all 81 printed codepoints of this edition.
    variants: [KFGQPC_SHUBUH_V30, AMIRI, SCHEHERAZADE, NOTO_NASKH],
    sources: [
      {
        layer: "font",
        name: "KFGQPC Shubah V3.0 (Shubah 3.0)",
        url: "https://fonts.qurancomplex.gov.sa/files/fonts/shubah-3.0.zip",
        version: "shubah-3.0.zip, member KFGQPC Shubah V30.ttf, 247,100 bytes",
        sha256: "33d18146ea1a7f6bb61acf580697bb10f816a1273acbd72f2b069ab76c9d7b9b",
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
  "bazzi-text": {
    strategy: "single",
    role: "text",
    default: "kfgqpc-bazzi-v30",
    // Amiri is absent: it covers 83 of this edition's 86 printed codepoints.
    variants: [KFGQPC_BAZZI_V30, SCHEHERAZADE, NOTO_NASKH],
    sources: [
      {
        layer: "font",
        name: "KFGQPC Bazzi V3.0 (Bazzi 3.0)",
        url: "https://fonts.qurancomplex.gov.sa/files/fonts/bazzi-3.0.zip",
        version: "bazzi-3.0.zip, member KFGQPC Bazzi V30.ttf, 251,392 bytes",
        sha256: "af5c64eb81cef698f308312ade9a4d3de98a6e3d810aab33b54c7ac51289edf1",
        license: "KFGQPC EULA (use and unmodified distribution only)",
        notes: "Committed unmodified: no conversion, no subsetting, no WOFF2.",
      },
      ...[SCHEHERAZADE, NOTO_NASKH].map((face) => ({
        layer: "font" as const,
        name: face.label,
        url: face.url,
        version: `committed binary, sha256 ${face.sha256}`,
        sha256: face.sha256,
        license: face.license,
      })),
    ],
  },
  "duri-text": {
    strategy: "single",
    role: "text",
    default: "kfgqpc-douri-v20",
    // Amiri covers all 83 printed codepoints of this edition.
    variants: [KFGQPC_DOURI_V20, AMIRI, SCHEHERAZADE, NOTO_NASKH],
    sources: [
      {
        layer: "font",
        name: "KFGQPC Douri V2.0 (Duri 2.0)",
        url: "https://fonts.qurancomplex.gov.sa/files/fonts/duri-2.0.zip",
        version: "duri-2.0.zip, member UthmanicDouri V20.ttf, 262,344 bytes",
        sha256: "3a862f8e4ba9b7fd024e2b74981026eb5a901cb292e2b43766795112a35a6b45",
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
      license: "unverified - all rights reserved in the font name table; shipped by project decision 2026-12-11",
    }],
    sources: [{
      layer: "font",
      name: "AyatQuran2-PVKGm (ayah marker glyphs)",
      url: "https://github.com/adelpro/open-quran-view/blob/aae624a71c5e4b0b4cb780ec851f5ac6b6591532/src/data/fonts/hafs-unicode/AyatQuran2-PVKGm.ttf",
      version: "committed binary, upstream revision not recorded",
      license:
        "unverified: the name table says 'Typeface (c) (free). <1445>. All Rights Reserved' beside quranb1og.blogspot.com; shipped by project decision 2026-12-11",
    }],
  },
};
