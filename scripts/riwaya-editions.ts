/**
 * The King Fahd editions this repository can build, pinned by content.
 *
 * Every value was measured from the published archive: the zip and DOCX
 * hashes, the TTF hash, and the counts the DOCX parser produces. A count that
 * drifts fails the build instead of shipping a silently different mushaf.
 */
import type { PrintPagesTotals } from "./kfgqpc-print-pages";

export type RiwayaEditionId = "qalun" | "duri" | "susi" | "shubah" | "bazzi";

export type RiwayaEdition = {
  id: RiwayaEditionId;
  packId: string;
  layoutId: string;
  textEdition: string;
  url: string;
  sha256: string;
  bytes: number;
  docx: { path: string; sha256: string; bytes: number };
  font: { path: string; sha256: string; bytes: number; family: string };
  /** How the print writes an ayah number. Duri 2.0 uses bare digits. */
  markers: "06dd" | "digits";
  expected: PrintPagesTotals & { codepoints: number };
  license: string;
};

const EULA = "King Fahd Complex EULA - use and unmodified distribution";

export const RIWAYA_EDITIONS: Record<RiwayaEditionId, RiwayaEdition> = {
  qalun: {
    id: "qalun",
    packId: "qalun-v30-604",
    layoutId: "qalun-madani-unicode",
    textEdition: "kfgqpc-qalun-v30",
    url: "https://fonts.qurancomplex.gov.sa/files/fonts/qalun-3.0.zip",
    sha256: "db8b4aa65797431af98fed3cfb5ed9b402c2f6adef3dbf631dc277f9e7884bae",
    bytes: 1_021_190,
    docx: {
      path: "qalun-3.0/KFGQPC Qalun V30.docx",
      sha256: "5ac38df2ca9ec1d2e9b33d79284cb2ac3bc861b5dd8a6c9be2559c1ef8130a07",
      bytes: 902_603,
    },
    font: {
      path: "qalun-3.0/KFGQPC Qalun V30.ttf",
      sha256: "8a9e3d5e098d861991022b80c4980f6ecacb540a7218aae0052ba82935238d36",
      bytes: 261_328,
      family: "KFGQPC Qalun V3",
    },
    markers: "06dd",
    expected: {
      pages: 604,
      lines: 9046,
      textLines: 8819,
      headers: 114,
      bismillah: 113,
      words: 77_427,
      ayahs: 6_214,
      codepoints: 81,
    },
    license: EULA,
  },
  duri: {
    id: "duri",
    packId: "duri-v20-604",
    layoutId: "duri-madani-unicode",
    textEdition: "kfgqpc-duri-v20",
    url: "https://fonts.qurancomplex.gov.sa/files/fonts/duri-2.0.zip",
    sha256: "89fe6773ada1a8c153d24005453fa8c183bc33919887664c102e5a9c9c2c5e67",
    bytes: 850_666,
    docx: {
      path: "UthmanicDouri V20.docx",
      sha256: "da8b19eaa9a5da6816696c5e8a9a71dd92e78902967b32972265706608fca41a",
      bytes: 723_272,
    },
    font: {
      path: "UthmanicDouri V20.ttf",
      sha256: "3a862f8e4ba9b7fd024e2b74981026eb5a901cb292e2b43766795112a35a6b45",
      bytes: 262_344,
      family: "KFGQPC Douri Uthmanic Script",
    },
    markers: "digits",
    expected: {
      pages: 604,
      lines: 9046,
      textLines: 8819,
      headers: 114,
      bismillah: 113,
      words: 77_425,
      ayahs: 6_217,
      codepoints: 83,
    },
    license: EULA,
  },
  susi: {
    id: "susi",
    packId: "susi-v30-604",
    layoutId: "susi-madani-unicode",
    textEdition: "kfgqpc-susi-v30",
    url: "https://fonts.qurancomplex.gov.sa/files/fonts/susi-3.0.zip",
    sha256: "18adbe3965b2836b88802e50f385cad244e3327fbc860d2e3a2cb4b29126acfb",
    bytes: 1_087_033,
    docx: {
      path: "susi-3.0/KFGQPC Susi V30.docx",
      sha256: "1a2e230d9d755c4da4509a374de0e3a80e7c2a3823a77bcd5b82d46fe727415f",
      bytes: 963_805,
    },
    font: {
      path: "susi-3.0/KFGQPC Susi V30.ttf",
      sha256: "307d92fed0c658e4361a522e2907529463831cebfd6c26b805060ab6b28938d1",
      bytes: 265_320,
      family: "KFGQPC Susi V3",
    },
    markers: "06dd",
    expected: {
      pages: 604,
      lines: 9046,
      textLines: 8819,
      headers: 114,
      bismillah: 113,
      words: 77_427,
      ayahs: 6_218,
      codepoints: 91,
    },
    license: EULA,
  },
  shubah: {
    id: "shubah",
    packId: "shubah-v30-604",
    layoutId: "shubah-madani-unicode",
    textEdition: "kfgqpc-shubah-v30",
    url: "https://fonts.qurancomplex.gov.sa/files/fonts/shubah-3.0.zip",
    sha256: "cc65fec3a9f5cd3f16d1369686183b19cfa7dd2d46f551e9933c5aa6d00f3e59",
    bytes: 825_959,
    docx: {
      path: "shubah-3.0/KFGQPC Shubah V30.docx",
      sha256: "bbf84f673d6248028f0a189f7b09b66d5dbe59871a179c75bb27c7c55f5a7f79",
      bytes: 704_244,
    },
    font: {
      path: "shubah-3.0/KFGQPC Shubah V30.ttf",
      sha256: "33d18146ea1a7f6bb61acf580697bb10f816a1273acbd72f2b069ab76c9d7b9b",
      bytes: 247_100,
      family: "KFGQPC Shubah V3",
    },
    markers: "06dd",
    expected: {
      pages: 604,
      lines: 9046,
      textLines: 8820,
      headers: 114,
      bismillah: 112,
      words: 77_432,
      ayahs: 6_236,
      codepoints: 81,
    },
    license: EULA,
  },
  bazzi: {
    id: "bazzi",
    packId: "bazzi-v30-604",
    layoutId: "bazzi-madani-unicode",
    textEdition: "kfgqpc-bazzi-v30",
    url: "https://fonts.qurancomplex.gov.sa/files/fonts/bazzi-3.0.zip",
    sha256: "2fba9493fc4d199a6de44566a7e9cea009a421df48d48499daefa10596be5340",
    bytes: 849_749,
    docx: {
      path: "bazzi-3.0/KFGQPC Bazzi V30.docx",
      sha256: "6315cc2c82f20d7c9288da9dc72605476f39de7865f25b47c1090925bbded9c1",
      bytes: 725_603,
    },
    font: {
      path: "bazzi-3.0/KFGQPC Bazzi V30.ttf",
      sha256: "af5c64eb81cef698f308312ade9a4d3de98a6e3d810aab33b54c7ac51289edf1",
      bytes: 251_392,
      family: "KFGQPC Bazzi V3",
    },
    markers: "06dd",
    expected: {
      pages: 604,
      lines: 9046,
      textLines: 8820,
      headers: 114,
      bismillah: 112,
      words: 77_429,
      ayahs: 6_220,
      codepoints: 86,
    },
    license: EULA,
  },
};

export const RIWAYA_EDITION_IDS = Object.keys(RIWAYA_EDITIONS) as RiwayaEditionId[];
