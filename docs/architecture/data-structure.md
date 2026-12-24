# Data Structure & File Structure

> Reference for the project directory, pack formats, layers and metadata.

---

## Project Root Structure

```text
open-quran-view/
├── src/
│   ├── core/                     # Framework-agnostic core module
│   │   ├── index.ts              # Web entry exports
│   │   ├── index.rn.ts           # React Native entry exports
│   │   ├── types.ts              # Shared TypeScript types
│   │   ├── data-loader.ts        # Web pack loading with caching
│   │   ├── data-loader.rn.ts     # RN bundled thunk loader
│   │   ├── packs.ts              # Pack manifest/index/integrity helpers
│   │   ├── font-loader.ts        # Web font loading
│   │   ├── font-loader.rn.ts     # RN font loading via expo-font
│   │   ├── lookup.ts / lookup.rn.ts / lookup-shared.ts
│   │   ├── layout-calculator.ts  # Shared line and word geometry
│   │   ├── page-fit.ts           # Page/line fit scale helpers
│   │   ├── verse-number.ts       # formatVerseNumber + NumberingSystem
│   │   ├── word-tajweed.ts       # wordSegments, rnWordSegments, wordAhkamColor
│   │   └── static/               # Generated asset URL maps / RN thunks
│   ├── registry/
│   │   ├── ids.ts                # LAYOUT_IDS / LayoutId
│   │   ├── types.ts              # LayoutDescriptor, Riwaya, ...
│   │   ├── layouts.ts            # LAYOUTS + ornament styles
│   │   ├── font-variants.ts      # Face filtering per layout
│   │   ├── surah-name-fonts.ts   # v4 / v2 / qul header faces
│   │   └── index.ts              # Registry barrel
│   ├── view/
│   │   ├── react/                # OpenQuranView React component
│   │   ├── web/                  # OpenQuranView Web Component
│   │   └── rn/                   # OpenQuranViewRN React Native reader
│   └── data/                     # Committed packs, metadata, faces, ornaments
├── docs/                         # Documentation
├── scripts/                      # Pack/font/metadata generation scripts
├── playground/                   # React, Web Component and Expo RN playgrounds
└── dist/                         # Build output
```

---

## Data Directory Structure

```text
src/data/
├── packs/
│   ├── text/                     # one directory per layout's text pack
│   │   ├── hafs-tanzil-604/
│   │   │   ├── manifest.json     # pack id, totals, per-file sha256, sources
│   │   │   ├── index.json        # verse -> page lookup, ayahEndPages, surahs
│   │   │   ├── provenance.json   # input pins and output hashes
│   │   │   ├── bismillah.json    # the basmala words for this pack
│   │   │   └── pages/            # 604 chunks: 001.json ... 604.json
│   │   ├── hafs-madani-print-604/
│   │   ├── warsh-v30-604/
│   │   ├── warsh-v30-print-604/
│   │   ├── qalun-v30-604/
│   │   ├── duri-v20-604/
│   │   ├── susi-v30-604/
│   │   ├── shubah-v30-604/
│   │   └── bazzi-v30-604/
│   └── fonts/                    # font packs
│       ├── hafs-text/            # KFGQPC Hafs V30, Amiri, Scheherazade New, Noto Naskh Arabic
│       ├── warsh-text/           # KFGQPC Warsh V30, Scheherazade New, Noto Naskh Arabic
│       ├── qalun-text/           # KFGQPC Qalun V3.0, Scheherazade New, Noto Naskh Arabic
│       ├── duri-text/            # KFGQPC Douri V2.0, Amiri, Scheherazade New, Noto Naskh Arabic
│       ├── susi-text/            # KFGQPC Susi V3.0, Scheherazade New, Noto Naskh Arabic
│       ├── shubah-text/          # KFGQPC Shubah V3.0, Amiri, Scheherazade New, Noto Naskh Arabic
│       ├── bazzi-text/           # KFGQPC Bazzi V3.0, Scheherazade New, Noto Naskh Arabic
│       └── ayah-quran-2/         # ayah-marker face (AyatQuran2)
├── metadata/                     # Quran metadata
│   ├── surahs.json               # 114 surahs, from the printed headers
│   ├── juz.json                  # 30 juz (60 entries)
│   └── provenance.json           # where the names and spans came from
├── shared/                       # surah-name faces (v4, v2, qul) + legacy frame SVG
└── assets/                       # vendored quran-ws/quran-assets ornaments
```

All nine text packs (Hafs, Warsh and the five additional riwayat Qalun, Duri,
Susi, Shubah, Bazzi) and their font packs ship in the npm tarball. The same
packs are committed in the repository and can also be served from a CDN via
`setDataBaseUrl`.

