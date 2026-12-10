# Open Quran View Documentation

High-performance universal Quran rendering library using Quran Foundation API.
  
## Overview

`open-quran-view` provides React and Web Component views for rendering Quran pages with high fidelity.

## Documentation Structure

```
docs/
├── index.md                    # This file
├── data-sources.md             # GENERATED: per-layout sources, versions, hashes
├── api/
│   └── views.md               # Views module API reference
├── architecture/
│   ├── open-quran-view-journey.md  # From idea to production story
│   ├── data-structure.md      # Data structures & file formats
│   ├── package-layout.md      # Layout registry, packs, delivery, add-a-layout
│   └── static-assets.md       # Static assets architecture (v0.2.0+)
└── guides/
    ├── simple-guide.md        # Simple integration guide (NEW)
    ├── advanced-guide.md      # Advanced showcase guide (Mubin) (NEW)
    ├── api-integration.md     # Quran Foundation API guide
    ├── data-generation.md      # Data generation scripts
    ├── data-provenance.md      # Upstream sources, hashes, verification
    ├── font-loading.md        # Font loading strategy (v0.2.0+)
    ├── font-compatibility.md  # Why DigitalKhatt was rejected; per-font coverage
    ├── mushaf-comparison.md   # Mushaf versions comparison
    └── responsive-sizing.md   # Responsive sizing guide
```

## Quick Start

### Installation

```bash
npm install open-quran-view
```

### React Component

```tsx
import { OpenQuranView } from 'open-quran-view/view';

function App() {
  return (
    <OpenQuranView
      page={1}
      mushafLayout="hafs-v2"
      width={600}
      height={850}
      onWordClick={(word) => console.log(word)}
    />
  );
}
```

### Web Component

```html
<script type="module">
  import { registerOpenQuranView } from 'open-quran-view/view/web';
  registerOpenQuranView();
</script>

<open-quran-view
  page="1"
  mushaf-layout="hafs-v2"
  width="600"
  height="850"
></open-quran-view>
```

## Features

- **Quran Foundation API** - Uses Quran Foundation API for platform-agnostic data.
- **Universal Views** - React component and Vanilla Web Component with consistent API.
- **TypeScript First** - Built with TypeScript for a robust development experience.
- **Static Assets System** - Pre-generated URLs for reliable font and data loading (v0.2.0+).
- **Multiple Mushaf Layouts** - Support for hafs-v2, hafs-v4, and hafs-unicode layouts.

## Production Showcase

For a fully-featured, production-grade implementation of `open-quran-view`, check out **[Mubin](https://mubin.adelpro.us.kg)**.

Mubin serves as our official showcase, highlighting how to build highly interactive and synchronized experiences:
- **Word-Level Audio Synchronization**: Seamless Quran recitation with dynamic word highlighting.
- **Word-Level Tafseer Popups**: In-context definitions and vocabulary analysis on click.
- **Ayah-Level Tafseer Triggers**: Clicking the verse marker displays full verse-level translation and Tafseer.
- **Mobile Responsive Design**: Clean reading modes optimized for mobile devices.

To see the source code, visit the [Mubin GitHub Repository](https://github.com/adelpro/mubin) or read our [Advanced Showcase Guide](guides/advanced-guide.md) to learn how to implement these patterns in your own app.

## Project Structure

```
open-quran-view/
├── src/
│   ├── core/               # Platform-agnostic core logic
│   │   ├── static/         # Generated static asset URLs (v0.2.0+)
│   │   ├── data-loader.ts  # Data loading with caching
│   │   ├── font-loader.ts  # Font loading utilities
│   │   └── lookup.ts       # Navigation & verse lookup
│   ├── view/
│   │   ├── react/          # React component
│   │   └── web/            # Web Component
│   └── data/               # Quran Foundation API data assets (generated)
├── docs/                   # Documentation
│   ├── api/                # API reference
│   ├── architecture/       # Architecture docs
│   └── guides/            # How-to guides
├── scripts/                # Data generation scripts
├── playground/             # Development playgrounds
└── dist/                   # Build output
```

## Scripts

| Script | Description |
|--------|-------------|
| `yarn generate:all` | Generate all data (metadata, pages, fonts, static assets) |
| `yarn generate:pages` | Generate page data from Quran Foundation API |
| `yarn generate:metadata` | Generate surah and juz metadata |
| `yarn generate:fonts` | Download fonts from verses.quran.foundation |
| `yarn generate:static:fonts` | Generate static font URLs |
| `yarn generate:static:data` | Generate static data URLs |
| `yarn generate:static` | Generate both static fonts and data URLs |
| `yarn build` | Build the package |
| `yarn prepare` | Auto-generate + build on install |

See [Static Assets Architecture](architecture/static-assets.md) for details.

## Porting to Other Frameworks (Flutter, Swift, Kotlin, Vue...)

`open-quran-view` is built on a **data-first and specification-first architecture**. 

While this repository maintains official rendering views for **React** and **Vanilla Web Components**, the underlying Quranic page layouts, metadata, and font glyph structures are completely framework-agnostic. 

If you are a mobile developer (Flutter, Swift, Kotlin) or a frontend developer using other frameworks (Vue, Svelte, Angular, SolidJS), we highly encourage you to build your own native views using our pre-generated specifications:

### How to Port:
1.  **Consume the Specification**: Read the [Data Structure Reference](architecture/data-structure.md) to understand the coordinate mapping, word elements, line structure, and metadata arrays.
2.  **Retrieve the Font Assets**: Use the WOFF2 font files per page layout (`data/fonts/` or fetched from CDN) to load fonts dynamically in your environment.
3.  **Map Coordinates & Tap Handlers**:
    *   In **Flutter**, draw the page structure inside a `CustomPainter` and use a `GestureDetector` to map coordinates to word boundaries.
    *   In **Vue/Svelte**, wrap the Vanilla Web Component (`view/web`) or build native canvas/SVG-based components.
    *   In **native iOS (Swift) / Android (Kotlin)**, draw the text layouts using native Canvas text rendering.

If you build an adapter, wrapper, or port for another framework, submit a PR! We would love to link your repository as an official community-supported view in this section.

## Related

- [Simple Integration Guide](guides/simple-guide.md) - Get started quickly with React & Web Components
- [Advanced Showcase Guide (Mubin)](guides/advanced-guide.md) - Learn how Mubin implements audio-sync and Tafseer
- [Open Quran View Journey](architecture/open-quran-view-journey.md) - The complete story from local files to Quran Foundation API
- [Views API](api/views.md) - Detailed API reference for React and Web Component
- [Data Structure](architecture/data-structure.md) - Data formats and file structures
- [Static Assets](architecture/static-assets.md) - Font and data URL generation (v0.2.0+)
- [Font Loading Guide](guides/font-loading.md) - Font loading strategy (v0.2.0+)
- [API Integration](guides/api-integration.md) - Quran Foundation API details
- [Data Generation](guides/data-generation.md) - Script usage and examples
- [Mushaf Comparison](guides/mushaf-comparison.md) - Choosing the right Mushaf layout
- [CHANGELOG](../CHANGELOG.md) - Version history
