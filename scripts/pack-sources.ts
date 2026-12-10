import { existsSync, readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import type { PackSource } from "../src/core/packs";

const TEXT_PACKS_DIR = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "src",
  "data",
  "packs",
  "text",
);

/**
 * What `scripts/build-qf-tajweed-pack.ts` recorded about its fetch. The hash
 * cannot be a constant here: it is a property of the payload, not of the code.
 */
type QfProvenance = {
  endpoint?: string;
  fetchedAt?: string;
  payloadSha256?: string;
  strippedAscii?: { key: string; chars: string[] }[];
  glyphHints?: Record<string, number>;
};

function readProvenance(packId: string): QfProvenance | null {
  const path = join(TEXT_PACKS_DIR, packId, "provenance.json");
  if (!existsSync(path)) return null;
  return JSON.parse(readFileSync(path, "utf8")) as QfProvenance;
}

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
const qfTajweed = readProvenance("hafs-madani-604-tajweed");
const qfFetched = qfTajweed?.fetchedAt?.slice(0, 10);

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
        name: "DigitalKhatt",
        url: "https://github.com/DigitalKhatt",
        version: "committed binary, upstream revision not recorded (commit d1c9bcd)",
        license: "OFL-1.1",
        notes: "src/data/fonts/hafs-unicode/digitalkhatt.otf",
      },
      {
        layer: "font",
        name: "AyatQuran2-PVKGm (ayah marker glyphs)",
        // Upstream not recorded, so link the committed file rather than guess.
        url: "https://github.com/adelpro/open-quran-view/blob/main/src/data/fonts/hafs-unicode/AyatQuran2-PVKGm.ttf",
        version: "committed binary, upstream revision not recorded",
        license: "unverified",
        notes: "src/data/fonts/hafs-unicode/AyatQuran2-PVKGm.ttf",
      },
      {
        layer: "tajweed",
        name: "cpfair/quran-tajweed annotations",
        url: "https://github.com/cpfair/quran-tajweed",
        version: "commit 6689c33bf3d903d1ef75bef62a83750e0a5a7737",
        sha256: "151d616ad37a4cc21a80f20d5e1104c5b408375107ddd4d71247dea4c05ebf67",
        license:
          "no licence file at this commit; treated as all rights reserved - see THIRD-PARTY-NOTICES.md",
        notes:
          "Tanzil Uthmani 1.0.2 text (CC BY 3.0) is the alignment base; output src/data/tajweed/tajweed.json",
      },
    ],
  },
  "hafs-madani-604-tajweed": {
    // Task B decides the font side; the pack itself is text + ranges only.
    public: true,
    sources: [
      {
        layer: "text",
        name: "Quran Foundation Content API v4 (mushaf 1, text_uthmani_tajweed)",
        url: "https://apis.quran.foundation/content/api/v4/verses/by_page/{page}",
        version: qfFetched
          ? `mushaf=1, fetched ${qfFetched}`
          : "mushaf=1, built by scripts/build-qf-tajweed-pack.ts",
        sha256: qfTajweed?.payloadSha256,
        license:
          "Quran Foundation content terms - see THIRD-PARTY-NOTICES.md",
        notes:
          "word.text_uthmani_tajweed is parsed once into text + rule runs, and that same parse writes src/data/tajweed/tajweed-qf.json, so the offsets cannot drift from the page text. sha256 covers the canonical raw payload; the recipe and the fetch date are in provenance.json.",
      },
      {
        layer: "tajweed",
        name: "Quran Foundation tajweed markup (text_uthmani_tajweed)",
        url: "https://apis.quran.foundation/content/api/v4/verses/by_page/{page}",
        version: qfFetched
          ? `18 rules, profile hafs-qf-v1, fetched ${qfFetched}`
          : "18 rules, profile hafs-qf-v1",
        license:
          "Quran Foundation content terms - see THIRD-PARTY-NOTICES.md",
        notes:
          "custom-alef-maksora is a glyph hint, not a reading, and is dropped from the runs. One upstream word (32:3:3) carries a stray '>' inside the field; the build removes that character and records it in provenance.json.",
      },
    ],
  },
};
