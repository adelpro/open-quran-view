# Data Structure & File Structure

> Complete reference for the project directory structure, data organization, and file formats.

---

## Project Root Structure

```
open-quran-view/
├── src/                          # Source code
│   ├── core/                     # Framework-agnostic core module
│   │   ├── index.ts              # Main exports
│   │   ├── types.ts              # TypeScript type definitions
│   │   ├── data-loader.ts        # Data loading with caching
│   │   ├── font-loader.ts        # Font URL generation
│   │   ├── lookup.ts             # Navigation & verse lookup
│   │   ├── tajweed.ts            # Tajweed rule layer + run splitting
│   │   └── static/               # Generated static assets (v0.2.0+)
│   │       ├── fonts.ts           # Static font URLs
│   │       └── data.ts            # Static data URLs
│   ├── view/                     # View implementations
│   │   ├── react/                # React components
│   │   │   ├── index.tsx
│   │   │   └── adapter.ts
│   │   └── web/                  # Web Components
│   │       └── index.ts
│   ├── data/                     # Generated data, committed
│   │   ├── pages/                # Page data per layout
│   │   ├── metadata/             # Surah and juz metadata
│   │   ├── shared/               # Surah-name font
│   │   ├── assets/               # Decorative SVGs
│   │   ├── tajweed/              # Tajweed runs per word
│   │   └── fonts/                # Font files per layout
│   ├── core.test.ts              # Test suite
│   └── test/                     # Test utilities
│       └── setup.ts
├── docs/                         # Documentation
│   ├── index.md                  # Documentation entry point
│   ├── api/
│   │   └── views.md              # Views module API reference
│   ├── architecture/
│   │   ├── data-structure.md     # This file
│   │   └── static-assets.md      # Static assets architecture
│   └── guides/
│       ├── data-generation.md     # Data generation scripts
│       ├── mushaf-comparison.md  # Mushaf versions comparison
│       └── font-loading.md       # Font loading strategy
├── playground/                   # Development playground
├── dist/                         # Build output (generated)
├── package.json
├── .yarnrc.yml
├── tsconfig.json
├── vitest.config.ts
└── README.md
```

---

## Data Directory Structure

