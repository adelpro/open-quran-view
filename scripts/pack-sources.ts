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
