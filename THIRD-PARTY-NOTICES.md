# Third-party notices

open-quran-view is MIT licensed. The data and fonts it renders are not: each
layer belongs to its upstream and keeps its own terms. This file records what
is bundled, where it came from, and what its licence status actually is.

Machine-readable sources live in each pack's `manifest.json` and are rendered
into [docs/data-sources.md](docs/data-sources.md). If the two disagree, the
manifest is authoritative for a pack and this file for the project's
assessment.

Status values:

- **declared** — the upstream publishes a licence and it is quoted here.
- **restricted** — a licence exists and its terms limit what may be done
  (e.g. no modification or conversion).
- **unverified** — no licence file or statement was found. Nothing here grants
  permission, so treat the layer as all rights reserved until clarified.

## Summary

| Layer | Upstream | Status | Terms |
| --- | --- | --- | --- |
| Package source | this repository | declared | MIT (`LICENSE`) |
| Hafs layout + printed text | King Fahd Complex, `hafs-3.0.zip` | restricted | EULA: use and unmodified distribution |
| Warsh layout + printed text | King Fahd Complex, `warsh-2.1.zip` | restricted | EULA: use and unmodified distribution |
| Hafs face (KFGQPC Hafs V30) | King Fahd Complex | restricted | EULA: no modify, subset, convert or sell |
| Warsh face (KFGQPC Warsh V21) | King Fahd Complex | restricted | EULA: no modify, subset, convert or sell |
| Hafs text | Tanzil Uthmani 1.0.2 (cpfair's copy) | declared | CC BY 3.0 with Tanzil terms |
| Hafs ahkam | cpfair/quran-tajweed | declared | CC BY 4.0 (stated in the README); attribution required |
| Warsh text | QUD corpus (normalised) | declared | MIT (`LICENSE`, Copyright 2025 QUD3); the upstream King Fahd corpus URL and licence are unrecorded in the QUD repository |
| Warsh ahkam | QUD phonemizer 3.0.5 | declared | MIT |
| Qalun, Duri, Susi, Shubah, Bazzi layout + printed text | King Fahd Complex, `qalun-3.0.zip`, `duri-2.0.zip`, `susi-3.0.zip`, `shubah-3.0.zip`, `bazzi-3.0.zip` | restricted | EULA: use and unmodified distribution |
| Qalun, Duri, Susi, Shubah, Bazzi faces | King Fahd Complex | restricted | EULA: no modify, subset, convert or sell |
| Alternative faces | Amiri, Scheherazade New, Noto Naskh Arabic | declared | SIL OFL 1.1 |
| Ayah-marker face | AyatQuran2-PVKGm | unverified | name table says "Typeface (c) (free). <1445>. All Rights Reserved"; origin quranb1og.blogspot.com; shipped by project decision 2026-12-11 |
| Surah-name face v4 | not recorded | unverified | origin and licence not recorded |
| Surah-name face v2 | fonts.quran.ws/fonts/surah-name-v2 | restricted | KFGQPC, per its source page |
| Surah-name face QUL | qul.tarteel.ai/resources/font/surah-name-header-font | permitted | CC BY 4.0, attribution required: QUL, Naveed Ahmad and Muath Ahmed Ibn-Hassan |
| Mushaf ornaments (ayah markers, surah headers) | quran-ws/quran-assets | restricted | scan-derived KFGQPC tracings: reuse and republication permitted, printing not |

## The two licence positions

1. **The King Fahd faces ship byte-for-byte.** The EULA permits use, copying
   and unmodified distribution and forbids modification, subsetting, format
   conversion and sale. So the TTFs are committed as published: no WOFF2, no
   subset, no per-page faces. The alternative faces are OFL and ship with their
   licence texts.
2. **Two corpora are declared; one source is not.** cpfair/quran-tajweed
   states CC BY 4.0 in its README, so the Hafs ahkam ship with attribution.
   The QUD repository is MIT and covers its normalised Warsh corpus, but the
   upstream King Fahd corpus it was built from carries no recorded URL or
   licence. The project owner released the Warsh pack on 2026-12-11 with that
   fact recorded in its manifest; do not republish the corpus as a standalone
   dataset. Do not redistribute `ayah-quran-2` outside this package: its own
   name table asserts all rights reserved.

## Details

### King Fahd Hafs (`hafs-3.0.zip`)

- `KFGQPC Hafs V30.docx` — 604-page printed layout; the 114 header lines are
  the source of the surah names.
- `KFGQPC Hafs V30.ttf` — 301,356 bytes,
  `c9dd7e71a454565b13d89e5e6f2663a918acb0a20a23eea31eccb32a3aeec47a`.
- Status: **restricted**. Used for the layout, the printed text pack, the
  metadata headers and the default `hafs-text` face.

### King Fahd Warsh (`warsh-2.1.zip`)

- `UthmanicWarsh V21.docx` — 768,998 bytes,
  `647c7b737fdcde4dff854e6d6b8eebabe4c8c8adb96f3a289f4b0ea2a51c59d8`.
- `UthmanicWarsh V21.ttf` — 256,132 bytes,
  `57e48b5ac7bd7c17fb1f727853376dc9fd01e49d7cfad4dc851981991159cca1`.
- Status: **restricted**, same terms as Hafs. Default `warsh-text` face and
  the printed Warsh pack.

### Tanzil Uthmani text

- `https://tanzil.net`, Uthmani 1.0.2 as copied by cpfair.
- Status: **declared**, Creative Commons Attribution 3.0. Tanzil's terms allow
  verbatim copying with attribution and forbid modification of the text. The
  text is stored verbatim; ahkam are offsets, not edits.

### cpfair/quran-tajweed

- `https://github.com/cpfair/quran-tajweed`, commit
  `6689c33bf3d903d1ef75bef62a83750e0a5a7737`.
- Annotations SHA-256
  `151d616ad37a4cc21a80f20d5e1104c5b408375107ddd4d71247dea4c05ebf67`.
- Output: `word.tajweed` ranges in `hafs-tanzil-604` (70,085 ranges).
- Status: **declared**, CC BY 4.0: the repository README states "This data file
  is licensed under a Creative Commons Attribution 4.0 International License".
  Keep the attribution when redistributing.

### QUD Warsh corpus and phonemizer

- Corpus blob `bf2da89a…`, text `c6526730…`.
- Ahkam file `52af8dd1…` (LF-normalised), phonemizer 3.0.5, al-Azraq.
- Status: `LICENSE` is MIT (Copyright 2025 QUD3) and covers the repository's
  normalised corpus; the phonemizer is MIT too. The upstream file is described
  in `corpus_sources/warsh/README.md` as King Fahd Complex data "version 2",
  but that document says the PR "did not record its upstream URL or license".
   The QUD rule set still ships with `warsh-v30-604`, re-projected onto
   the King Fahd V30 characters under MIT; the normalised corpus no longer
   ships, and no phonemizer code is vendored.

### Alternative faces

- Amiri — 431,116 bytes, OFL-1.1, licence text committed beside the font.
- Scheherazade New — 331,504 bytes, OFL-1.1, licence committed.
- Noto Naskh Arabic — 307,592 bytes, OFL-1.1, licence committed.

Unlike the KFGQPC faces, the OFL permits bundling and modification.

### Ayah-marker and surah-name faces

- `ayah-quran-2` — `src/data/packs/fonts/ayah-quran-2/ayat-quran-2.ttf`.
  Its name table reads "Typeface (c) (free). <1445>. All Rights Reserved" and
  names quranb1og.blogspot.com; no licence text exists. **Unverified**: the
  package ships it by project decision 2026-12-11, and it must not be
  redistributed outside the package without the designer's permission.
- `surah-name-v4` - `src/data/shared/surah-name-v4.ttf` (215,592 bytes,
  `026cfe8ac461531a7b1c8e4edd05ce3343f09e9c73447ff14c6bc93f3193d661`) and
  `surah-name-v4.woff2` (98,048 bytes,
  `9af5e97632385c6da912752dcde599a87b481daf13c397e8abaa423208863abb`).
  Origin and licence not recorded: **unverified**.
- `surah-name-v2` - `src/data/shared/surah-name-v2.ttf` (580,388 bytes,
  `2d4678ef53ef76c361c32c13a9ad26317b8f8219089ab5822aafa6ed5d17502a`),
  from [fonts.quran.ws](https://fonts.quran.ws/fonts/surah-name-v2). **KFGQPC**
  per its source page; treat as restricted, no modification or subsetting.
- `header-surah-name` - `src/data/shared/header-surah-name.ttf` (239,972
  bytes, `bd182b9c1510fbb75502d994acc23c3df6efc5271a893c22f88b845e6ca44220`)
  and `.woff2` (62,672 bytes,
  `4d102c0f606a4a251c6c499535c708690e85e9d511c6f95335a445ca5fb13078`), from
  [QUL](https://qul.tarteel.ai/resources/font/surah-name-header-font).
  **CC BY 4.0**, designed by Naveed Ahmad and Muath Ahmed Ibn-Hassan.
  Attribution is required and is shown in the playground's Settings page. The
  face has no Al-Fatiha glyph, so surah 1 falls back to v4.

### Mushaf ornaments

`src/data/assets/quran-assets/` holds eight printed-mushaf decoration sets
(ayah marker + surah header, `color.svg` variant), vendored from
[quran-ws/quran-assets](https://github.com/quran-ws/quran-assets) at commit
`078b087f927d210bf3ad6e588e73d2e388358123`. They are tracings of pages printed
by the King Fahd Glorious Qur'an Printing Complex; that complex permits reuse
and republication for any purpose other than printing. The SVGs ship
unmodified, and `src/data/assets/quran-assets/sources.json` records the
upstream path, commit, sha256 and licence for each file. The library draws the
verse number and the surah name as live text into the SVG's transparent slot;
it never edits the tracer.

`scripts/fetch-quran-assets.ts` re-downloads the set at the pinned commit.

### Removed layers

The Quran Foundation page data and QCF page fonts, and the DigitalKhatt face,
were removed in 0.8.0. DigitalKhatt was OFL but could not draw either Hafs pack
completely; the measurements are in
[docs/guides/font-compatibility.md](docs/guides/font-compatibility.md).

## What this means for releases

1. All four text packs ship: `hafs-tanzil-604`, `hafs-madani-print-604`,
   `warsh-v30-604` and `warsh-v30-print-604`, both built from the King Fahd
   Warsh 3.0 archive under the KFGQPC EULA.
2. cpfair ahkam are CC BY 4.0: keep the attribution in any redistribution.
3. The QUD corpus is MIT for the repository's normalised text; the upstream
   King Fahd source has no recorded licence. Do not republish the corpus as a
   standalone dataset.
4. Do not convert or subset a KFGQPC face, or publish one as WOFF2, without
   written permission.
5. Every pack's `manifest.json` repeats its own source list, so a consumer can
   audit one downloaded pack without reading this file.
6. The scanned ornaments may be reused and republished, but not printed. Keep
   the per-file record in `src/data/assets/quran-assets/sources.json` when
   redistributing them.
