<p align="center">
  <img src="assets/quran-mark.png" alt="open-quran-view mark" width="96" />
</p>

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
│   ├── multi-riwaya.md         # The five opt-in riwayat, packaging, fonts
│   └── static-assets.md        # Static assets architecture
└── guides/
    ├── simple-guide.md         # Simple integration guide
    ├── advanced-guide.md       # Advanced showcase guide (Mubin)
    ├── data-generation.md      # Data generation scripts
    ├── data-provenance.md      # Upstream sources, hashes, verification
    ├── font-loading.md         # Font loading strategy
    ├── font-compatibility.md   # Coverage measurements and the dropped faces
    ├── mushaf-comparison.md    # Choosing between the nine layouts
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

## The nine layouts

Four ship inside the package; five are opt-in and load from the CDN after
`setDataBaseUrl("<root>/")`. All nine draw a 604-page King Fahd grid, each in
its own ayah space.

| Layout id | Text pack | Text | Ayat | Ahkam | Font pack | Bundled |
| --- | --- | --- | --- | --- | --- | --- |
| `hafs-tanzil-unicode` | `hafs-tanzil-604` | Tanzil Uthmani 1.0.2 | 6,236 | cpfair, exact | `hafs-text` | yes |
| `hafs-madani-unicode` | `hafs-madani-print-604` | printed DOCX | 6,236 | none | `hafs-text` | yes |
| `warsh-azraq-qud-unicode` | `warsh-v30-604` | King Fahd Warsh V30 | 6,214 | QUD, re-projected | `warsh-text` | yes |
| `warsh-azraq-madani-unicode` | `warsh-v30-print-604` | King Fahd Warsh V30 | 6,214 | none | `warsh-text` | yes |
| `qalun-madani-unicode` | `qalun-v30-604` | King Fahd Qalun 3.0 | 6,214 | none | `qalun-text` | opt-in |
| `duri-madani-unicode` | `duri-v20-604` | King Fahd Duri 2.0 | 6,217 | none | `duri-text` | opt-in |
| `susi-madani-unicode` | `susi-v30-604` | King Fahd Susi 3.0 | 6,218 | none | `susi-text` | opt-in |
| `shubah-madani-unicode` | `shubah-v30-604` | King Fahd Shubah 3.0 | 6,236 | none | `shubah-text` | opt-in |
| `bazzi-madani-unicode` | `bazzi-v30-604` | King Fahd Bazzi 3.0 | 6,220 | none | `bazzi-text` | opt-in |

The four bundled ids differ by text edition and by whether the pack carries
ahkam ranges; both Warsh layouts carry the rebuilt Warsh 3.0 text, with its
migration notes in [warsh-v30.md](architecture/warsh-v30.md).

The five opt-in ids carry the printed King Fahd edition with no ahkam layer:
`quranic-phonemizer` supports Hafs and Warsh only. Their fonts resolve from the
same base URL as their text (`<root>/<packId>/manifest.json` and the face
files beside it). Packaging, per-edition ayah spaces and the missing Bazzi
ornament are covered in [multi-riwaya.md](architecture/multi-riwaya.md).

The bundled React playground is branded **عارض القرآن**, with the open-mushaf
mark at `playground/vite-react/src/assets/mushaf-mark.png` used as a CSS mask.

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
