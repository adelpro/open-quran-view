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
