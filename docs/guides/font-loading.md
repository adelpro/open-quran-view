# Font Loading Strategy

> Guide for understanding font loading in open-quran-view, including the v0.2.0+ static assets system.

---

## Table of Contents

1. [Overview](#overview)
2. [The Problem](#the-problem)
3. [Solution: Static Assets (v0.2.0+)](#solution-static-assets-v020)
4. [How It Works](#how-it-works)
5. [Data Generation](#data-generation)
6. [Runtime Resolution](#runtime-resolution)
7. [Per-Page Fonts (QCF V2 / V4) vs. Single Font (`hafs-unicode`)](#per-page-fonts-qcf-v2--v4-vs-single-font-hafs-unicode)
8. [React Native Bundle-Size Workaround (`new Function`)](#react-native-bundle-size-workaround-new-function)
9. [Migration Guide](#migration-guide)
10. [Related Documentation](#related-documentation)

---

## Overview

open-quran-view uses a **static assets system** (v0.2.0+) to reliably load fonts and data files. This system pre-generates `import.meta.url` based URLs at build time, eliminating runtime path resolution issues.

### Key Benefits

- âœ… Works in local development and published packages
- âœ… No external plugins required
- âœ… Type-safe font and data URLs
- âœ… Compatible with any bundler

---

## The Problem

### Legacy Approach (Before v0.2.0)

The original implementation constructed URLs at runtime:

```typescript
// âŒ Problematic approach (pre-v0.2.0)
const fontUrl = new URL("../data/fonts/hafs-v2/p1.woff2", import.meta.url).href;
const response = await fetch(fontUrl);
```

### Why It Fails

| Scenario | Behavior | Result |
|----------|----------|--------|
| **workspace: protocol** | Vite intercepts requests during dev | âœ… Works locally |
| **Published to npm** | Files in `node_modules` are inaccessible | âŒ Fails |
| **file:// URLs** | Browsers block HTTP requests to local files | âŒ Fails |

### Error Observed

```
Failed to load page: NetworkError: A network error occurred.
```

This occurred because browsers cannot make `fetch()` requests to `file://` URLs from `node_modules`.

---

## Solution: Static Assets (v0.2.0+)

The v0.2.0 release introduced a **static assets system** that pre-generates all asset URLs at build time.

### How It Works

```
â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
â”‚                    Build Time (generate-static-*)               â”‚
â”‚                                                                 â”‚
â”‚  1. Scan src/data/fonts/ for all font files                    â”‚
â”‚  2. Scan src/data/pages/ and src/data/metadata/                â”‚
â”‚  3. Generate TypeScript files with static URL constants         â”‚
â”‚  4. Output to src/core/static/                                  â”‚
â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
                              â”‚
                              â–¼
â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
â”‚                    Runtime (import.meta.url)                    â”‚
â”‚                                                                 â”‚
â”‚  1. Consumer imports static assets                              â”‚
â”‚  2. import.meta.url is resolved by the bundler                  â”‚
â”‚  3. fetch() receives correct URL                                â”‚
â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
```

---

## How It Works

### 1. Static Font URLs

**Generated file:** `src/core/static/fonts.ts`

```typescript
export const staticFonts = {
  "hafs-v2": {
    1: new URL("../../data/fonts/hafs-v2/p1.woff2", import.meta.url).href,
    2: new URL("../../data/fonts/hafs-v2/p2.woff2", import.meta.url).href,
    // ... 604 entries
  },
  "hafs-v4": { /* ... */ },
  "hafs-unicode": { /* ... */ },
} as const;

export function getFontUrl(layout: MushafLayout, page: number): string {
  const pageStr = String(page);
  return staticFonts[layout]?.[pageStr];
}
```

### 2. Static Data URLs

**Generated file:** `src/core/static/data.ts`

```typescript
export const staticData = {
  packs: {
    // Pack root; pages live at <root>pages/NNN.json
    "hafs-v2": new URL("../../data/pages/hafs-v2/manifest.json", import.meta.url)
      .href.replace(/manifest\.json$/, ""),
    "hafs-v4": "â€¦",
    "hafs-unicode": "â€¦",
  },
  metadata: {
    surahs: new URL("../../data/metadata/surahs.json", import.meta.url).href,
    juz: new URL("../../data/metadata/juz.json", import.meta.url).href,
  },
} as const;

export function getPackBaseUrl(layout: string): string {
  return staticData.packs[layout];
}

export function getMetadataUrl(type: "surahs" | "juz"): string {
  return staticData.metadata[type];
}
```

---

## Data Generation

Static assets are generated by running the generation scripts:

### Individual Scripts

```bash
# Generate static font URLs
yarn generate:static:fonts

# Generate static data URLs
yarn generate:static:data
```

### Combined

```bash
# Generate both
yarn generate:static

# Or generate everything (metadata, pages, fonts, static assets)
yarn generate:all
```

### Build Integration

The `prepare` script in `package.json` runs automatically:

```json
{
  "scripts": {
    "prepare": "yarn generate:all && yarn build"
  }
}
```

---

## Runtime Resolution

### How import.meta.url Works

When the static assets are imported at runtime:

```typescript
// In the consumer's application
import { getFontUrl } from 'open-quran-view/core/static/fonts';

const fontUrl = getFontUrl('hafs-v2', 1);
// Returns something like:
// - Vite dev:   http://localhost:5173/node_modules/open-quran-view/dist/data/fonts/hafs-v2/p1.woff2
// - Production: /node_modules/open-quran-view/dist/data/fonts/hafs-v2/p1.woff2
```

The bundler (Vite, webpack, etc.) correctly resolves `import.meta.url` because the URLs were pre-generated with the correct relative paths.

### Build Output

After running `yarn build`, the static assets are included in the package:

```
dist/
â”œâ”€â”€ core/
â”‚   â””â”€â”€ static/
â”‚       â”œâ”€â”€ fonts.js    # Static font URLs
â”‚       â””â”€â”€ data.js     # Static data URLs
â”œâ”€â”€ data/
â”‚   â”œâ”€â”€ fonts/
â”‚   â”‚   â””â”€â”€ hafs-v2/p1.woff2...
â”‚   â””â”€â”€ pages/
â”‚       â””â”€â”€ hafs-v2/pages.json
â””â”€â”€ view/
    â”œâ”€â”€ react/index.js
    â””â”€â”€ web/index.js
```

## Per-Page Fonts (QCF V2 / V4) vs. Single Font (`hafs-unicode`)

The three mushaf layouts ship very different asset shapes, determined entirely by what the **Quran Foundation API** publishes at [verses.quran.foundation/fonts/quran/hafs](https://verses.quran.foundation/fonts/quran/hafs):

| Layout | Mushaf ID | Font source | API asset shape |
| --- | --- | --- | --- |
| `hafs-v2` | 1 | QCF V2 (Madinah Mushaf) | **604 per-page TTFs** â€” `â€¦/v2/woff2/p{PAGE}.woff2` |
| `hafs-v4` | 19 | QCF V4 (Tajweed, COLRv1) | **604 per-page TTFs** â€” `â€¦/v4/colrv1/woff2/p{PAGE}.woff2` |
| `hafs-unicode` | 5 | KFGQPC Uthmanic Hafs (real Unicode Arabic) | **Single TTF** â€” `â€¦/uthmanic_hafs/UthmanicHafs1Ver18.woff2` |

**Why per-page for QCF V2 / V4?** Each page font contains only that page's glyphs, encoded in the **Unicode Private Use Area (PUA)**. The QCF fonts were designed this way to match the printed Madinah Mushaf exactly â€” every page is a self-contained glyph set, ~40 KB instead of ~15 MB for a unified font. The Quran Foundation only ever publishes them per-page; there is no single-file V2 or V4 download. The codebase preserves that design at the consumer side (see `src/core/static/fonts.rn.ts` for RN, `src/core/static/fonts.ts` for web).

**`hafs-unicode` is the single-file layout.** It uses real Unicode Arabic text (no PUA), so one font covers the entire Mushaf. The web and RN loaders treat it as a two-part special case ([src/core/font-loader.ts](src/core/font-loader.ts), [src/core/font-loader.rn.ts](src/core/font-loader.rn.ts)): one face for the Quran text and `AyatQuran2-PVKGm.ttf` for ayah-end markers, both loaded once at startup.

**Font choice changed on 2026-12-12.** The layout used to render with DigitalKhatt Madina. That face is written for the Tanzil/Uthmani encoding while the page text is QPC Hafs, so it silently substituted another typeface for 6,670 mark positions per mushaf. It is being removed from the variant list; the text now comes from the Quran Foundation tajweed field and renders with faces that cover it completely (Amiri by default, with Amiri Quran, Scheherazade New, Noto Naskh and KFGQPC Uthmanic Hafs as alternatives). The exact binaries, hashes and measurements are in [Font Compatibility](font-compatibility.md).

**Trade-off.** QCF V2 / V4 give pixel-perfect Madinah Mushaf rendering with tajweed coloring (V4 uses COLRv1). `hafs-unicode` gives selectable, copy-pasteable Unicode Arabic with KFGQPC glyph quality. Choose by use case:

- Visual QA against the printed Mushaf â†’ `hafs-v2` or `hafs-v4`
- Selectable text / smaller bundle / faster cold start â†’ `hafs-unicode`

---

## React Native Bundle-Size Workaround (`new Function`)

For RN consumers, QCF V2 / V4's 604 per-page TTFs would balloon the initial JS bundle if every page were pre-listed as a `require()` thunk. The fix is the dynamic loader in `src/core/static/fonts.rn.ts`:

```ts
"hafs-v2": {
  forPage: (page: number): unknown => {
    const num = String(page).padStart(3, "0");
    const dynamicRequire: (p: string) => unknown = new Function(
      "p",
      "return require(p);",
    ) as (p: string) => unknown;
    return dynamicRequire("../../data/fonts/hafs-v2-ttf/p" + num + ".ttf");
  },
},
```

**Why `new Function` and not `eval`?** Metro (â‰¥ 0.81, the Expo SDK 53 default) has a static analyzer that **scans string literals passed to `eval` for `require()` calls** and walks those paths even when part of the argument is runtime-built. `eval('require("â€¦/p' + num + '.ttf")')` is treated as 604 discoverable requires because Metro can see the `"â€¦/p"` + `".ttf"` prefix pattern. Metro **does not decompile the body of a `Function` constructed via the `Function` constructor**, so wrapping `require` in `new Function("p", "return require(p);")` defeats the static analyzer entirely. Only the TTF for the page actually rendered enters the dependency graph.

This is the only known pattern that works against modern Metro. If you ever switch to a different bundler (webpack, vite, â€¦) the same shape works because none of them decompile `Function` constructor bodies either.

---

## Migration Guide

### For Consumers (Using open-quran-view)

#### v0.2.0+ (Recommended)

No special configuration needed:

```bash
npm install open-quran-view
```

```tsx
import { OpenQuranView } from 'open-quran-view/view';

function App() {
  return <OpenQuranView page={1} mushafLayout="hafs-v2" />;
}
```

#### Before v0.2.0 (Legacy)

Required manual setup with Vite plugin (see [archived documentation]).

### For Contributors

If you modify data files, regenerate static assets:

```bash
# After modifying src/data/fonts/ or src/data/pages/
yarn generate:static
yarn build
```

---

## Related Documentation

- [Static Assets Architecture](architecture/static-assets.md) - Detailed technical documentation
- [Data Structure](architecture/data-structure.md) - File formats and structure
- [Data Generation Guide](guides/data-generation.md) - How to generate data and fonts
- [Font Compatibility](guides/font-compatibility.md) - Per-font coverage, why DigitalKhatt was rejected
- [Mushaf Comparison](guides/mushaf-comparison.md) - Choosing Mushaf layouts

