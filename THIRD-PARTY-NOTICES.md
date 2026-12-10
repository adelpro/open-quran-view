# Third-party notices

open-quran-view is MIT licensed. The data and fonts it renders are not: each
layer below belongs to its upstream and keeps its own terms. This file records
what is bundled, where it came from and what its licence status actually is.

Machine-readable sources for each page pack live next to the data in
`src/data/pages/<layout>/manifest.json` and are also rendered into
[docs/data-sources.md](docs/data-sources.md). If the two ever disagree, the
manifest is authoritative for a pack and this file is authoritative for the
project's own assessment.

Status values:

- **declared** â€” the upstream publishes a licence and it is quoted here.
- **unverified** â€” no licence file or statement was found. Nothing here grants
  permission, so treat the layer as all rights reserved until clarified.
- **blocked** â€” a licence exists and its terms forbid what we would do with it.

## Summary

| Layer | Upstream | Status | Terms |
| --- | --- | --- | --- |
| Package source | this repository | declared | MIT (`LICENSE`) |
| Hafs page text + layout | Quran Foundation Content API v4 | unverified | No licence file found; API terms not captured here |
| Hafs QCF v2/v4 page fonts | Quran Foundation (`verses.quran.foundation`) | unverified | No licence file found |
| Hafs Unicode glyph font | DigitalKhatt | rejected | SIL OFL 1.1, but the face cannot draw the QPC text â€” see `docs/guides/font-compatibility.md` |
| Hafs Unicode text faces | Amiri, Scheherazade New, Noto Naskh Arabic | declared | SIL OFL 1.1 |
| Hafs Unicode text face | KFGQPC Uthmanic Script HAFS | declared (restricted) | EULA allows use and unmodified distribution; no modification or subsetting |
| Hafs Uthmani text (hafs-uthmani) | Tanzil Uthmani 1.0.2 (cpfair's copy) | declared | CC BY 3.0 with Tanzil terms |
| Hafs Uthmani ahkam (hafs-uthmani) | cpfair/quran-tajweed | unverified | **No licence file upstream**; shipped by explicit project decision 2026-12-12 |
| Ayah marker glyphs | DigitalKhatt / AyatQuran2-PVKGm | unverified | No licence file found |
| Surah-name font | not recorded | unverified | No licence file found |
| Hafs tajweed annotations | cpfair/quran-tajweed | unverified | **No licence at all** â€” all rights reserved |
| Tanzil Uthmani text (tajweed base) | tanzil.net | declared | CC BY 3.0, verbatim only |
| Warsh text + ahkam + layout | open-tarteel / QUD corpus | unverified | No licence recorded for the corpus |
| Warsh phonemizer rules | QUD-Technologies/quranic-phonemizer | declared | MIT |
| Warsh page font | KFGQPC Warsh | declared (restricted) | EULA allows use, copy, distribute; forbids modify, subset, convert, sell |

## Details

### Quran Foundation Content API v4

Used for every Hafs page: `word.text_qpc_hafs`, `word.code_v2`,
`line_number`, `page_number`, `position`, plus surah/juz metadata.

- Endpoint: `https://apis.quran.foundation/content/api/v4/verses/by_page/{page}`
- Fetched: 2026-12-09, `mushaf=1` (QCF v2/v4 data) and `mushaf=5` (Unicode text)
- Status: **unverified**. The project has not located a licence document for
  the API output or for the committed page data.

### QCF v2 / v4 page fonts

- v2: `https://verses.quran.foundation/fonts/quran/hafs/v2/woff2/p{N}.woff2`
- v4: `https://verses.quran.foundation/fonts/quran/hafs/v4/colrv1/woff2/p{N}.woff2`
- Committed in `src/data/packs/fonts/hafs-qcf-v2-pages/` and
  `src/data/packs/fonts/hafs-qcf-v4-pages/` (`web/` for WOFF2, `rn/`
  for TTF). Each manifest records the provenance of the shipped files.
- Status: **unverified**. No licence file accompanies the fonts.

### DigitalKhatt

- `src/data/packs/fonts/hafs-unicode-text/digitalkhatt-madina.otf` (**rejected 2026-12-12**)
- Status: **declared**, SIL Open Font License 1.1
  (`https://github.com/DigitalKhatt`, OFL-1.1), but **rejected for this layout**.
- Checked binary: name table `DigitalKhatt Madina Quranic`, `Version 0.1`,
  1,304,464 bytes, SHA-256
  `1df4fbe15aeba013a7ce7fcc89cddba1e5ba3798e451dca7aec7bdd53b442aae`.
- Reason: the face is written for the Tanzil/Uthmani encoding and the page text
  is QPC Hafs, so it has no glyph for `U+0656`, `U+0657`, `U+065E`, `U+06E4`
  and `U+06EA` â€” 6,670 mark positions â€” and the browser silently substituted
  another typeface for each one. Every current upstream variant (1,343 to 3,999
  glyphs, including the HarfBuzz and CoreText builds) carries the same gap, so a
  refresh would not have fixed it. Measurements, hashes and the rendering proof
  are in [docs/guides/font-compatibility.md](docs/guides/font-compatibility.md).

### Amiri

- `src/data/packs/fonts/hafs-unicode-text/Amiri-Regular.ttf`
- Upstream: `https://raw.githubusercontent.com/google/fonts/main/ofl/amiri/Amiri-Regular.ttf`
- SHA-256 `ab391c41â€¦`, 431,116 bytes
- Status: **declared**, SIL Open Font License 1.1. The licence text is
  committed beside the font as
  `src/data/packs/fonts/hafs-unicode-text/OFL.txt`. Unlike the KFGQPC Warsh
  font below, the OFL permits bundling and modification.

### AyatQuran2-PVKGm

- `src/data/packs/fonts/ayah-quran-2/ayat-quran-2.ttf`
- Status: **unverified**. Origin and licence not recorded.

### Surah-name font

- `src/data/shared/surah-name-v4.woff2` and `.ttf`
- Status: **unverified**. Origin and licence not recorded.

### cpfair/quran-tajweed

- `https://github.com/cpfair/quran-tajweed`
- Pinned commit: `6689c33bf3d903d1ef75bef62a83750e0a5a7737`
- Source file SHA-256: `151d616ad37a4cc21a80f20d5e1104c5b408375107ddd4d71247dea4c05ebf67`
- Output: `src/data/tajweed/tajweed.json` (built by `scripts/build-tajweed.ts`)
- Status: **unverified, and the strictest case in this repo.** The repository
  carries no licence file, so the annotations are all rights reserved by
  default. The Hafs tajweed layer ships because it already shipped; do not
  republish the annotations as a standalone dataset, and revisit before any
  public data-pack release.

### Tanzil Uthmani text

The tajweed annotations are aligned to Tanzil Uthmani 1.0.2.

- `https://tanzil.net`
- Status: **declared**, Creative Commons Attribution 3.0. Tanzil's terms allow
  verbatim copying with attribution and **forbid modification** of the text.

### Warsh corpus (open-tarteel)

Inputs verified from `open-tarteel@origin/develop` before any Warsh pack is
built:

| Input | SHA-256 |
| --- | --- |
| Warsh text blob | `bf2da89aâ€¦` |
| Warsh text | `c6526730â€¦` |
| Warsh ahkam corpus | `01e602d0â€¦` |
| Ahkam canon digest | `cfd0519aâ€¦` |
| Ahkam file | `52af8dd1â€¦` |
| Layout ZIP | `45ee1b4fâ€¦` |
| Layout DOCX | `647c7b73â€¦` |
| Layout JSON | `ca76db23â€¦` |

- Status: **unverified**. Neither the QUD corpus nor the open-tarteel derived
  files carry a recorded licence. Warsh data must not be published in a public
  pack until that is clarified in writing.

### quranic-phonemizer

- `https://github.com/QUD-Technologies/quranic-phonemizer`
- Status: **declared**, MIT. Used only to derive the Warsh tajweed rule set
  (`warsh-azraq-phonemizer-3.0.5`), not to ship phonemizer code.

### KFGQPC Warsh font

- `https://fonts.qurancomplex.gov.sa` (King Fahd Glorious Quran Printing Complex)
- Committed as `src/data/fonts/warsh-azraq/kfgqpc-warsh.ttf`
  (SHA-256 `57e48b5aâ€¦`, 256,132 bytes, covers all 62 codepoints used by the
  Warsh text)
- Status: **declared, restricted.** The EULA permits use, copying and
  distribution of the unmodified font and forbids modification, subsetting,
  format conversion and sale. Ship the TTF as-is, keep the EULA next to it, and
  never generate a woff2 or subset for the web build without written
  permission.

## What this means for releases

1. The npm package may ship the data it already ships (Hafs pages, fonts,
   tajweed) under the notices above.
2. No new **public** data pack may be published while an upstream is
   **unverified**, unless it is a pack that already ships in this repo.
3. Warsh is gated on a written clarification for the corpus.
4. Every pack's `manifest.json` repeats its own source list, so a consumer can
   audit a single downloaded pack without reading this file.

