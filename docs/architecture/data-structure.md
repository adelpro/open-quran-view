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
│       ├── api-integration.md     # Quran Foundation API guide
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
├── pages/                        # Quran page packs
│   ├── hafs-v2/                  # QCF V2
│   │   ├── manifest.json        # pack id, totals, per-file sha256, sources
│   │   ├── index.json           # verse -> page lookup, surah page spans
│   │   └── pages/               # 604 chunks: 001.json ... 604.json
│   ├── hafs-v4/                  # QCF V4 Tajweed
│   └── hafs-unicode/             # Unicode
├── metadata/                     # Quran metadata
│   ├── surahs.json              # 114 surahs
│   └── juz.json                 # 30 juz (60 entries)
├── tajweed/
│   └── tajweed.json             # Per-word tajweed runs (6,173 ayahs)
└── fonts/                        # Font files (woff2)
    ├── hafs-v2/                  # 604 files
    │   ├── p1.woff2
    │   ├── p2.woff2
    │   └── ... (p1-p604)
    └── hafs-v4/                  # 604 files
        ├── p1.woff2
        ├── p2.woff2
        └── ... (p1-p604)
```

---

## Pages Data Format

A pack is a directory, not a single file. See
[Package layout](package-layout.md) for the full contract.

```text
src/data/pages/{layout}/
  manifest.json   pack id, version, totals, per-file sha256, sources
  index.json      pageCount, ayahCount, versePages, ayahEndPages, surahs
  pages/001.json  one Page object per file
  pages/002.json
  ...
```

### File: `src/data/pages/{layout}/pages/{NNN}.json`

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

## Font Files

### Directory: `src/data/fonts/{layout}/`

**Files:** 604 `.woff2` files per layout

| Layout | Directory | Count | Example |
|--------|-----------|-------|---------|
| `hafs-v2` | `fonts/hafs-v2/` | 604 | `p1.woff2`, `p180.woff2`, `p604.woff2` |
| `hafs-v4` | `fonts/hafs-v4/` | 604 | `p1.woff2`, `p180.woff2`, `p604.woff2` |

### Font Resources

For Quranic font development and alternative implementations, see:

- [DigitalKhatt](https://github.com/DigitalKhatt) - Advanced font typesetting for Quranic scripts
- [Ayat Quran 286](https://www.fontspace.com/ayat-quran-286-font-f111904) - Aya marker font reference

### File Naming Convention

```
p{pageNumber}.woff2
```

| Page | Filename |
|------|----------|
| 1 | `p1.woff2` |
| 100 | `p100.woff2` |
| 604 | `p604.woff2` |

### Font URL Pattern

```typescript
import { getFontUrl } from 'open-quran-view/core/static/fonts';

const url = getFontUrl('hafs-v2', 1);
// Returns: "/data/fonts/hafs-v2/p1.woff2" (at runtime)
```

---

## File Sizes

| Directory | Files | Size |
|-----------|-------|------|
| `data/pages/hafs-v2/` | 606 (manifest + index + 604 chunks) | 22.8 MB |
| `data/pages/hafs-v4/` | 606, byte-identical content to hafs-v2 | 22.8 MB |
| `data/pages/hafs-unicode/` | 606 | 21.3 MB |
| `data/fonts/hafs-v2/` | 604 | 97.7 MB |
| `data/fonts/hafs-v4/` | 604 | 50.7 MB |
| `data/fonts/hafs-unicode/` | 2 | 2.2 MB |
| `data/tajweed/` | 1 (tajweed.json) | 1.6 MB |
| `data/metadata/` + `data/shared/` | 3 | under 1 MB |
| **Total** | 1,222 | ~220 MB |

---

## Committed data

Everything under `src/data/` is committed: 1,222 files, about 220 MB. The root `.gitignore` has no rules for `src/data`, so pages, fonts and metadata are all tracked and shipped inside the package.

That is deliberate. The data is the product, and committing it makes every release reproducible byte for byte: each pack's `manifest.json` records the SHA-256 of every chunk and of `index.json`, and the upstream sources travel with it. See [Data Provenance](../guides/data-provenance.md). Regenerating replaces those files in place, so a data change always shows up as a reviewable diff.

---

## Data Generation Scripts

See [Data Generation Guide](guides/data-generation.md) for complete scripts reference:

| Script | Generates | Output |
|--------|-----------|--------|
| `fetch-metadata.ts` | Surahs, Juz | `metadata/surahs.json`, `metadata/juz.json` |
| `fetch-pages.ts` | Raw page data | `pages/{layout}/pages.json` (input) |
| `build-page-chunks.ts` | Page packs | `pages/{layout}/{manifest,index}.json` + `pages/` |
| `download-fonts.ts` | Font files | `fonts/{layout}/p*.woff2` |
| `generate-static-fonts.ts` | Static URLs | `core/static/fonts.ts` |
| `generate-static-data.ts` | Static URLs | `core/static/data.ts` |
| `build-tajweed.ts` | Tajweed runs | `tajweed/tajweed.json` |

---

## Key Statistics

| Metric | Value |
|--------|-------|
| Total Mushaf Pages | 604 |
| Total Surahs | 114 |
| Total Juz | 30 |
| Total Juz Entries | 60 (duplicated) |
| Lines per Page | 15 |
| Supported Layouts | 3 |
| Font Files per Layout | 604 |

---

## Layout Comparison

| Feature | hafs-v2 | hafs-v4 | hafs-unicode |
|---------|---------|---------|--------------|
| Font Type | Glyph | Glyph + Color | Unicode |
| Uses code_v2 | ✅ Yes | ✅ Yes | ❌ No |
| Tajweed Colors | ❌ No | ✅ Baked into the font | ✅ Opt-in rule layer |
| Recommended | ✅ Yes | ⚠️ Optional | ❌ Simple only |
| File Size (pages) | ~25 MB | ~25 MB | ~15 MB |
| File Size (fonts) | ~25 MB | ~30 MB | N/A |

See [Mushaf Versions Comparison](guides/mushaf-comparison.md) for detailed analysis.

---

## Tajweed Data Format

### File: `src/data/tajweed/tajweed.json`

Built by `scripts/build-tajweed.ts` from the cpfair annotations, in the codepoint space of `hafs-unicode`. Offsets are stored per word, so the renderer never does offset arithmetic.

```typescript
type TajweedJSON = Record<
  string,                                // "surah:verse"
  [position: number, runs: [start: number, end: number, rule: string][]][]
>;
```

`start` is inclusive, `end` exclusive, both counting codepoints of that word's `text`. Runs never overlap. Only 6,173 of the 6,236 ayahs carry annotations.

```json
{
  "2:5": [[1, [[0, 4, "ghunnah"], [5, 9, "madd_2"]]]]
}
```

---

## Usage Examples

### Loading Pages

```typescript
import { loadPage, loadAllPages } from 'open-quran-view/core';

// Load single page
const page = await loadPage('hafs-v2', 1);
console.log(page.lines.length); // 15

// Load all pages
const allPages = await loadAllPages('hafs-v2');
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
import { getFontUrl } from 'open-quran-view/core/static/fonts';

const url = getFontUrl('hafs-v2', 1);
// Returns: "/data/fonts/hafs-v2/p1.woff2" (at runtime)
```

---

## Related Documentation

- [Static Assets Architecture](static-assets.md) - How static URLs are generated
- [API Integration Guide](guides/api-integration.md) - Quran Foundation API details
- [Data Generation Guide](guides/data-generation.md) - Script usage and examples
- [Mushaf Comparison](guides/mushaf-comparison.md) - Choosing the right Mushaf layout
