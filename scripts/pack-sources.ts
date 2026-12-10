import type { PackSource } from "../src/core/packs";

/**
 * Upstreams behind each page pack. Copied verbatim into every generated
 * `manifest.json`, and rendered into `docs/data-sources.md`.
 *
 * Rules:
 * - `url` is a real, stable link to the upstream (project, release or endpoint).
 * - `version` pins the revision (commit, release, fetch date) where one exists.
 * - `license` is the upstream's stated terms, or `unverified` when the upstream
 *   publishes none. Never claim a licence the upstream does not grant.
 */

export const PACK_SOURCES: Record<string, { public?: boolean; sources: PackSource[] }> = {
  "hafs-madani-print-604": {
    sources: [
      {
        layer: "layout",
        name: "King Fahd Hafs V30 printed layout and text",
        url: "https://fonts.qurancomplex.gov.sa/files/fonts/hafs-3.0.zip",
        version: "hafs-3.0.zip, KFGQPC Hafs V30.docx",
        sha256: "6e54d8811c82d586fadc1558fede6170954508ec2456db52fe545646d6515676",
        license: "King Fahd Complex EULA - printed text and layout",
        notes: "the printed page exactly as published; no ahkam layer",
      },
    ],
  },
  "hafs-tanzil-604": {
    sources: [
      {
        layer: "layout",
        name: "King Fahd Hafs V30 printed layout",
        url: "https://fonts.qurancomplex.gov.sa/files/fonts/hafs-3.0.zip",
        version: "hafs-3.0.zip, KFGQPC Hafs V30.docx",
        sha256: "6e54d8811c82d586fadc1558fede6170954508ec2456db52fe545646d6515676",
        license: "King Fahd Complex EULA - layout coordinates only",
        notes: "604 pages, 9,046 line records, 8,820 text lines, 114 headers, 112 basmala lines",
      },
      {
        layer: "text",
        name: "Tanzil Quran Text (Uthmani), cpfair's copy",
        url: "https://github.com/cpfair/quran-tajweed/files/7281388/quran-uthmani.txt",
        version: "Tanzil Uthmani 1.0.2, pinned by SHA-256",
        sha256: "abe6447a5d29bb126383ba9120628060cf96dc9ef5b402a506fc251f6ed0b9a2",
        license: "CC-BY-3.0 with Tanzil terms",
        notes: "word text; the string the ahkam ranges are offsets into",
      },
      {
        layer: "tajweed",
        name: "cpfair/quran-tajweed annotations",
        url: "https://cdn.jsdelivr.net/gh/cpfair/quran-tajweed@6689c33bf3d903d1ef75bef62a83750e0a5a7737/output/tajweed.hafs.uthmani-pause-sajdah.json",
        version: "commit 6689c33bf3d903d1ef75bef62a83750e0a5a7737",
        sha256: "151d616ad37a4cc21a80f20d5e1104c5b408375107ddd4d71247dea4c05ebf67",
        license: "unverified - no licence file upstream; included by project decision 2026-12-12",
        notes: "70,085 ranges projected onto word spans",
      },
    ],
  },
  // The corpus is the QUD phonemizer's normalised King Fahd Warsh text, which
  // records no upstream licence. The pack is built and tested but stays
  // private until that is clarified in writing.
  "warsh-madani-print-604": {
    sources: [
      {
        layer: "text",
        name: "King Fahd Warsh V21 printed text",
        url: "https://fonts.qurancomplex.gov.sa/files/fonts/warsh-2.1.zip",
        version: "warsh-2.1.zip, UthmanicWarsh V21.docx",
        sha256: "647c7b737fdcde4dff854e6d6b8eebabe4c8c8adb96f3a289f4b0ea2a51c59d8",
        license: "King Fahd Complex EULA - printed text",
        notes: "the printed page exactly; no ahkam layer",
      },
    ],
  },
  "warsh-qud-604": {
    public: false,
    sources: [
      {
        layer: "text",
        name: "King Fahd Warsh word corpus (QUD normalised, tariq al-Azraq)",
        url: "https://api.github.com/repos/QUD-Technologies/quranic-phonemizer/git/blobs/bf2da89a116deed3caf32b8a62f085b1252e945d",
        version: "QUD blob bf2da89a116deed3caf32b8a62f085b1252e945d",
        sha256: "c65267308a52de126376c0fa9a3e1e04532e090c7eb578cc3d78c074f4b4302d",
        license: "unverified - QUD records no upstream licence for this corpus",
        notes:
          "6,214 ayat, 77,425 words, 62 codepoints, no basmala tokens. Word text only; the pack is private until the licence is resolved.",
      },
      {
        layer: "tajweed",
        name: "quranic-phonemizer 3.0.5 Warsh ahkam",
        url: "https://github.com/QUD-Technologies/quranic-phonemizer",
        version: "3.0.5, riwayah=warsh, tariq=al-azraq, canonDigest cfd0519a9e2f1d4a190a84ea7f83709b",
        sha256: "52af8dd130d4ea90e6c2a4f34a1cc9cea6d826b93de008f291ddbdbc1a71846f",
        license: "MIT",
        notes:
          "50,083 per-codepoint ranges over 6,136 ayat, 31 rules, projected onto the word spans they cover. The digest is of the LF-normalised file.",
      },
      {
        layer: "layout",
        name: "KFGQPC Madina Warsh printed lines (UthmanicWarsh V21.docx)",
        url: "https://fonts.qurancomplex.gov.sa/files/fonts/warsh-2.1.zip",
        version: "warsh-2.1.zip, DOCX sha256 647c7b737fdcde4dff854e6d6b8eebabe4c8c8adb96f3a289f4b0ea2a51c59d8",
        sha256: "45ee1b4f531060aeaca63e426f8ed3fcb8bcc991b0a0ea788d29bbb557b2e5f5",
        license: "KFGQPC EULA - free use and unmodified distribution",
        notes:
          "Word and page breaks only; no text is taken from the DOCX. 604 pages, 8,819 text lines, 114 surah headers, 113 basmala lines.",
      },
    ],
  },
  "hafs-uthmani-604": {
    sources: [
      {
        layer: "text",
        name: "Tanzil Quran Text (Uthmani), cpfair's copy",
        url: "https://github.com/cpfair/quran-tajweed/files/7281388/quran-uthmani.txt",
        version: "Tanzil Uthmani 1.0.2, pinned by SHA-256",
        sha256: "abe6447a5d29bb126383ba9120628060cf96dc9ef5b402a506fc251f6ed0b9a2",
        license: "CC-BY-3.0 with Tanzil terms",
        notes: "word text; the same string the ahkam ranges are offsets into",
      },
      {
        layer: "tajweed",
        name: "cpfair/quran-tajweed annotations",
        url: "https://cdn.jsdelivr.net/gh/cpfair/quran-tajweed@6689c33bf3d903d1ef75bef62a83750e0a5a7737/output/tajweed.hafs.uthmani-pause-sajdah.json",
        version: "commit 6689c33bf3d903d1ef75bef62a83750e0a5a7737",
        sha256: "151d616ad37a4cc21a80f20d5e1104c5b408375107ddd4d71247dea4c05ebf67",
        license: "unverified - no licence file upstream; included by project decision 2026-12-12",
        notes: "per-word ahkam ranges, projected from ayah offsets onto the word spans they cover",
      },
      {
        layer: "layout",
        name: "Quran Foundation printed-line grid (mushaf 5)",
        url: "https://apis.quran.foundation/content/api/v4/verses/by_page/{page}",
        version: "reused from the committed hafs-madani-604-unicode pack",
        license: "Quran Foundation content terms - see THIRD-PARTY-NOTICES.md",
        notes: "page, line and word ordinals only; no text taken from the API",
      },
    ],
  },
  "hafs-madani-604": {
    sources: [
      {
        layer: "text",
        name: "Quran Foundation Content API v4 (mushaf 1)",
        url: "https://apis.quran.foundation/content/api/v4/verses/by_page/{page}",
        version: "mushaf=1, fetched 2026-12-09",
        license: "Quran Foundation content terms - see THIRD-PARTY-NOTICES.md",
        notes:
          "word.code_v2 + word.text_qpc_hafs + line_number/page_number/position. Shared by hafs-v2 and hafs-v4.",
      },
      {
        layer: "font",
        name: "QCF V2 page fonts",
        url: "https://verses.quran.foundation/fonts/quran/hafs/v2/woff2/p{N}.woff2",
        version: "604 files, p1..p604",
        license: "unverified - Quran Foundation asset, no licence file published",
        notes: "Not part of the page pack; shipped under src/data/fonts/hafs-v2",
      },
      {
        layer: "font",
        name: "QCF V4 COLRv1 page fonts",
        url: "https://verses.quran.foundation/fonts/quran/hafs/v4/colrv1/woff2/p{N}.woff2",
        version: "604 files, p1..p604",
        license: "unverified - Quran Foundation asset, no licence file published",
        notes: "Colours are painted by the font; the tajweed prop is a no-op",
      },
    ],
  },
  "hafs-madani-604-unicode": {
    sources: [
      {
        layer: "text",
        name: "Quran Foundation Content API v4 (mushaf 5, QPC Hafs)",
        url: "https://apis.quran.foundation/content/api/v4/verses/by_page/{page}",
        version: "mushaf=5, fetched 2026-12-09",
        license: "Quran Foundation content terms - see THIRD-PARTY-NOTICES.md",
        notes: "word.text_qpc_hafs",
      },
      {
        layer: "font",
        name: "AyatQuran2-PVKGm (ayah marker glyphs)",
        // Upstream not recorded, so link the committed file rather than guess.
        url: "https://github.com/adelpro/open-quran-view/blob/main/src/data/fonts/hafs-unicode/AyatQuran2-PVKGm.ttf",
        version: "committed binary, upstream revision not recorded",
        license: "unverified",
        notes:
          "src/data/packs/fonts/ayah-quran-2/ayat-quran-2.ttf. Word faces are recorded in the hafs-unicode-text pack.",
      },
    ],
  },
};
