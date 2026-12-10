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
| Hafs ahkam | cpfair/quran-tajweed | unverified | no licence file upstream; shipped by project decision 2026-12-12 |
| Warsh text | QUD corpus | unverified | no licence recorded; pack stays `public: false` |
| Warsh ahkam | QUD phonemizer 3.0.5 | declared | MIT |
| Alternative faces | Amiri, Scheherazade New, Noto Naskh Arabic | declared | SIL OFL 1.1 |
| Ayah-marker face | AyatQuran2-PVKGm | unverified | origin and licence not recorded |
| Surah-name face | not recorded | unverified | origin and licence not recorded |

## The two licence positions

1. **The King Fahd faces ship byte-for-byte.** The EULA permits use, copying
   and unmodified distribution and forbids modification, subsetting, format
   conversion and sale. So the TTFs are committed as published: no WOFF2, no
   subset, no per-page faces. The alternative faces are OFL and ship with their
   licence texts.
2. **Two corpora have no licence.** cpfair/quran-tajweed publishes none, and
   the QUD Warsh corpus records none. The Hafs ahkam ship because the project
   decided to carry them; the Warsh corpus pack is built and tested but marked
   `public: false` and gated on a written clarification. Do not republish
   either as a standalone dataset.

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
- Status: **unverified**. The repository carries no licence file. This is the
  strictest unverified layer: do not republish the annotations as a dataset.

### QUD Warsh corpus and phonemizer

- Corpus blob `bf2da89a…`, text `c6526730…`.
- Ahkam file `52af8dd1…` (LF-normalised), phonemizer 3.0.5, al-Azraq.
- Status: corpus **unverified**; phonemizer **declared MIT**. Only the derived
  rule set ships, not phonemizer code. `warsh-qud-604` is `public: false`.

### Alternative faces

- Amiri — 431,116 bytes, OFL-1.1, licence text committed beside the font.
- Scheherazade New — 331,504 bytes, OFL-1.1, licence committed.
- Noto Naskh Arabic — 307,592 bytes, OFL-1.1, licence committed.

Unlike the KFGQPC faces, the OFL permits bundling and modification.

### Ayah-marker and surah-name faces

- `ayah-quran-2` — `src/data/packs/fonts/ayah-quran-2/ayat-quran-2.ttf`.
  Origin and licence not recorded: **unverified**.
- `surah-name-v4` — `src/data/shared/`. Origin and licence not recorded:
  **unverified**.

### Removed layers

The Quran Foundation page data and QCF page fonts, and the DigitalKhatt face,
were removed in 0.8.0. DigitalKhatt was OFL but could not draw either Hafs pack
completely; the measurements are in
[docs/guides/font-compatibility.md](docs/guides/font-compatibility.md).

## What this means for releases

1. Hafs packs (`hafs-tanzil-604`, `hafs-madani-print-604`) and the
   `hafs-madani-print-604`-based metadata may ship.
2. `warsh-qud-604` stays `public: false` until the QUD corpus licence is
   resolved in writing; the printed Warsh pack may ship because its text comes
   from the King Fahd DOCX.
3. Do not convert or subset a KFGQPC face, or publish one as WOFF2, without
   written permission.
4. Every pack's `manifest.json` repeats its own source list, so a consumer can
   audit one downloaded pack without reading this file.