---

## Pages Data Format

A pack is a directory, not a single file. See
[Package layout](package-layout.md) for the full contract.

```text
src/data/packs/text/{packId}/
  manifest.json   pack id, version, totals, per-file sha256, sources
  index.json      pageCount, ayahCount, versePages, ayahEndPages, surahs
  pages/001.json  one Page object per file
  pages/002.json
  ...
```

### File: `src/data/packs/text/{packId}/pages/{NNN}.json`

**Structure:** one Page object

```typescript
type PageChunk = Page;
```

### Page Object

```typescript
{
  pageNumber: number,       // 1-604
  lines: Line[]             // 15 line records per page
}
```

### Line Object

```typescript
{
  lineNumber: number,       // 1-15
  lineType?: "text" | "header" | "bismillah" | "empty",
  words: Word[],            // Words on this line
  isCentered?: boolean,
  surahNumber?: number,     // header lines: the surah the header opens
  metadata: {
    verseId?: number,       // Unique verse ID
    verseKey?: string,      // "surah:verse"
    chapterId?: number      // Chapter number
  }
}
```

### Word Object

```typescript
{
  id: number,               // Pack-unique word ID
  position: number,         // Position in verse within the pack line
  text: string,             // Arabic text
  pageNumber: number,       // Page number
  charType: "word" | "end" | "pause" | "rub" | "sajdah",
  surah: number,            // Chapter (from verseKey)
  verse: number,            // Verse number
  tajweed?: readonly [start: number, end: number, rule: string][]
}
```

`position` restarts on every line in a pack; use `id` or
`getAyahWordPosition()` when a key must span the whole ayah across lines.
`tajweed` is present only on packs that carry an ahkam layer.

### Complete Example (page 1, line 2)

```json
{
  "pageNumber": 1,
  "lines": [
    {
      "lineNumber": 2,
      "lineType": "text",
      "words": [
        {
          "id": 1,
          "position": 1,
          "text": "بِسْمِ",
          "pageNumber": 1,
          "charType": "word",
          "surah": 1,
          "verse": 1
        }
      ],
      "metadata": {
        "verseId": 1,
        "verseKey": "1:1",
        "chapterId": 1
      }
    }
  ]
}
```

---

## Metadata Format

### File: `src/data/metadata/surahs.json`

**Structure:** Array of 114 Surah objects

```typescript
type SurahsJSON = Surah[];
```

**Example (Al-Fatihah):**

```json
{
  "id": 1,
  "nameSimple": "Al-Fatihah",
  "nameComplex": "The Opening",
  "nameArabic": "الفاتحة",
  "versesCount": 7,
  "revelationPlace": "makkah",
  "revelationOrder": 5,
  "bismillahPre": false,
  "pages": [1, 1],
  "translatedName": {
    "languageName": "english",
    "name": "The Opening"
  }
}
```

Surah names and revelation data are shared Hafs-space metadata; per-layout
verse counts and page spans come from each pack's `index.json`.

### File: `src/data/metadata/juz.json`

**Structure:** Array of 60 Juz entries (each juz appears twice)

```typescript
type JuzJSON = Juz[];
```

**Example (Juz 1 - first entry):**

```json
{
  "id": 1,
  "juzNumber": 1,
  "firstVerseId": 1,
  "lastVerseId": 148,
  "versesCount": 148,
  "verseMapping": {
    "1": "1",
    "2": "1",
    "3": "1"
  }
}
```

| Index Range | Juz Numbers | Description |
|-------------|-------------|-------------|
| 0-29 | 1-30 | First copy of juzs |
| 30-59 | 1-30 | Second copy of juzs |

---

## Font packs

### Directory: `src/data/packs/fonts/{pack}/`

One face serves every page: there are no per-page fonts.

| Pack | Role | Variants |
|------|------|----------|
| `hafs-text` | Word text for both Hafs editions | KFGQPC Hafs V30 (default), Amiri, Scheherazade New, Noto Naskh Arabic |
| `warsh-text` | Word text for both Warsh editions | KFGQPC Warsh V30 (default), Scheherazade New, Noto Naskh Arabic |
| `qalun-text` | Word text for Qalun | KFGQPC Qalun V3.0 (default), Scheherazade New, Noto Naskh Arabic |
| `duri-text` | Word text for Duri | KFGQPC Douri V2.0 (default), Amiri, Scheherazade New, Noto Naskh Arabic |
| `susi-text` | Word text for Susi | KFGQPC Susi V3.0 (default), Scheherazade New, Noto Naskh Arabic |
| `shubah-text` | Word text for Shubah | KFGQPC Shubah V3.0 (default), Amiri, Scheherazade New, Noto Naskh Arabic |
| `bazzi-text` | Word text for Bazzi | KFGQPC Bazzi V3.0 (default), Scheherazade New, Noto Naskh Arabic |
| `ayah-quran-2` | Ayah-end markers | AyatQuran2 |

