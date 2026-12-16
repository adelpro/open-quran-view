<p align="center">
  <img src="docs/assets/quran-mark.png" alt="open-quran-view mark" width="120" />
</p>

# open-quran-view

[NPM Package](https://www.npmjs.com/package/open-quran-view)
·
[Interactive Docs](https://adelpro.us.kg/open-quran-view/)
·
[Advanced Demo (Mubin)](https://mubin.adelpro.us.kg)
·
[Advanced Source (Mubin)](https://github.com/adelpro/mubin)
·
[Basic Demo](https://open-quran-view-react.netlify.app/)
·
[Basic Source](https://github.com/adelpro/open-quran-view-react)

High-performance universal Quran rendering library built on the King Fahd printed mushaf. No API, no credentials.

`open-quran-view` provides React, Web Component and React Native views for rendering Quran pages with high fidelity.

The package mark is the Kufic monogram at `docs/assets/quran-mark.png`, also used as the app icon and each playground's brand. The React playground applies it as a CSS mask so it follows the light and dark theme.

---

## Screenshots

| React playground — Hafs (Tanzil, ahkam) | React playground — Warsh (V30, ahkam) |
| --- | --- |
| ![Hafs Tanzil with per-letter ahkam](screenshots/hafs-tanzil-ahkam.png) | ![Warsh V30 with per-letter ahkam](screenshots/warsh-azraq-ahkam.png) |

| React Native on Android — Al-Fatiha | React Native on Android — Ali 'Imran, page 50 |
| --- | --- |
| ![React Native reader on Android showing Al-Fatiha with per-letter ahkam](screenshots/rn-android-ahkam.png) | ![React Native reader on Android showing the first page of Ali 'Imran with per-letter ahkam](screenshots/rn-al-imran-first-page.png) |

| Open Mushaf Native — folded phone | Open Mushaf Native — unfolded portrait |
| --- | --- |
| ![Mubin reader on a folded phone showing Al-Fatiha](screenshots/mubin-phone-reader.png) | ![Mubin reader unfolded in portrait showing Al-Fatiha](screenshots/mubin-foldable-portrait.png) |

| Open Mushaf Native — foldable spread, pages 53–54 | Open Mushaf Native — foldable spread, pages 603–604 |
| --- | --- |
| ![Mubin on an unfolded foldable showing pages 53 and 54 side by side](screenshots/mubin-foldable-spread-53-54.png) | ![Mubin on an unfolded foldable showing pages 603 and 604 side by side](screenshots/mubin-foldable-spread-603-604.png) |

---

## 🌟 Advanced Showcase: Mubin

For a fully-featured, production-grade application leveraging `open-quran-view` for advanced interactions, check out **[Mubin](https://mubin.adelpro.us.kg)** ([GitHub Repository](https://github.com/adelpro/mubin)).

Mubin demonstrates production-grade features built on top of this package, including:
- **Word-Level Audio Highlight Synchronization**: Synchronized reciter audio driven by word timestamps.
- **Word-Level Tafseer Popup**: Clicking individual words overlays a translation and Tafseer definition.
- **Ayah-Level Tafseer trigger**: Tapping the verse markers shows full Ayah-level translation and commentary.
- **Responsive Layout**: Adapts dynamically across desktop, tablet, and mobile screens.

Read our [Advanced Showcase Guide](docs/guides/advanced-guide.md) to learn how to implement these patterns in your own app.

---

## Features

- **King Fahd sources** - Layout and fonts from the King Fahd Complex, text from Tanzil (Hafs) and the rebuilt King Fahd Warsh 3.0 edition (with QUD ahkam re-projected).
- **Universal Views** - React component, Vanilla Web Component and React Native with consistent props and word-level interactivity.
- **TypeScript First** - Built with TypeScript; the layout registry is the single source of truth.
- **Static Assets** - Self-contained text packs, font packs and metadata included in the package.
- **Word-Level Interactivity** - Click on words for tafseer and explanations.
- **Four Bundled Editions, Five Opt-in** - Tanzil and printed Hafs, QUD and printed Warsh ship in the package; Qalun, Duri, Susi, Shubah and Bazzi are printed King Fahd editions served from the CDN.
- **Ahkam as Data** - Exact codepoint ranges into the stored text; no render-time alignment.
- **Per-letter Ahkam in Every View** - React, Web Component and React Native colour each tajweed rule on its exact letters. React Native uses shape-safe runs (ZWJ boundaries, intact marks and lam-alif ligatures) and exposes an `ahkam={false}` toggle; `wordAhkamColor` remains exported for whole-word hosts.
- **Highlight, Ornament and Header Layers** - Word and verse highlight layers, printed-mushaf SVG ornaments (`ornamentStyle`), locale-aware ayah digits (`numberingSystem`), per-edition text faces (`fontVariant`) and three surah-name faces (`surahNameFont`).

---

## Sources and pins

Every text pack and face is content-pinned: the build refuses a different byte.
Hashes below are the archives and font files as published, not the derived packs.
The full inventory, including licence links and the alternative faces, is
generated into [docs/data-sources.md](docs/data-sources.md); terms are in
[THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

**Text archives** — King Fahd Complex, <https://fonts.qurancomplex.gov.sa>

| Packs | Archive | SHA-256 |
| --- | --- | --- |
| `hafs-tanzil-604`, `hafs-madani-print-604` | `hafs-3.0.zip` | `db6329e457b912e012160ec1eaa5cf15bd2116f47ea0f466a6c8951ea5f95c29` |
| `warsh-v30-604`, `warsh-v30-print-604` | `warsh-3.0.zip` | `e5d46d18336b16eb8d8e3a2585ed5cb7fe9c91b9149a43d7b319069c43fb0777` |
| `qalun-v30-604` | `qalun-3.0.zip` | `db8b4aa65797431af98fed3cfb5ed9b402c2f6adef3dbf631dc277f9e7884bae` |
| `duri-v20-604` | `duri-2.0.zip` | `89fe6773ada1a8c153d24005453fa8c183bc33919887664c102e5a9c9c2c5e67` |
| `susi-v30-604` | `susi-3.0.zip` | `18adbe3965b2836b88802e50f385cad244e3327fbc860d2e3a2cb4b29126acfb` |
| `shubah-v30-604` | `shubah-3.0.zip` | `cc65fec3a9f5cd3f16d1369686183b19cfa7dd2d46f551e9933c5aa6d00f3e59` |
| `bazzi-v30-604` | `bazzi-3.0.zip` | `2fba9493fc4d199a6de44566a7e9cea009a421df48d48499daefa10596be5340` |

**King Fahd faces** — committed unmodified under the King Fahd EULA

| Face | File | SHA-256 |
| --- | --- | --- |
| Hafs V3.0 | `KFGQPC-Hafs-V30.ttf` | `c9dd7e71a454565b13d89e5e6f2663a918acb0a20a23eea31eccb32a3aeec47a` |
| Warsh V3.0 | `KFGQPC-Warsh-V30.ttf` | `3bbbc5322c3f6d7db55747500d81ee3717431c56f830cf141afde957c6410675` |
| Qalun V3.0 | `KFGQPC-Qalun-V30.ttf` | `8a9e3d5e098d861991022b80c4980f6ecacb540a7218aae0052ba82935238d36` |
| Douri V2.0 | `KFGQPC-Douri-V20.ttf` | `3a862f8e4ba9b7fd024e2b74981026eb5a901cb292e2b43766795112a35a6b45` |
| Susi V3.0 | `KFGQPC-Susi-V30.ttf` | `307d92fed0c658e4361a522e2907529463831cebfd6c26b805060ab6b28938d1` |
| Shubah V3.0 | `KFGQPC-Shubah-V30.ttf` | `33d18146ea1a7f6bb61acf580697bb10f816a1273acbd72f2b069ab76c9d7b9b` |
| Bazzi V3.0 | `KFGQPC-Bazzi-V30.ttf` | `af5c64eb81cef698f308312ade9a4d3de98a6e3d810aab33b54c7ac51289edf1` |

Alternative faces (Amiri, Scheherazade New, Noto Naskh Arabic) are SIL OFL 1.1;
their pins are in [docs/data-sources.md](docs/data-sources.md#font-packs).

---

## Project Structure

```
open-quran-view/
├── src/
│   ├── core/               # Platform-agnostic core logic
│   │   ├── static/         # Generated static asset URLs
│   │   ├── data-loader.ts  # Data loading with caching
│   │   ├── font-loader.ts  # Font loading
│   │   ├── lookup.ts       # Navigation & verse lookup
│   │   └── word-tajweed.ts # Ahkam segments (wordSegments, rnWordSegments, wordAhkamColor)
│   ├── view/
│   │   ├── react/          # React component
│   │   ├── web/            # Web Component
│   │   └── rn/             # React Native reader
│   ├── registry/           # Layout descriptors and font faces (single source of truth)
│   ├── data/               # Text packs, font packs, metadata and ornaments (generated)
├── docs/                   # Documentation
├── scripts/                # Data generation scripts
├── playground/             # React & Web Component development playgrounds
└── dist/                   # Build output
```

---

## Getting Started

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
      mushafLayout="hafs-tanzil-unicode"
      width={600}
      height={850}
      onWordClick={(word) => console.log(word)}
    />
  );
}
```

Explicit imports:

```tsx
import { OpenQuranView } from 'open-quran-view/view/react';
```

### Web Component

```html
<script type="module">
  import { registerOpenQuranView } from 'open-quran-view/view/web';
  registerOpenQuranView();
</script>

<open-quran-view page="1" mushaf-layout="hafs-tanzil-unicode" width="600" height="850"></open-quran-view>
```

TypeScript:

```tsx
import { registerOpenQuranView, type OpenQuranViewElement } from 'open-quran-view/view/web';
registerOpenQuranView();

const viewer = document.querySelector('open-quran-view') as OpenQuranViewElement;
viewer.page = 1;
viewer.setAttribute('mushaf-layout', 'hafs-tanzil-unicode');
```

### React Native

```tsx
import { OpenQuranViewRN } from 'open-quran-view/view/rn';

export default function App() {
  return (
    <OpenQuranViewRN
      page={1}
      mushafLayout="hafs-tanzil-unicode"
      ahkam
      onWordPress={(word) => console.log(word)}
      onWordLongPress={(word) => console.log(word)}
    />
  );
}
```

React Native reads the four bundled editions from lazy `require` thunks; the
five opt-in editions are web-only. The page fills the host box with
`ratio={false}`, or derives the printed 0.7 ratio by default.

---

## API Reference

### React Component (`@open-quran-view/view`)

```tsx
import { OpenQuranView, type OpenQuranViewProps } from 'open-quran-view/view';

<OpenQuranView
  page={1}
  width={600}
  height={850}
  theme="light"
  mushafLayout="hafs-tanzil-unicode"
  ornamentStyle="auto"
  numberingSystem="auto"
  fontVariant="scheherazade-new"
  surahNameFont="v4"
  onPageChange={(page) => console.log(page)}
  onLoad={(layout) => console.log(layout)}
  onWordClick={(word) => console.log(word)}
/>
```

**Props:**

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `page` | number | `1` | Page number (1-604) |
| `width` | number | derived | Component width in pixels |
| `height` | number | derived | Component height in pixels |
| `ratio` | `boolean \| number` | `true` | `true` uses the 0.7 mushaf ratio; a number overrides it; `false` fills container dimensions |
| `fit` | `"width" \| "height"` | `"width"` | Axis to fill when neither `width` nor `height` is passed |
| `theme` | `"light" \| "dark"` | `"light"` | Color theme |
| `mushafLayout` | `MushafLayout` (nine ids) | `"hafs-tanzil-unicode"` | Mushaf layout |
| `onPageChange` | `(page: number) => void` | - | Called when page changes |
| `onLoad` | `(layout: PageLayout) => void` | - | Called when page loads |
| `onWordClick` | `(word: WordClickedData) => void` | - | Called when word is clicked |
| `highlightedWords` | `WordLocation[]` | `[]` | List of words to highlight |
| `highlightedVerse` | `{ surah: number, verse: number } \| null` | `null` | Verse to highlight (line background) |
| `wordHighlightColor` | `string` | `"rgba(255, 215, 0, 0.5)"` | Word highlight color |
| `verseHighlightColor` | `string` | `"rgba(135, 206, 250, 0.25)"` | Verse highlight color |
| `ornamentStyle` | `"auto" \| OrnamentStyle \| "none"` | `"auto"` | Decoration set for ayah markers and surah headers |
| `numberingSystem` | `"auto" \| "arab" \| "arabext" \| "latn"` | `"auto"` | Digits for ayah numbers |
| `fontVariant` | string | layout's face | Text face id from `listFontVariants(layout)` |
| `surahNameFont` | `"v4" \| "v2" \| "qul"` | `"v4"` | Surah-header face |
| `fullscreen` | boolean | `false` | Enter fullscreen mode |
| `onFullscreenToggle` | `(isFullscreen: boolean) => void` | - | Called when fullscreen changes |
| `navigationControls` | boolean | `false` | Show built-in page navigation |
| `className` | string | - | CSS class for container |

```ts
type WordClickedData = {
  id: number;
  surahNumber: number;
  ayahNumber: number;
  position: number;
  text: string;
  charType: "word" | "end" | "pause" | "rub" | "sajdah";
};

type WordLocation = {
  surah: number;
  verse: number;
  position: number;
  /** Optional pack-unique word id; used by React Native for exact matching. */
  id?: number;
};
```

### Web Component (`@open-quran-view/view/web`)

```typescript
import { registerOpenQuranView, type OpenQuranViewProps } from 'open-quran-view/view/web';
registerOpenQuranView();
```

**Attributes:**

| Attribute | Type | Default | Description |
|-----------|------|---------|-------------|
| `page` | string | `"1"` | Page number (1-604) |
| `mushaf-layout` | string | `"hafs-tanzil-unicode"` | Mushaf layout |
| `width` | string | derived | Component width in pixels |
| `height` | string | derived | Component height in pixels |
| `fit` | string | `"height"` | `height`/`width` keep the 0.7 ratio and centre the page; `fill` uses the whole element box |
| `theme` | string | `"light"` | Color theme (`light` or `dark`) |
| `highlighted-words` | string | `undefined` | JSON string of `WordLocation[]` |
| `highlighted-verse` | string | `undefined` | JSON string of `{ surah: number, verse: number }` |
| `word-highlight-color` | string | `"rgba(255, 215, 0, 0.5)"` | Word highlight color |
| `verse-highlight-color` | string | `"rgba(135, 206, 250, 0.25)"` | Verse highlight color |
| `navigation-controls` | string | `"false"` | Show built-in page navigation |
| `ornament-style` | string | `"auto"` | Decoration set (`auto`, a style id, or `none`) |
| `numbering-system` | string | `"auto"` | Ayah digits (`auto`, `arab`, `arabext`, `latn`) |
| `font-variant` | string | layout's face | Text face id from `listFontVariants(layout)` |

**Events:**

| Event | Detail | Description |
|-------|--------|-------------|
| `load` | `PageLayout` | Fired when page loads |
| `pageChange` | `number` | Fired when page changes |
| `wordClick` | `WordClickedData` | Fired when a word is clicked |

**JavaScript API:**

```typescript
const viewer = document.querySelector('open-quran-view') as OpenQuranView;

viewer.page = 10;
viewer.goToPage(10);
console.log(viewer.page);
viewer.setAttribute('mushaf-layout', 'warsh-azraq-qud-unicode');
viewer.setAttribute('theme', 'dark');
viewer.setAttribute('font-variant', 'scheherazade-new');
viewer.setAttribute('ornament-style', 'auto');
viewer.setAttribute('numbering-system', 'auto');

// Highlighting API
viewer.wordsHighlight = [{ surah: 1, verse: 1, position: 1 }];
viewer.verseHighlight = { surah: 1, verse: 1 };
viewer.wordHighlightColorOverride = 'rgba(255, 0, 0, 0.3)';
viewer.verseHighlightColorOverride = 'rgba(135, 206, 250, 0.25)';
```

### React Native (`@open-quran-view/view/rn`)

```tsx
import { OpenQuranViewRN } from 'open-quran-view/view/rn';

<OpenQuranViewRN
  page={1}
  mushafLayout="hafs-tanzil-unicode"
  width={400}
  height={600}
  theme="light"
  ahkam
  highlightedWords={[{ surah: 1, verse: 1, position: 1, id: 1 }]}
  highlightedVerse={{ surah: 1, verse: 1 }}
  onWordPress={(word) => console.log(word)}
  onWordLongPress={(word) => console.log(word)}
  onLoad={(page) => console.log(page)}
/>
```

**Props:**

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `page` | number | `1` | Page number (1-604) |
| `mushafLayout` | `MushafLayout` (four bundled ids) | `"hafs-tanzil-unicode"` | Mushaf layout |
| `width` | number | derived | Component width in pixels |
| `height` | number | derived | Component height in pixels |
| `ratio` | `boolean \| number` | `true` | `false` makes the page fill the host box on both axes |
| `fit` | `"width" \| "height"` | `"width"` | Axis to fit when no explicit dimension is passed |
| `theme` | `"light" \| "dark"` | `"light"` | Color theme |
| `ornamentStyle` | `"auto" \| OrnamentStyle \| "none"` | `"auto"` | Decoration set for ayah markers and surah headers |
| `numberingSystem` | `"auto" \| "arab" \| "arabext" \| "latn"` | `"auto"` | Digits for ayah numbers |
| `verticalPadding` | number | printed 5% | Fraction of page height left blank above/below the text |
| `backgroundColor` | string | theme colour | Container background |
| `fontVariant` | string | layout's face | Text face id from `listFontVariants(layout)` |
| `surahNameFont` | `"v4" \| "v2" \| "qul"` | `"v4"` | Surah-header face |
| `ahkam` | boolean | `true` | Colour letters per ahkam rule when the pack ships ranges |
| `highlightedWords` | `WordLocation[]` | `[]` | Words to highlight; matched by `id` when set |
| `highlightedVerse` | `{ surah: number, verse: number } \| null` | `null` | Verse to highlight |
| `wordHighlightColor` | `string` | `"rgba(255, 215, 0, 0.5)"` | Word highlight color |
| `verseHighlightColor` | `string` | `"rgba(135, 206, 250, 0.25)"` | Verse highlight color |
| `onWordPress` | `(word: WordClickedData) => void` | - | Called when a word is pressed |
| `onWordLongPress` | `(word: WordClickedData) => void` | - | Called when a word is long-pressed |
| `onLoad` | `(pageNumber: number) => void` | - | Called when the page layout is ready |
| `onPageChange` | `(page: number) => void` | - | Declared for parity; the RN view does not emit page changes itself |
| `fitScaleOverride` | number | measured scale | Shared fit scale so spread pages keep the same text height |
| `onFitScale` | `(scale: number) => void` | - | Reports the page's measured fit scale before any override |

Per-letter ahkam uses shape-safe runs: colour boundaries keep combining marks
and lam-alif ligatures intact and insert U+200D at joining boundaries, so
Arabic joins survive React Native's per-run shaping. Set `ahkam={false}` to
draw the text in ink only. `wordAhkamColor` remains exported from
`open-quran-view/core` for whole-word hosts.

The RN entry also exports `listFontVariants`, `defaultFontVariant`,
`listSurahNameFonts`, `resolveSurahName`, `surahNameCode`,
`getLayoutPageCount`, `getTextFontFamily`, `listSurahs`,
`getPageRangeForSurah`, `getAyahWordPosition`, `getWordIdForAyahPosition`,
`getFirstVerseOfPage`, `loadSurahNameFont`, `surahNumberToFontCode` and
`formatVerseNumber`. See [Ahkam and rendering layers](docs/guides/ahkam-and-layers.md)
and [Views API](docs/api/views.md).

---

## Ahkam and layers

Every layout is made of independent data layers — layout descriptor, text pack,
ahkam ranges, font pack, metadata and ornaments — and each view composes them
into visual layers:

- **Ahkam layer** — React and Web paint each rule with `wordSegments`; React
  Native paints per-letter runs with `rnWordSegments` (ZWJ-joined, shape-safe)
  and can switch the layer off with `ahkam={false}`.
- **Highlight layer** — word highlights sit above verse highlights on all views.
  React Native can match a word by its pack-unique `id` to cover multi-line
  ayat; `getWordIdForAyahPosition` resolves it from an ayah word position.
- **Ornament and header layer** — `ornamentStyle` picks a printed-mushaf
  decoration set (or `none`), `numberingSystem` formats the ayah digits and
  `surahNameFont` picks `v4`, `v2` or `qul`.

See the full [Ahkam and rendering layers guide](docs/guides/ahkam-and-layers.md).

---

## Mushaf Layouts

| Layout | Description |
|--------|-------------|
| `hafs-tanzil-unicode` | Hafs text from Tanzil Uthmani 1.0.2, cpfair ahkam, on the King Fahd grid |
| `hafs-madani-unicode` | The printed King Fahd Hafs page, characters and all, no ahkam |
| `warsh-azraq-qud-unicode` | Warsh 'an Nafi' al-Azraq from the QUD corpus, QUD ahkam |
| `warsh-azraq-madani-unicode` | The printed King Fahd Warsh page, no ahkam |
| `qalun-madani-unicode` | The printed King Fahd Qalun 3.0 page, no ahkam |
| `duri-madani-unicode` | The printed King Fahd Duri 2.0 page, no ahkam |
| `susi-madani-unicode` | The printed King Fahd Susi 3.0 page, no ahkam |
| `shubah-madani-unicode` | The printed King Fahd Shubah 3.0 page, no ahkam |
| `bazzi-madani-unicode` | The printed King Fahd Bazzi 3.0 page, no ahkam |

The last five layouts are opt-in. Their packs live in the repository but not in
the npm tarball, so point the loader at them before rendering:

```ts
import { setDataBaseUrl } from "open-quran-view/core";

setDataBaseUrl("https://your-cdn.example/quran-packs/");
// <open-quran-view mushaf-layout="qalun-madani-unicode" ...>
```

Each edition keeps its own ayah space (Qalun and Warsh 6,214; Duri 6,217; Susi
6,218; Shubah 6,236; Bazzi 6,220), so verse keys only resolve inside their
riwaya. None of the five carries an ahkam layer: `quranic-phonemizer` supports
Hafs and Warsh only. React Native reads bundled thunks only, so these five
layouts are web-only.

### Fonts per edition

Each layout draws from its own pack; a pack ships one to four faces. The build
refuses to ship a face that misses any printed codepoint.

| Layout group | Font pack | Faces |
| --- | --- | --- |
| Hafs | `hafs-text` | KFGQPC Hafs V3.0, Amiri, Scheherazade New, Noto Naskh Arabic (the ahkam layout excludes KFGQPC because it cannot draw U+06DF) |
| Warsh | `warsh-text` | KFGQPC Warsh V30, Scheherazade New, Noto Naskh Arabic |
| Qalun | `qalun-text` | KFGQPC Qalun V3.0, Scheherazade New, Noto Naskh Arabic |
| Duri | `duri-text` | KFGQPC Douri V2.0, Amiri, Scheherazade New, Noto Naskh Arabic |
| Susi | `susi-text` | KFGQPC Susi V3.0, Scheherazade New, Noto Naskh Arabic |
| Shubah | `shubah-text` | KFGQPC Shubah V3.0, Amiri, Scheherazade New, Noto Naskh Arabic |
| Bazzi | `bazzi-text` | KFGQPC Bazzi V3.0, Scheherazade New, Noto Naskh Arabic |

Amiri is present only for Duri and Shubah: it covers 100% of those two editions
but misses 9/81 Qalun, 7/91 Susi and 3/86 Bazzi codepoints.

The ids `hafs-v2`, `hafs-v4`, `hafs-unicode`, `hafs-uthmani` and
`warsh-azraq-unicode` were removed in 0.8.0; see
[docs/index.md](docs/index.md#breaking-change-in-080) for the replacements.

---

### Bismillah Rendering

Bismillah is rendered correctly across all layouts following Quranic rules:

| Surah | Behavior |
|-------|----------|
| Surah 1 (Al-Fatiha) | Bismillah shown as Ayah 1 | ✅ |
| Surah 9 (At-Tawbah) | No Bismillah shown | ✅ |
| All other Surahs | Decorative centered Bismillah line after Surah header | ✅ |

Every layout draws the bismillah with its own text pack's face (`hafs-text`,
`warsh-text`, `qalun-text`, `duri-text`, `susi-text`, `shubah-text` or
`bazzi-text`). The ayah-end marker is a separate `ayah-quran-2` face, loaded
once per layout.

---

## Documentation

See [`docs/`](docs/) directory for:

- [API Reference](docs/api/views.md) - React, Web Component and React Native views
- [Ahkam and Layers](docs/guides/ahkam-and-layers.md) - Data and view layers, per-letter ahkam, highlights, ornaments
- [Mushaf Comparison](docs/guides/mushaf-comparison.md) - Choosing between the nine layouts
- [Architecture](docs/architecture/data-structure.md) - Data structures and file formats
- [Package Layout](docs/architecture/package-layout.md) - Layout registry, packs and delivery
- [Architecture](docs/architecture/static-assets.md) - Static assets system
- [Guides](docs/guides/font-loading.md) - Font loading strategy
- [Font Compatibility](docs/guides/font-compatibility.md) - Coverage measurements and dropped faces

---

## Scripts

| Script | Description |
|--------|-------------|
| `yarn generate:packs` | Rebuild page chunks from a pack's `pages.json` |
| `yarn generate:font-packs` | Rebuild font manifests and coverage |
| `yarn generate:metadata` | Write `surahs.json` from the printed headers and pack index |
| `yarn generate:static` | Regenerate the static fonts and data URL modules |
| `yarn build` | Build the package |
| `yarn prepare` | Auto-generate + build on install |
| `yarn test` | Run tests |
| `yarn lint` | Lint code |

---

## Development

```bash
# Install dependencies
yarn install

# Generate static assets
yarn generate:all

# Build package
yarn build

# Run development playground
yarn playground:setup
yarn playground:react
yarn playground:web
```

---

## 🚀 Porting to Other Frameworks (Flutter, Swift, Kotlin, Vue...)

`open-quran-view` is built on a **data-first and specification-first architecture**. 

While this repository maintains official rendering views for **React** and **Vanilla Web Components**, the underlying Quranic page layouts, metadata, and font glyph structures are completely framework-agnostic. 

If you are a mobile developer (Flutter, Swift, Kotlin) or a frontend developer using other frameworks (Vue, Svelte, Angular, SolidJS), we highly encourage you to build your own native views using our pre-generated specifications:

### How to Port:
1.  **Consume the Specification**: Read the [Data Structure Reference](docs/architecture/data-structure.md) to understand the coordinate mapping, word elements, line structure, and metadata arrays.
2.  **Retrieve the Font Assets**: Each edition uses one face for the whole mushaf from its own pack (`hafs-text`, `warsh-text`, `qalun-text`, `duri-text`, `susi-text`, `shubah-text` or `bazzi-text`) plus the shared ayah-marker face and a surah-name face; no per-page fonts.
3.  **Map Coordinates & Tap Handlers**:
    *   In **Flutter**, draw the page structure inside a `CustomPainter` and use a `GestureDetector` to map coordinates to word boundaries.
    *   In **Vue/Svelte**, wrap the Vanilla Web Component (`open-quran-view/view/web`) or build native canvas/SVG-based components.
    *   In **native iOS (Swift) / Android (Kotlin)**, draw the text layouts using native Canvas text rendering.

If you build an adapter, wrapper, or port for another framework, submit a PR! We would love to link your repository as an official community-supported view in this section.

---

Jazakum Allahu Khairan
