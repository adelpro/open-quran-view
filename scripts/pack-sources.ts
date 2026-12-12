import type { PackSource } from "../src/core/packs";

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
        license: "CC BY 4.0 - declared in the cpfair/quran-tajweed README; attribution required",
        notes: "70,085 ranges projected onto word spans",
      },
    ],
  },
  // The rebuilt King Fahd Warsh edition. The grid is inherited from
  // warsh-qud-604 because the V30 DOCX line breaks do not record printed
  // lines; the ahkam layer is carried over by letter alignment, not recomputed.
  "warsh-v30-604": {
    public: true,
    sources: [
      {
        layer: "text",
        name: "King Fahd Warsh V30 (Warsh 3.0)",
        url: "https://fonts.qurancomplex.gov.sa/files/fonts/warsh-3.0.zip",
        version: "warsh-3.0.zip, member KFGQPC Warsh V30.docx",
        sha256: "e5d46d18336b16eb8d8e3a2585ed5cb7fe9c91b9149a43d7b319069c43fb0777",
        license: "King Fahd Complex EULA - use and unmodified distribution",
        notes:
          "6,214 ayat, 77,427 words, 73 codepoints. Two words are split where V21 joins them, at 27:20 and 36:21.",
      },
      {
        layer: "tajweed",
        name: "quranic-phonemizer 3.0.5 Warsh ahkam (re-projected)",
        url: "https://github.com/QUD-Technologies/quranic-phonemizer",
        version: "3.0.5, riwayah=warsh, tariq=al-azraq, canonDigest cfd0519a9e2f1d4a190a84ea7f83709b",
        sha256: "52af8dd130d4ea90e6c2a4f34a1cc9cea6d826b93de008f291ddbdbc1a71846f",
        license: "MIT",
        notes:
          "50,083 ranges carried from warsh-qud-604 by base-letter alignment (scripts/warsh-v30-align.ts), not recomputed on the V30 characters.",
      },
      {
        layer: "layout",
        name: "KFGQPC Madina Warsh printed grid (inherited from warsh-qud-604)",
        url: "https://fonts.qurancomplex.gov.sa/files/fonts/warsh-2.1.zip",
        version: "warsh-2.1.zip, DOCX sha256 647c7b737fdcde4dff854e6d6b8eebabe4c8c8adb96f3a289f4b0ea2a51c59d8",
        sha256: "45ee1b4f531060aeaca63e426f8ed3fcb8bcc991b0a0ea788d29bbb557b2e5f5",
        license: "KFGQPC EULA - layout coordinates only",
        notes: "604 pages, 9,046 line records, 8,819 text lines, 114 headers, 113 basmala lines.",
      },
    ],
  },
  "warsh-v30-print-604": {
    public: true,
    sources: [
      {
        layer: "text",
        name: "King Fahd Warsh V30 (Warsh 3.0), printed page",
        url: "https://fonts.qurancomplex.gov.sa/files/fonts/warsh-3.0.zip",
        version: "warsh-3.0.zip, member KFGQPC Warsh V30.docx",
        sha256: "e5d46d18336b16eb8d8e3a2585ed5cb7fe9c91b9149a43d7b319069c43fb0777",
        license: "King Fahd Complex EULA - use and unmodified distribution",
        notes: "the same characters as warsh-v30-604 with the ahkam layer removed",
      },
      {
        layer: "layout",
        name: "KFGQPC Madina Warsh printed grid (inherited)",
        url: "https://fonts.qurancomplex.gov.sa/files/fonts/warsh-2.1.zip",
        version: "warsh-2.1.zip, DOCX sha256 647c7b737fdcde4dff854e6d6b8eebabe4c8c8adb96f3a289f4b0ea2a51c59d8",
        sha256: "45ee1b4f531060aeaca63e426f8ed3fcb8bcc991b0a0ea788d29bbb557b2e5f5",
        license: "KFGQPC EULA - layout coordinates only",
      },
    ],
  },
  "qalun-v30-604": {
    public: true,
    sources: [
      {
        layer: "text",
        name: "King Fahd Qalun V30 (Qalun 3.0)",
        url: "https://fonts.qurancomplex.gov.sa/files/fonts/qalun-3.0.zip",
        version: "qalun-3.0.zip, member KFGQPC Qalun V30.docx",
        sha256: "db8b4aa65797431af98fed3cfb5ed9b402c2f6adef3dbf631dc277f9e7884bae",
        license: "King Fahd Complex EULA - use and unmodified distribution",
        notes: "6,214 ayat, 77,427 words, 81 codepoints. Printed text and layout.",
      },
    ],
  },
  "susi-v30-604": {
    public: true,
    sources: [
      {
        layer: "text",
        name: "King Fahd Susi V30 (Susi 3.0)",
        url: "https://fonts.qurancomplex.gov.sa/files/fonts/susi-3.0.zip",
        version: "susi-3.0.zip, member KFGQPC Susi V30.docx",
        sha256: "18adbe3965b2836b88802e50f385cad244e3327fbc860d2e3a2cb4b29126acfb",
        license: "King Fahd Complex EULA - use and unmodified distribution",
        notes: "6,218 ayat, 77,427 words, 91 codepoints. Printed text and layout.",
      },
    ],
  },
  "shubah-v30-604": {
    public: true,
    sources: [
      {
        layer: "text",
        name: "King Fahd Shubah V30 (Shubah 3.0)",
        url: "https://fonts.qurancomplex.gov.sa/files/fonts/shubah-3.0.zip",
        version: "shubah-3.0.zip, member KFGQPC Shubah V30.docx",
        sha256: "cc65fec3a9f5cd3f16d1369686183b19cfa7dd2d46f551e9933c5aa6d00f3e59",
        license: "King Fahd Complex EULA - use and unmodified distribution",
        notes: "6,236 ayat, 77,432 words, 81 codepoints, 112 basmala lines. Printed text and layout.",
      },
    ],
  },
  "bazzi-v30-604": {
    public: true,
    sources: [
      {
        layer: "text",
        name: "King Fahd Bazzi V30 (Bazzi 3.0)",
        url: "https://fonts.qurancomplex.gov.sa/files/fonts/bazzi-3.0.zip",
        version: "bazzi-3.0.zip, member KFGQPC Bazzi V30.docx",
        sha256: "2fba9493fc4d199a6de44566a7e9cea009a421df48d48499daefa10596be5340",
        license: "King Fahd Complex EULA - use and unmodified distribution",
        notes: "6,220 ayat, 77,429 words, 86 codepoints, 112 basmala lines. Printed text and layout.",
      },
    ],
  },
  "duri-v20-604": {
    public: true,
    sources: [
      {
        layer: "text",
        name: "King Fahd Duri V20 (Duri 2.0)",
        url: "https://fonts.qurancomplex.gov.sa/files/fonts/duri-2.0.zip",
        version: "duri-2.0.zip, member UthmanicDouri V20.docx",
        sha256: "89fe6773ada1a8c153d24005453fa8c183bc33919887664c102e5a9c9c2c5e67",
        license: "King Fahd Complex EULA - use and unmodified distribution",
        notes: "6,217 ayat, 77,425 words, 83 codepoints. Ayat are numbered with bare digits, not U+06DD.",
      },
    ],
  }
};
