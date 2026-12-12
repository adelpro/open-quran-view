# Open Quran View Documentation

High-performance universal Quran rendering library built on the King Fahd
Complex printed mushaf and licensed text corpora. No API, no credentials.

## Overview

`open-quran-view` renders 604-page mushafs with real Unicode text on the
printed King Fahd grid, in React, as a Web Component, and in React Native.

## Documentation structure

```
docs/
├── index.md                    # This file
├── data-sources.md             # GENERATED: per-pack sources, versions, hashes
├── api/
│   └── views.md                # Views module API reference
├── architecture/
│   ├── open-quran-view-journey.md  # From idea to production story
│   ├── data-structure.md       # Data structures & file formats
│   ├── package-layout.md       # Layout registry, packs, delivery, add-a-layout
│   ├── warsh-v30.md            # V30 Warsh edition, ahkam re-projection, the two-ayah fix
│   └── static-assets.md        # Static assets architecture
└── guides/
    ├── simple-guide.md         # Simple integration guide
    ├── advanced-guide.md       # Advanced showcase guide (Mubin)
    ├── data-generation.md      # Data generation scripts
    ├── data-provenance.md      # Upstream sources, hashes, verification
    ├── font-loading.md         # Font loading strategy
    ├── font-compatibility.md   # Coverage measurements and the dropped faces
    ├── mushaf-comparison.md    # Choosing between the four editions
    └── responsive-sizing.md    # Responsive sizing guide
```

## Quick start

### Installation

```bash
npm install open-quran-view
```

### React component

```tsx
import { OpenQuranView } from 'open-quran-view/view';

function App() {
  return (
    <OpenQuranView
      page={1}
      mushafLayout="hafs-tanzil-unicode"
      width={600}
      height={850}
      onWordClick={(word) => console.log(word)}
    />
  );
}
```

### Web component

```html
<script type="module">
  import { registerOpenQuranView } from 'open-quran-view/view/web';
  registerOpenQuranView();
</script>

<open-quran-view
  page="1"
  mushaf-layout="hafs-tanzil-unicode"
  width="600"
  height="850"
></open-quran-view>
```

## The four editions

| Layout id | Text pack | Text | Ahkam | Font pack |
| --- | --- | --- | --- | --- |
| `hafs-tanzil-unicode` | `hafs-tanzil-604` | Tanzil Uthmani 1.0.2 | cpfair, exact | `hafs-text` |
| `hafs-madani-unicode` | `hafs-madani-print-604` | printed DOCX | none | `hafs-text` |
| `warsh-azraq-qud-unicode` | `warsh-v30-604` | King Fahd Warsh V30 | QUD, re-projected | `warsh-text` |
| `warsh-azraq-madani-unicode` | `warsh-v30-print-604` | King Fahd Warsh V30 | none | `warsh-text` |

All four draw the King Fahd Hafs or Warsh grid (604 pages, 15 lines) with the
KFGQPC face; the options differ by the text edition and by whether the pack
carries ahkam ranges. Both Warsh layouts now carry the rebuilt Warsh 3.0 text:
cleaner typeface, standard Unicode encoding, and the same ahkam carried over by
letter alignment. Migration notes, including what changed for consumers, are in
[warsh-v30.md](architecture/warsh-v30.md).

## Features

- **King Fahd sources only** — layout and fonts from the King Fahd Complex,
  text from Tanzil (Hafs) and the QUD corpus (Warsh). No API and no
  credentials at build or run time.
- **Ahkam as data** — codepoint ranges into the exact stored text, so nothing
  is aligned at render time.
- **Universal views** — React component, Web Component and React Native entry
  points with the same props.
- **TypeScript first** — the layout registry is the single source of truth and
  `MushafLayout` is derived from it.
- **Chunked packs** — one file per page; first paint fetches one page, not the
  whole mushaf.

## Breaking change in 0.8.0

The Quran Foundation layouts and their QCF page fonts are gone. Consumers
pinning a removed id must move to one of the four ids above:

| Removed | Replacement |
| --- | --- |
| `hafs-v2`, `hafs-v4` | `hafs-madani-unicode` (printed page) or `hafs-tanzil-unicode` (Tanzil text + ahkam) |
| `hafs-unicode` | `hafs-tanzil-unicode` |
| `hafs-uthmani`, `hafs-uthmani-604` | `hafs-tanzil-unicode` |
| `hafs-madani-604-unicode` | `hafs-madani-unicode` or `hafs-tanzil-unicode` |
| `warsh-azraq-unicode` | `warsh-azraq-qud-unicode` (ahkam) or `warsh-azraq-madani-unicode` (print) |

`requireLayout` throws `Unknown mushaf layout` with the known ids, and
[CHANGELOG.md](../CHANGELOG.md) records the full note.

## Project structure

```
open-quran-view/
├── src/
│   ├── core/               # Platform-agnostic core logic
│   │   ├── static/         # Generated static asset URLs
│   │   ├── data-loader.ts  # Data loading with caching
│   │   ├── font-loader.ts  # Font loading utilities
│   │   └── lookup.ts       # Navigation & verse lookup
│   ├── registry/           # Layout descriptors (single source of truth)
│   ├── view/
│   │   ├── react/          # React component
│   │   └── web/            # Web Component
│   └── data/               # Text packs, font packs and metadata (generated)
├── docs/                   # Documentation
├── scripts/                # Data generation scripts
├── playground/             # Development playgrounds
└── dist/                   # Build output
```

## Scripts

| Script | Description |
|--------|-------------|
| `yarn generate:packs` | Rebuild page chunks from a pack's `pages.json` |
| `yarn generate:font-packs` | Rebuild font manifests and coverage |
| `yarn generate:metadata` | Write `surahs.json` from the printed headers and pack index |
| `yarn generate:static` | Regenerate the static fonts and data URL modules |
| `yarn build` | Build the package |

See [Data Generation](guides/data-generation.md) for the full pipeline and
[Static Assets Architecture](architecture/static-assets.md) for the URL layer.

## Porting to other frameworks

The page packs, font packs and metadata are framework-agnostic files, so a
Flutter, Swift, Kotlin or Vue view can read the same data:

1. **Read the specification** — [Data Structure Reference](architecture/data-structure.md).
2. **Load the fonts** — the KFGQPC face and the alternative OFL faces from the
   font pack; no per-page fonts.
3. **Map coordinates and taps** — draw lines and words from the page chunks and
   map hit tests to word boxes.

## Related

- [Simple Integration Guide](guides/simple-guide.md)
- [Advanced Showcase Guide (Mubin)](guides/advanced-guide.md)
- [Open Quran View Journey](architecture/open-quran-view-journey.md)
- [Views API](api/views.md)
- [Data Structure](architecture/data-structure.md)
- [Static Assets](architecture/static-assets.md)
- [Font Loading Guide](guides/font-loading.md)
- [Data Generation](guides/data-generation.md)
- [Data Provenance](guides/data-provenance.md)
- [Mushaf Comparison](guides/mushaf-comparison.md)
- [CHANGELOG](../CHANGELOG.md)