`hafs-tanzil-unicode` selects the `scheherazade-new` variant and excludes
`kfgqpc-hafs-v30` because KFGQPC Hafs V3 paints `U+06DF` as a placeholder;
`hafs-madani-unicode` keeps the pack default because its printed DOCX
characters are written for KFGQPC.

Each `manifest.json` records every variant's `file`, `bytes`, `sha256`,
licence and `coverage: { required, present, missing }`. A variant with a
missing codepoint is a build error.

### Surah-name faces

`src/data/shared/` holds three surah-name ligature faces: `v4`
(`surah-name-v4.ttf` / `.woff2`, default), `v2` (`surah-name-v2.ttf`,
KFGQPC) and `qul` (`header-surah-name.ttf` / `.woff2`, CC BY 4.0, no
Al-Fatiha glyph so surah 1 falls back to `v4`).

### Font URL pattern

```typescript
import { getFontFileUrl } from 'open-quran-view/core';

const textFace = getFontFileUrl('hafs-text', 'kfgqpc-hafs-v30');
const marker = getFontFileUrl('ayah-quran-2', 'ayat-quran-2');
```

The loader registers the face once per page render; `loadFont(layout, page)`
ignores `page` for single-face layouts. See
[Font Loading](../guides/font-loading.md).

---

## Data layers

| Layer | Owners | What it carries |
| --- | --- | --- |
| Layout | `src/registry/layouts.ts` | Descriptor: riwaya, tariq, textEdition, ayahSpace, ornamentStyle, ahkamPrecedence, bundled, platforms |
| Text | `pages/NNN.json` | Words, line geometry, header/bismillah lines |
| Ahkam | `word.tajweed` on those words | Codepoint ranges into `word.text` (not a separate file) |
| Font | `packs/fonts/<pack>/` | Faces, manifests, cmap coverage |
| Metadata | `metadata/` | Surahs, juz, provenance |
| Ornaments | `assets/` + `shared/` | Vendored SVG markers/headers + surah-name faces |

See [Ahkam and Layers](../guides/ahkam-and-layers.md) for how each view composes
these into visual layers.

---

## File sizes and totals

| Directory | Files | Size |
|-----------|-------|------|
| `data/packs/text/` | 5,471 (9 packs × 604 chunks + manifests) | 93 MB |
| `data/packs/fonts/` | 52 (8 packs, faces + licences + manifests) | 8.2 MB |
| `data/metadata/` | 3 | 0.1 MB |
| `data/shared/` | 5 | 1.1 MB |
| `data/assets/` | 21 | 0.4 MB |

Everything under `src/data/` is committed. The data is the product, and
committing it makes every release reproducible byte for byte: each pack's
`manifest.json` records the SHA-256 of every chunk and of `index.json`, and
the upstream sources travel with it. Regenerating replaces those files in
place, so a data change always shows up as a reviewable diff. All nine text
packs ship in the npm tarball.

---

## Data Generation Scripts

| Script | Generates | Output |
|--------|-----------|--------|
| `build-hafs-pack.ts` | Hafs text packs and ahkam | `packs/text/hafs-*` |
| `build-warsh-pack.ts` / `build-warsh-v30.ts` | Warsh 3.0 packs and re-projected ahkam | `packs/text/warsh-v30-*` |
| `build-riwaya-pack.ts` | The five additional printed packs (Qalun, Duri, Susi, Shubah, Bazzi) | `packs/text/<riwaya>-*` |
| `build-page-chunks.ts` | Chunks, index, manifest, docs | `packs/text/<pack>/{manifest,index}.json` + `pages/` |
| `build-font-packs.ts` | Font manifests and coverage | `packs/fonts/*/manifest.json` |
| `build-metadata.ts` | Surah metadata | `metadata/surahs.json` + `provenance.json` |
| `generate-static-fonts.ts` / `generate-static-fonts-rn.ts` | Static font maps | `core/static/fonts.ts`, `fonts.rn.ts` |
| `generate-static-data.ts` / `generate-static-data-rn.ts` | Static data maps | `core/static/data.ts`, `data.rn.ts` |

See [Data Generation](../guides/data-generation.md) for the full pipeline.

---

## Key Statistics

