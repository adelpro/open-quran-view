# Static assets architecture

The package ships generated TypeScript maps of resolved asset URLs, so a
consumer does not configure a public path and bundlers cannot rewrite the
paths at the wrong level.

## Directory structure

```
src/
├── core/
│   └── static/
│       ├── fonts.ts      # generated: font pack id -> variant id -> URL
│       ├── fonts.rn.ts   # generated: React Native require thunks
│       ├── data.ts       # generated: pack roots, page counts, metadata URLs
│       └── data.rn.ts    # generated: React Native page requires
├── data/
│   ├── packs/
│   │   ├── text/         # four bundled + five opt-in text packs
│   │   └── fonts/        # three bundled + five opt-in font packs
│   ├── metadata/         # surahs, juz and their provenance
│   ├── shared/           # surah-name face
│   └── assets/           # quran-assets ornaments + legacy frame SVG
└── scripts/
    └── generate-static-*.ts
```

## Generation

`scripts/generate-static-fonts.ts` reads each font pack manifest and emits one
URL per variant:

```typescript
// src/core/static/fonts.ts (generated)
export const staticFonts = {
  "hafs-text": {
    "kfgqpc-hafs-v30": new URL("../../data/packs/fonts/hafs-text/KFGQPC-Hafs-V30.ttf", import.meta.url).href,
    "amiri": new URL("../../data/packs/fonts/hafs-text/Amiri-Regular.ttf", import.meta.url).href,
    // …
  },
  "warsh-text": { /* … */ },
  "ayah-quran-2": { /* … */ },
} as const;
```

`scripts/generate-static-data.ts` reads the text pack manifests and metadata
directory:

```typescript
// src/core/static/data.ts (generated)
export const staticData = {
  textPacks: {
    "hafs-tanzil-604": "<url>/",       // pack root, always ends in a slash
    "hafs-madani-print-604": "<url>/",
    "warsh-qud-604": "<url>/",
    "warsh-madani-print-604": "<url>/",
  },
  textPackPageCounts: { "hafs-tanzil-604": 604, /* … */ },
  fontPackManifests: { "hafs-text": "<url>/manifest.json", /* … */ },
  metadata: { juz: "<url>", surahs: "<url>" },
  shared: { surahname: "<url>" },
  assets: { surahFrame: "<url>" },
  ornaments: {
    "mushaf-hafs-madinah-mumtaza": {
      ayahMarker: { url: "<url>", viewBox: [76.699, 100], slot: [12.62, 33.0, 50.49, 33.98] },
      surahHeader: { url: "<url>", viewBox: [854.688, 100], slot: [256.25, 7.81, 342.19, 83.59] },
    },
    // one entry per vendored printed-mushaf style
  },
} as const;

export function getTextPackBaseUrl(packId: string): string;
export function getPackBaseUrl(layout: string): string;
export function getTextPackPageCount(layout: string): number;
export function getPagesUrl(layout: string): string; // alias of getPackBaseUrl
export function getMetadataUrl(type: "surahs" | "juz"): string;
export function getSurahNameFontUrl(): string;
export function getSurahFrameUrl(): string;
export function getAyahMarker(style: string): OrnamentAsset | undefined;
export function getSurahHeader(style: string): OrnamentAsset | undefined;
```

The ornament entries are read from the SVGs themselves: the generator takes
`viewBox` and `data-slot` so the renderer can place live text (the ayah number,
the surah name) without hard-coding geometry. A style with no directory is
simply absent, and `getAyahMarker` / `getSurahHeader` return `undefined`.

The Vite gotcha is why the generator points at a real file and strips its name:
`new URL(x, import.meta.url)` is rewritten by Vite in dev, and a bare directory
resolves to `<dir>/index.json` instead of the pack root.

## Runtime

```typescript
import { getPackBaseUrl } from 'open-quran-view/core/static/data';
import { getFontFileUrl } from 'open-quran-view/core/font-packs';

const packRoot = getPackBaseUrl('hafs-tanzil-unicode'); // <root>pages/001.json
const face = getFontFileUrl('hafs-text', 'kfgqpc-hafs-v30');
```

`setDataBaseUrl` can point text packs at a self-hosted mirror or an
immutable CDN commit; it does not rewrite the font map, which stays bundled.

## React Native

`fonts.rn.ts` and `data.rn.ts` use `() => require("…")` thunks so Metro
bundles the files lazily. The static `*.rn.ts` modules are externalized in
`tsup.config.ts` (regex `/static/(fonts|data).rn/`) so those thunks are not
inlined into `dist/view/rn/index.js`.

## Scripts

| Script | Description |
|--------|-------------|
| `yarn generate:static:fonts` | Writes `fonts.ts` and `fonts.rn.ts` |
| `yarn generate:static:data` | Writes `data.ts` and `data.rn.ts` |
| `yarn generate:static` | Runs all four generators |
| `yarn generate:font-packs` | Rebuilds font manifests before the static maps |
| `npx tsx scripts/fetch-quran-assets.ts` | Re-vendors the pinned quran-assets ornaments |

## Build output

```
dist/
├── core/
│   └── static/       # copied from src/core/static
├── data/
│   ├── packs/text/   # copied from src/data/packs/text
│   ├── packs/fonts/  # copied from src/data/packs/fonts
│   ├── metadata/
│   ├── shared/
│   └── assets/
└── view/
    ├── react/
    ├── web/
    └── rn/
```

## Troubleshooting

**`Data pack not found: <id>`** — the layout names a pack the static map does
not have. Run `yarn generate:static` after building the pack.

**`Font not found: <pack>/<key>`** — same cause on the font map; regenerate.

**404 on a chunk** — check `dist/data/packs/text/<packId>/pages/001.json`
exists. `tsup` copies the packs on every build.

## Related files

- [`tsup.config.ts`](../../tsup.config.ts)
- [`scripts/generate-static-fonts.ts`](../../scripts/generate-static-fonts.ts)
- [`scripts/generate-static-data.ts`](../../scripts/generate-static-data.ts)
- [`src/core/static/data.ts`](../../src/core/static/data.ts)
- [`scripts/fetch-quran-assets.ts`](../../scripts/fetch-quran-assets.ts)