```
src/data/
├── packs/
│   ├── text/                     # page packs, one directory per edition
│   │   ├── hafs-tanzil-604/
│   │   │   ├── manifest.json    # pack id, totals, per-file sha256, sources
│   │   │   ├── index.json       # verse -> page lookup, surah page spans
│   │   │   ├── provenance.json  # input pins and output hashes
│   │   │   └── pages/           # 604 chunks: 001.json ... 604.json
│   │   ├── hafs-madani-print-604/
│   │   ├── warsh-qud-604/
│   │   └── warsh-madani-print-604/
│   └── fonts/                    # font packs
│       ├── hafs-text/            # KFGQPC Hafs V30 + 3 OFL faces
│       ├── warsh-text/           # KFGQPC Warsh V21 + 3 OFL faces
│       └── ayah-quran-2/         # ayah-marker face
├── metadata/                     # Quran metadata
│   ├── surahs.json              # 114 surahs, from the printed headers
│   ├── juz.json                 # 30 juz (60 entries)
│   └── provenance.json          # where the names and spans came from
├── shared/                       # surah-name face
└── assets/                       # frame SVG
```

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
  lines: Line[]             // 15 lines per page
}
```

### Line Object

```typescript
{
  lineNumber: number,       // 1-15
  words: Word[],            // Words on this line
  metadata: {
    verseId: number,        // Unique verse ID
    verseKey: string,        // "surah:verse"
    chapterId: number       // Chapter number
  }
}
```

### Word Object

```typescript
{
  id: number,               // Unique word ID
  position: number,         // Position in verse
  text: string,             // Arabic text
  code_v2?: string,        // QCF glyph (glyph layouts)
  pageNumber: number,       // Page number
  charType: string,         // "word", "end", "pause", etc.
  surah: number,            // Chapter (from verseKey)
  verse: number             // Verse number
}
```

### Complete Example (Page 1, Line 2)

```json
{
  "pageNumber": 1,
  "lines": [
    {
      "lineNumber": 2,
      "words": [
        {
          "id": 1,
          "position": 1,
          "text": "بِسْمِ",
          "code_v2": "ﱁ",
          "pageNumber": 1,
          "charType": "word",
          "surah": 1,
          "verse": 1
        },
        {
          "id": 2,
          "position": 2,
          "text": "ٱللَّهِ",
          "code_v2": "﷽",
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
  "nameArabic": "ٱلْفَاتِحَة",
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
    "3": "1",
    ...
  }
}
```

**Note:** Each juz appears twice in the array:

- First 30 entries: `id` = 1-30 (first half of Quran)
- Last 30 entries: `id` = 61-90 (second half of Quran)

| Index Range | Juz Numbers | Description |
|-------------|-------------|-------------|
| 0-29 | 1-30 | First copy of juzs |
| 30-59 | 1-30 | Second copy of juzs |

---

## Font packs

### Directory: `src/data/packs/fonts/{pack}/`

One face serves every page: there are no per-page fonts.

| Pack | Role | Variants | Example file |
|------|------|----------|--------------|
| `hafs-text` | Word text for both Hafs editions | KFGQPC Hafs V30 (pack default), Amiri, Scheherazade New, Noto Naskh Arabic | `KFGQPC-Hafs-V30.ttf` |

`hafs-tanzil-unicode` names the `scheherazade-new` variant in its layout
descriptor because KFGQPC Hafs V3 encodes `U+06DF` as a placeholder;
`hafs-madani-unicode` uses the pack default.
| `warsh-text` | Word text for both Warsh editions | KFGQPC Warsh V21 (default), Amiri, Scheherazade New, Noto Naskh Arabic | `UthmanicWarsh.ttf` |
| `ayah-quran-2` | Ayah-end markers | AyatQuran2 | `ayat-quran-2.ttf` |

Each `manifest.json` records every variant's `file`, `bytes`, `sha256`,
licence and `coverage: { required, present, missing }`. A variant with a
missing codepoint is a build error.

### Font URL pattern

```typescript
import { getFontFileUrl } from 'open-quran-view/core/font-packs';

const textFace = getFontFileUrl('hafs-text', 'kfgqpc-hafs-v30');
const marker = getFontFileUrl('ayah-quran-2', 'ayat-quran-2');
```

The loader registers the face once per page render; `loadFont(layout, page)`
ignores `page` for single-face layouts. See
[Font Loading](../guides/font-loading.md).

---

## File sizes

| Directory | Files | Size |
|-----------|-------|------|
| `data/packs/text/` | 2,428 (4 packs × 604 chunks + manifests) | 43 MB |
| `data/packs/fonts/` | 14 binaries + licence texts | 3.4 MB |
| `data/metadata/` + `data/shared/` + `data/assets/` | 6 | under 1 MB |

---

## Committed data

Everything under `src/data/` is committed: about 2,450 files, 47 MB. The root `.gitignore` has no rules for `src/data`, so pages, fonts and metadata are all tracked and shipped inside the package.

That is deliberate. The data is the product, and committing it makes every release reproducible byte for byte: each pack's `manifest.json` records the SHA-256 of every chunk and of `index.json`, and the upstream sources travel with it. See [Data Provenance](../guides/data-provenance.md). Regenerating replaces those files in place, so a data change always shows up as a reviewable diff.

---

## Data Generation Scripts

See [Data Generation Guide](../guides/data-generation.md) for complete scripts reference:

| Script | Generates | Output |
|--------|-----------|--------|
| `build-hafs-pack.ts` | Hafs text packs and ahkam | `packs/text/hafs-*` |
| `build-warsh-pack.ts` | QUD Warsh pack and ahkam | `packs/text/warsh-qud-604` |
| `build-warsh-print-pack.ts` | Printed Warsh pack | `packs/text/warsh-madani-print-604` |
| `build-page-chunks.ts` | Chunks, index, manifest, docs | `packs/text/<pack>/{manifest,index}.json` + `pages/` |
| `build-font-packs.ts` | Font manifests and coverage | `packs/fonts/*/manifest.json` |
| `build-metadata.ts` | Surah metadata | `metadata/surahs.json` + `provenance.json` |
| `generate-static-fonts.ts` | Static font map | `core/static/fonts.ts` |
| `generate-static-data.ts` | Static data map | `core/static/data.ts` |

---

## Key Statistics

| Metric | Value |
|--------|-------|
| Total Mushaf Pages | 604 |
| Total Surahs | 114 |
| Total Juz | 30 |
| Total Juz Entries | 60 (duplicated) |
| Lines per Page | 15 |
| Supported Layouts | 4 |
| Word faces per layout | 1 |

---

## Edition comparison

| Feature | `hafs-tanzil-unicode` | `hafs-madani-unicode` | `warsh-azraq-qud-unicode` | `warsh-azraq-madani-unicode` |
|---------|---------|---------|---------|---------|
| Encoding | Unicode | Unicode | Unicode | Unicode |
| Text | Tanzil 1.0.2 | printed DOCX | QUD corpus | printed DOCX |
| Ahkam | cpfair ranges | none | QUD ranges | none |
| Face | `hafs-text` | `hafs-text` | `warsh-text` | `warsh-text` |
| Ayah space | 6,236 | 6,236 | 6,214 | 6,214 |

See [Mushaf Comparison](../guides/mushaf-comparison.md) for the full table.

---

## Ahkam format

Ahkam travel inside the page chunk, on the word they annotate:

```typescript
type Word = {
  // …
  text: string;
  tajweed?: readonly [start: number, end: number, rule: string][];
};
```

`start` is inclusive, `end` exclusive, both counting codepoints of that word's
`text`. The Hafs pack has 70,085 non-overlapping ranges; the Warsh QUD pack has
50,083, with overlaps resolved by `layout.ahkamPrecedence`.
```json
{ "text": "هُدًى", "tajweed": [[0, 4, "ghunnah"]] }
```

---

## Usage Examples

### Loading Pages

```typescript
import { loadPage, loadAllPages } from 'open-quran-view/core';

// Load single page
const page = await loadPage('hafs-tanzil-unicode', 1);
console.log(page.lines.length); // 15

// Load all pages
const allPages = await loadAllPages('hafs-tanzil-unicode');
console.log(allPages.length); // 604
```

### Loading Metadata

```typescript
import { loadSurahs, loadJuzs } from 'open-quran-view/core';

// Load surahs
const surahs = await loadSurahs();
console.log(surahs.length); // 114
console.log(surahs[0].nameSimple); // "Al-Fatihah"

// Load juzs
const juzs = await loadJuzs();
console.log(juzs.length); // 60
console.log(juzs[0].juzNumber); // 1
```

### Getting Font URL

```typescript
import { getFontFileUrl } from 'open-quran-view/core/font-packs';

const url = getFontFileUrl('hafs-text', 'kfgqpc-hafs-v30');
// Returns the emitted URL of the KFGQPC Hafs V30 face
```

---

## Related Documentation

- [Static Assets Architecture](static-assets.md) - How static URLs are generated
- [Data Generation Guide](../guides/data-generation.md) - Script usage and examples
- [Mushaf Comparison](../guides/mushaf-comparison.md) - Choosing the right Mushaf layout