| Metric | Value |
|--------|-------|
| Total Mushaf Pages | 604 |
| Total Surahs | 114 |
| Total Juz | 30 |
| Total Juz Entries | 60 (duplicated) |
| Lines per Page | 15 |
| Supported Layouts | 9 (all bundled) |
| Word faces per layout | 1 |
| Hafs ahkam ranges | 70,085 |
| Warsh ahkam ranges | 50,083 (re-projected) |

---

## Edition comparison

| Feature | `hafs-tanzil-unicode` | `hafs-madani-unicode` | `warsh-azraq-qud-unicode` | `warsh-azraq-madani-unicode` |
|---------|---------|---------|---------|---------|
| Encoding | Unicode | Unicode | Unicode | Unicode |
| Text | Tanzil 1.0.2 | printed DOCX | King Fahd Warsh V30 | King Fahd Warsh V30 |
| Ahkam | cpfair ranges | none | QUD ranges, re-projected | none |
| Face pack | `hafs-text` | `hafs-text` | `warsh-text` | `warsh-text` |
| Ayah space | 6,236 | 6,236 | 6,214 | 6,214 |
| Ornament style | `mushaf-hafs-madinah-mumtaza` | `mushaf-hafs-madinah-mumtaza` | `mushaf-warsh` | `mushaf-warsh` |
| RN | yes | yes | yes | yes |

The five additional layouts (`qalun-madani-unicode`, `duri-madani-unicode`,
`susi-madani-unicode`, `shubah-madani-unicode`, `bazzi-madani-unicode`)
are printed King Fahd editions with their own font packs, ayah spaces and no
ahkam layer; they render on web, React and React Native. See
[Mushaf Comparison](../guides/mushaf-comparison.md) for the full table.

---

## Ahkam format

Ahkam travel inside the page chunk, on the word they annotate:

```typescript
type Word = {
  text: string;
  tajweed?: readonly [start: number, end: number, rule: string][];
};
```

`start` is inclusive, `end` exclusive, both counting codepoints of that word's
`text`. The Hafs pack has 70,085 non-overlapping ranges; the Warsh QUD pack has
50,083, with overlaps resolved by `layout.ahkamPrecedence`.

```json
{ "text": "هُمُ", "tajweed": [[0, 2, "ghunnah"]] }
```

How the helper layer reads them (`src/core/word-tajweed.ts`):

- `wordSegments(word, precedence?)` — codepoint-exact runs for the React and
  Web views; a later range wins when ranges overlap, unless `precedence` is
  given (Warsh: `taqlil > hamz > lam_raa > qalqalah > iqlab > ikhfa > idgham >
  ghunnah > madd`).
- `rnWordSegments(word, precedence?)` — shape-safe runs for React Native:
  combining marks stay attached to their base, lam-alif ligatures with mixed
  rules take one winner, and U+200D is inserted at joining boundaries.
  Stripping U+200D recovers the original word text.
- `wordAhkamColor(word, precedence?)` — whole-word dominant colour for hosts
  that want one colour; kept exported for backward compatibility.
- `TAJWEED_COLORS` and `WARSH_AHKAM_GROUPS` — the rule colour table and
  Warsh precedence classes, exported from `open-quran-view/core`.

---

## Usage Examples

### Loading Pages

```typescript
import { loadPage, loadAllPages } from 'open-quran-view/core';

const page = await loadPage('hafs-tanzil-unicode', 1);
console.log(page.lines.length); // 15

const allPages = await loadAllPages('hafs-tanzil-unicode');
console.log(allPages.length); // 604
```

### Loading Metadata

```typescript
import { loadSurahs, loadJuzs } from 'open-quran-view/core';

const surahs = await loadSurahs();
console.log(surahs.length); // 114
console.log(surahs[0].nameSimple); // "Al-Fatihah"

const juzs = await loadJuzs();
console.log(juzs.length); // 60
console.log(juzs[0].juzNumber); // 1
```

### Getting Font URL

```typescript
import { getFontFileUrl } from 'open-quran-view/core';

const url = getFontFileUrl('hafs-text', 'kfgqpc-hafs-v30');
```

---

## Related Documentation

- [Ahkam and Layers](../guides/ahkam-and-layers.md) - Data and view layers, per-letter ahkam, highlights, ornaments
- [Static Assets Architecture](static-assets.md) - How static URLs are generated
- [Package Layout](package-layout.md) - Registry, packs and delivery
- [Data Generation Guide](../guides/data-generation.md) - Script usage and examples
- [Mushaf Comparison](../guides/mushaf-comparison.md) - Choosing the right Mushaf layout
