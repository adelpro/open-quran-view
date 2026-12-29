# Views Module API

> Reference for the `open-quran-view/view` React, Web Component and React Native views.

## Table of Contents

1. [Export Paths](#export-paths)
2. [React View](#react-view)
3. [Web Component](#web-component)
4. [React Native View](#react-native-view)
5. [Comparison](#comparison)
6. [Type Definitions](#type-definitions)

---

## Export Paths

| Import | Target | Description |
|--------|--------|-------------|
| `open-quran-view/view` | React component (default) | `import { OpenQuranView, prefetchPage }` |
| `open-quran-view/view/react` | React component (explicit) | Same as default |
| `open-quran-view/view/web` | Web Component | `import { OpenQuranView, registerOpenQuranView, prefetchPage, type OpenQuranViewElement }` |
| `open-quran-view/view/rn` | React Native view | `import { OpenQuranViewRN, prefetchPage }` |
| `open-quran-view/core` | Shared helpers | Layout registry, loaders, word matching, verse runs, sizing, page cache, ahkam segments and metadata, formatting — every export is listed in the [Core Module API](core.md) |
| `open-quran-view/ahkam.json` | Static JSON | Per-riwaya ahkam colour-class dataset matching `AHKAM_COLOR_CLASSES` |

These are the only package export subpaths. Import shared helpers from `open-quran-view/core`, not internal `core/...` paths. The full list of core exports is in the [Core Module API](core.md).

### View entry exports

**`open-quran-view/view` and `open-quran-view/view/react`**

```ts
import {
  OpenQuranView, // also the default export
  prefetchPage,
  CENTERED_PAGES_HORIZONTAL,
  CENTERED_PAGES_VERTICAL,
} from "open-quran-view/view/react";
import type {
  OpenQuranViewProps,
  MushafLayout,
  NumberingSystem,
  OrnamentChoice,
  OrnamentStyle,
  PageLayout,
  SurahNameFontId,
  WordClickedData,
  WordLocation,
} from "open-quran-view/view/react";
```

**`open-quran-view/view/web`**

```ts
import {
  OpenQuranView, // custom element class; also the default export
  registerOpenQuranView,
  prefetchPage,
} from "open-quran-view/view/web";
import type {
  OpenQuranViewElement, // alias of OpenQuranView
  OpenQuranViewProps,
} from "open-quran-view/view/web";
```

Importing the module defines `open-quran-view`; `registerOpenQuranView()` is an
idempotent convenience that defines it only if no element is registered yet.

**`open-quran-view/view/rn`**

`OpenQuranViewRN` (named and default export), `OpenQuranViewRNProps`,
`prefetchPage(layout, page)`, `clearFitScaleCache()` and the helper exports
listed under [RN exports](#rn-exports).

React and RN require peer dependencies `react >= 18`, `react-native >= 0.74` and `expo-font >= 12`.

---

## React View

### Basic Usage

```tsx
import { OpenQuranView } from 'open-quran-view/view';

function App() {
  return (
    <OpenQuranView
      page={1}
      mushafLayout="hafs-tanzil-unicode"
      width={600}
      height={850}
      theme="light"
      onPageChange={(page) => console.log('Page:', page)}
      onLoad={(layout) => console.log('Loaded:', layout)}
      onWordClick={(word) => console.log('Word:', word)}
    />
  );
}
```

### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `page` | number | `1` | Page number (1-604) |
| `width` | number | _(optional)_ | Component width in pixels. If provided alone, height is derived from the mushaf ratio (unless `ratio={false}`) |
| `height` | number | _(optional)_ | Component height in pixels. If provided alone, width is derived from the mushaf ratio (unless `ratio={false}`) |
| `ratio` | `boolean \| number` | `true` | Aspect ratio behavior. `true` (default) uses mushaf ratio (0.7) to derive missing dimension. `false` fills container dimensions without ratio derivation. A number overrides the ratio value (e.g., `0.8`) |
| `fit` | `"width" \| "height"` | `"width"` | Which dimension to fill when neither `width` nor `height` is provided. `"width"` (default) fills container width and derives height. `"height"` fills container height and derives width. |
| `theme` | `"light" \| "dark"` | `"light"` | Color theme |
| `mushafLayout` | `MushafLayout` (nine ids) | `"hafs-tanzil-unicode"` | Mushaf layout |
| `onPageChange` | `(page: number) => void` | - | Called when page changes |
| `onLoad` | `(layout: PageLayout) => void` | - | Called when page loads |
| `onWordClick` | `(word: WordClickedData) => void` | - | Called when a word is clicked with the full `WordClickedData` payload |
| `onWordLongPress` | `(word: WordClickedData) => void` | - | Called on a DOM long press (500 ms hold; moving 8 px or more cancels) |
| `selectedWordId` | `number \| null` | - | Controlled highlighted word id. Omit to select pressed words internally; `null` clears |
| `ahkam` | boolean | `true` | Colour letters by ahkam rule when the pack ships ranges; `false` draws ink only |
| `highlightedWords` | `WordLocation[]` | `[]` | Words to highlight; each entry matches by `id` when set, otherwise by `{ surah, verse, position }` |
| `highlightedVerse` | `{ surah: number, verse: number } \| null` | `null` | Verse to highlight (line background) |
| `highlightedVerseRange` | `VerseRangeHighlight \| null` | `null` | Optional contiguous ayah-range backdrop (`{ from, to }` or `"page"`), painted underneath `highlightedVerse` |
| `wordHighlightColor` | `string` | `"rgba(255, 215, 0, 0.5)"` | Word highlight color |
| `verseHighlightColor` | `string` | `"rgba(135, 206, 250, 0.25)"` | Verse highlight color |
| `rangeHighlightColor` | `string` | `verseHighlightColor` | Optional backdrop color for `highlightedVerseRange` |
| `hidden` | `HiddenInput` | `undefined` | Memorisation mask target (`true` / `"page"`, `VerseRange`, `{ lines: [start, end] }`, `VerseRef[]`, or an array of targets) |
| `revealedWords` | `WordLocation[]` | `[]` | Words that punch through `hidden` (for tap-to-peek or progressive reveal) |
| `revealedVerses` | `VerseRef[]` | `[]` | Verses that punch through `hidden` |
| `maskStyle` | `"blank" \| "underline" \| "blur"` | `"blank"` | Layout-preserving mask appearance for hidden words |
| `hideAyahMarkers` | `boolean` | `false` | Also mask ayah end markers when `hidden` matches them |
| `hideHeaders` | `boolean` | `false` | Also mask surah headers and basmala lines when `hidden` covers the page or their line number |
| `ornamentStyle` | `"auto" \| OrnamentStyle \| "none"` | `"auto"` | Decoration set for ayah markers and surah headers. `auto` uses the layout's printed mushaf; `none` draws plain text |
| `numberingSystem` | `"auto" \| "arab" \| "arabext" \| "latn"` | `"auto"` | Digits for ayah numbers. `auto` follows the host locale through `Intl.NumberFormat` |
| `fontVariant` | string | layout's choice | Text face id from `listFontVariants(layout)`. Omit to use the layout's own face |
| `surahNameFont` | `"v4" \| "v2" \| "qul"` | `"v4"` | Fallback surah-header face (used when `ornamentStyle="none"` or the style has no header asset) |
| `verticalPadding` | number | printed 5% | Fraction of page height left blank above and below the text; passed to `createLayoutCalculator` |
| `backgroundColor` | string | theme colour | Container background override |
| `fitScaleOverride` | number | measured scale | Paint scale override; `0` is valid |
| `onFitScale` | `(scale: number) => void` | - | Reports the measured page scale before any override |
| `fullscreen` | boolean | `false` | Enter fullscreen mode |
| `onFullscreenToggle` | `(isFullscreen: boolean) => void` | - | Called when fullscreen changes |
| `navigationControls` | boolean | `false` | Show built-in page navigation |
| `className` | string | - | CSS class for container |

`open-quran-view/view/react` re-exports the shared types `MushafLayout`,
`NumberingSystem`, `OrnamentChoice`, `OrnamentStyle`, `PageLayout`,
`SurahNameFontId`, `WordClickedData` and `WordLocation`, plus
`prefetchPage`.

### Decorations

Ayah markers and surah headers are SVGs traced from printed mushafs and
vendored from [quran-ws/quran-assets](https://github.com/quran-ws/quran-assets).
`ornamentStyle="auto"` picks the set of the layout's own mushaf; a consumer can
pin another set to theme the page, or `"none"` to fall back to plain text.
`listOrnamentStyles()` from `open-quran-view/core` returns the eight styles
(`mushaf-hafs-madinah-mumtaza`, `mushaf-warsh`, `mushaf-qalon`, …) for a picker.

On React and Web, `surahNameFont` selects the face for the fallback
header drawn when `ornamentStyle="none"` (or a style with no header asset).
The ornament header keeps drawing the Arabic surah name in the layout text
face. On RN, `surahNameFont` selects the face drawn inside the header
ornament slot.

Ayah numbers are drawn into the marker's transparent slot with
`formatVerseNumber`, so `numberingSystem="auto"` shows `٢٤` for a reader whose
system locale is Arabic and `24` for an English one.

### Choosing the text face

Each layout draws from its `<riwaya>-text` pack: the King Fahd face plus
Scheherazade New and Noto Naskh Arabic; Hafs, Duri and Shubah also ship Amiri.
Omit `fontVariant` to draw with the layout's own choice; pass an id to override it:

```tsx
<OpenQuranView
  page={2}
  mushafLayout="hafs-tanzil-unicode"
  fontVariant="noto-naskh-arabic"
/>
```

`listFontVariants(mushafLayout)` from `open-quran-view/core` returns the
options for a picker without fetching anything:

```ts
import { listFontVariants, defaultFontVariant } from "open-quran-view/core";

for (const face of listFontVariants("hafs-tanzil-unicode")) {
  console.log(face.id, face.label, face.family); // "amiri", "Amiri", "Amiri"
}
console.log(defaultFontVariant("hafs-tanzil-unicode")); // "scheherazade-new"
```

| Id | Face | Notes |
|---|---|---|
| `kfgqpc-hafs-v30` | KFGQPC Hafs V3 | The printed Madinah face. Its `U+06DF` is a placeholder, so the Tanzil edition does not default to it |
| `amiri` | Amiri | OFL |
| `scheherazade-new` | Scheherazade New | OFL; the Tanzil edition's default |
| `noto-naskh-arabic` | Noto Naskh Arabic | OFL |

An unknown id falls back to the layout's face (not the pack default). The
selected face is loaded before the page is drawn, so a switch does not flash a
fallback typeface.

### Colouring and layers

Colour is a property of the data, not a prop. Packs that carry ahkam store
`word.tajweed` ranges into the exact text, and the renderer paints them with
`wordSegments`. There is no `tajweed` prop and no run-time alignment; the
React and Web views paint the pack's ahkam by default and accept `ahkam` (or
`ahkam="false"` on Web) to draw ink only. RN uses `rnWordSegments` and its
own `ahkam` prop.

The React view composes independent layers: ornaments (ayah markers and surah
headers via `ornamentStyle`), live ayah digits (`numberingSystem`), the
surah-header face (`surahNameFont`), word and verse highlight layers, and
inline ahkam runs. Word highlights paint above verse highlights. See
[Ahkam and rendering layers](../guides/ahkam-and-layers.md) and
[Mushaf Comparison](../guides/mushaf-comparison.md#ahkam-and-precedence).

### Ratio Prop Behavior

| `ratio` value | Width provided | Height provided | `fit` | Result |
|--------------|----------------|----------------|-------|--------|
| `true` (default) | no | no | `"width"` (default) | Fills container width, derives height (`width / 0.7`) |
| `true` (default) | no | no | `"height"` | Fills container height, derives width (`height * 0.7`) |
| `true` (default) | yes | no | any | Uses width, derives height (`width / 0.7`) |
| `true` (default) | no | yes | any | Uses height, derives width (`height * 0.7`) |
| `true` (default) | yes | yes | any | Uses both explicitly |
| `false` | any | any | any | No ratio derivation; uses explicit dims or container dims |
| `0.8` (number) | yes | no | any | Uses width, derives height (`width / 0.8`) |
| `0.8` (number) | no | yes | any | Uses height, derives width (`height * 0.8`) |

### Prop Validation Warnings

The component warns in development mode when props conflict:

| Conflicting Props | Warning Message |
|-------------------|-----------------|
| Both `width` & `height` with `fit` | `"fit" prop will be ignored` |
| `fit="height"` with `width` (no `height`) | `"fit="height"" is ignored, using width` |
| `fit="width"` with `height` (no `width`) | `"fit="width"" is ignored, using height` |
| `ratio={false}` with `fit` | `"fit" prop is ignored when ratio={false}` |
| `fullscreen` with `width` or `height` | Explicit dims are ignored in fullscreen |

### Font Size Calculation

All three views derive the base word size from the line height with the shared
`baseFontSizeForLineHeight` helper (`BASE_FONT_SIZE_DIVISOR = 1.42`):

```text
fontSizeBase = (firstTextLineHeight ?? metrics.lineHeight ?? 24) / 1.42
fontSize = fontSizeBase * fitScale
```

React and Web measure the rendered page with the DOM/canvas fit scale
(`pageFitScale`); RN measures each line at the base size and uses
`scaleFromLineWidths` (same 1.42 divisor, 0.96 safety factor, 0.2 floor).
`fitScaleOverride` wins for painting on every view; `onFitScale` / the Web
`fitScale` event still report the measured scale before the override.

```typescript
type WordClickedData = {
  id: number;
  surahNumber: number;
  ayahNumber: number;
  position: number;
  text: string;
  charType: "word" | "end" | "pause" | "rub" | "sajdah";
};
```

### Navigation Controls

With `navigationControls` set, the React view shows built-in navigation
controls:
- Previous/Next page buttons
- Page number input
- Total pages indicator
- Fullscreen toggle

---

## Web Component

### Registration

```typescript
import { registerOpenQuranView } from 'open-quran-view/view/web';

registerOpenQuranView();
```

### HTML Usage

```html
<open-quran-view
  page="1"
  mushaf-layout="hafs-tanzil-unicode"
  width="600"
  height="850"
  theme="light"
  fit="height"
></open-quran-view>
```

### Attributes

| Attribute | Type | Default | Description |
|-----------|------|---------|-------------|
| `page` | string | `"1"` | Page number (1-604) |
| `mushaf-layout` | string | `"hafs-tanzil-unicode"` | Mushaf layout |
| `width` | string | _(optional)_ | Component width in pixels. If provided alone, height is derived from the mushaf ratio |
| `height` | string | _(optional)_ | Component height in pixels. If provided alone, width is derived from the mushaf ratio |
| `fit` | string | `"height"` | How the page fills the element when neither `width` nor `height` is set. `"height"` derives the width from the box height and `"width"` derives the height from the box width, both keeping the mushaf ratio and centring the page. `"fill"` uses the whole box, edge to edge on a phone |
| `theme` | string | `"light"` | Color theme (`light` or `dark`) |
| `highlighted-words` | string | `undefined` | JSON string of `WordLocation[]` |
| `highlighted-verse` | string | `undefined` | JSON string of `{ surah: number, verse: number }` |
| `highlighted-verse-range` | string | `undefined` | `"page"` or JSON string of `VerseRange` (`{ from, to }`) |
| `word-highlight-color` | string | `"rgba(255, 215, 0, 0.5)"` | Word highlight color |
| `verse-highlight-color` | string | `"rgba(135, 206, 250, 0.25)"` | Verse highlight color |
| `range-highlight-color` | string | `verse-highlight-color` | Optional backdrop color for `highlighted-verse-range` |
| `hidden-range` | string | `undefined` | Memorisation mask target (`"true"`, `"page"`, or JSON for `HiddenInput`). Named `hidden-range` to avoid colliding with the native HTML `hidden` attribute |
| `revealed-words` | string | `undefined` | JSON string of `WordLocation[]` that override `hidden-range` |
| `revealed-verses` | string | `undefined` | JSON string of `VerseRef[]` that override `hidden-range` |
| `mask-style` | string | `"blank"` | `"blank"`, `"underline"`, or `"blur"` |
| `hide-ayah-markers` | string | `"false"` | Set to `"true"` to also mask ayah end markers |
| `hide-headers` | string | `"false"` | Set to `"true"` to also mask surah headers and basmala lines |
| `navigation-controls` | string | `"false"` | Show built-in page navigation |
| `ornament-style` | string | `"auto"` | Decoration set (`auto`, a style id, or `none`) |
| `numbering-system` | string | `"auto"` | Ayah digits (`auto`, `arab`, `arabext`, `latn`) |
| `font-variant` | string | _(layout's choice)_ | Text face id from `listFontVariants(layout)` |
| `ahkam` | string | `"true"` | Colour letters by ahkam rule; `"false"` draws ink only |
| `selected-word-id` | string | `undefined` | Controlled highlighted word id. Present with `""` or `"null"` clears; remove the attribute for internal press selection |
| `surah-name-font` | string | `"v4"` | Fallback surah-header face: `"v4"`, `"v2"` or `"qul"` |
| `vertical-padding` | string | printed 5% | Non-negative fraction passed to the layout calculator |
| `background-color` | string | theme colour | Container background override |
| `fit-scale-override` | string | measured scale | Non-negative paint scale override; `"0"` is valid |

### Events

| Event | Detail | Description |
|-------|--------|-------------|
| `load` | `PageLayout` | Fired when page loads |
| `pageChange` | `number` | Fired when page changes |
| `wordClick` | `WordClickedData` | Fired when a word is clicked or activated by keyboard; full payload including bismillah words |
| `wordLongPress` | `WordClickedData` | Fired after a 500 ms hold (8 px movement cancels); suppresses the click that follows |
| `fitScale` | `number` | Measured page scale before `fit-scale-override` |

```typescript
const viewer = document.querySelector('open-quran-view');
viewer.addEventListener('wordClick', (e: CustomEvent) => {
  console.log('Word clicked:', e.detail);
});
```

### JavaScript API

```typescript
const viewer = document.querySelector('open-quran-view') as OpenQuranView;

// Navigate to page
viewer.page = 10;
viewer.goToPage(10);

// Get current page
console.log(viewer.page);

// Change layout
viewer.setAttribute('mushaf-layout', 'warsh-azraq-qud-unicode');

// Change theme
viewer.setAttribute('theme', 'dark');

// Change dimensions
viewer.setAttribute('width', '800');
viewer.setAttribute('height', '1000');

// Highlighting (v0.4.0+)
viewer.wordsHighlight = [{ surah: 1, verse: 1, position: 1 }];
viewer.verseHighlight = { surah: 1, verse: 1 };
viewer.wordHighlightColorOverride = 'rgba(255, 215, 0, 0.5)';
viewer.verseHighlightColorOverride = 'rgba(135, 206, 250, 0.25)';

// Controlled word selection (undefined returns to internal selection)
viewer.selectedWordId = 5;
viewer.selectedWordId = null;
viewer.selectedWordId = undefined;

// Verse range highlight and memorisation masking
viewer.verseRangeHighlight = { from: { surah: 2, verse: 1 }, to: { surah: 2, verse: 5 } };
viewer.rangeHighlightColorOverride = 'rgba(0, 200, 100, 0.2)';
viewer.hiddenRange = 'page';
viewer.revealedVerses = [{ surah: 2, verse: 1 }];
viewer.maskStyle = 'underline';
viewer.hideAyahMarkers = false;
viewer.hideHeaders = false;
```

Words are `role="button"` elements with `tabIndex=0`, `aria-pressed`, and
Enter/Space activation. ArrowLeft/ArrowRight navigate pages like React, ignoring
events from form controls. `prefetchPage(layout, page)` and the
`OpenQuranViewElement` type are exported from `open-quran-view/view/web`.

---

## React Native View

### Basic Usage

```tsx
import { OpenQuranViewRN } from 'open-quran-view/view/rn';

function App() {
  return (
    <OpenQuranViewRN
      page={1}
      mushafLayout="hafs-tanzil-unicode"
      width={400}
      height={600}
      theme="light"
      ahkam
      ornamentStyle="auto"
      numberingSystem="auto"
      fontVariant="scheherazade-new"
      surahNameFont="v4"
      onWordPress={(word) => console.log('Word:', word)}
      onWordLongPress={(word) => console.log('Long press:', word)}
      onLoad={(page) => console.log('Loaded page:', page)}
    />
  );
}
```

### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `page` | number | `1` | Page number (1-604) |
| `mushafLayout` | `MushafLayout` (all nine ids) | `"hafs-tanzil-unicode"` | Mushaf layout; all nine editions are bundled on every view |
| `width` | number | derived | Component width in pixels |
| `height` | number | derived | Component height in pixels |
| `ratio` | `boolean \| number` | `true` | `true` uses the 0.7 mushaf ratio; `false` fills the host box on both axes |
| `fit` | `"width" \| "height"` | `"width"` | Axis to fit when neither `width` nor `height` is set |
| `theme` | `"light" \| "dark"` | `"light"` | Color theme |
| `ornamentStyle` | `"auto" \| OrnamentStyle \| "none"` | `"auto"` | Decoration set for ayah markers and surah headers |
| `numberingSystem` | `"auto" \| "arab" \| "arabext" \| "latn"` | `"auto"` | Digits for ayah numbers |
| `verticalPadding` | number | printed 5% | Fraction of the page height left blank above and below the text; `0` is flush |
| `backgroundColor` | string | theme colour | Container background |
| `fontVariant` | string | layout's choice | Text face id from `listFontVariants(layout)` |
| `surahNameFont` | `"v4" \| "v2" \| "qul"` | `"v4"` | Surah-header face |
| `ahkam` | boolean | `true` | Colour letters per ahkam rule when the pack ships ranges |
| `highlightedWords` | `WordLocation[]` | `[]` | Words to highlight; matched by `id` when set |
| `highlightedVerse` | `{ surah: number, verse: number } \| null` | `null` | Verse to highlight |
| `highlightedVerseRange` | `VerseRangeHighlight \| null` | `null` | Optional contiguous ayah-range backdrop (`{ from, to }` or `"page"`), painted underneath `highlightedVerse` |
| `wordHighlightColor` | `string` | `"rgba(255, 215, 0, 0.5)"` | Word highlight color |
| `verseHighlightColor` | `string` | `"rgba(135, 206, 250, 0.25)"` | Verse highlight color |
| `rangeHighlightColor` | `string` | `verseHighlightColor` | Optional backdrop color for `highlightedVerseRange` |
| `hidden` | `HiddenInput` | `undefined` | Memorisation mask target (`true` / `"page"`, `VerseRange`, `{ lines: [start, end] }`, `VerseRef[]`, or an array of targets) |
| `revealedWords` | `WordLocation[]` | `[]` | Words that punch through `hidden` (for tap-to-peek or progressive reveal) |
| `revealedVerses` | `VerseRef[]` | `[]` | Verses that punch through `hidden` |
| `maskStyle` | `"blank" \| "underline" \| "blur"` | `"blank"` | Layout-preserving mask appearance (`"blur"` renders a translucent pill on native) |
| `hideAyahMarkers` | `boolean` | `false` | Also mask ayah end markers when `hidden` matches them |
| `hideHeaders` | `boolean` | `false` | Also mask surah headers and basmala lines when `hidden` covers the page or their line number |
| `onWordPress` | `(word: WordClickedData) => void` | - | Called when a word is pressed; the word is selected internally even without this callback unless `selectedWordId` is controlled |
| `onWordLongPress` | `(word: WordClickedData) => void` | - | Called when a word is long-pressed; also updates the internal selection unless controlled |
| `selectedWordId` | `number \| null` | - | Controlled highlighted word id; when provided, word presses no longer update the highlight. Pass `null` to clear |
| `onLoad` | `(pageNumber: number) => void` | - | Called once the page layout is ready |
| `onPageChange` | `(page: number) => void` | - | Declared for API parity; the RN view does not emit page changes itself |
| `fitScaleOverride` | number | measured scale | Shared fit scale so spread pages keep the same text height |
| `onFitScale` | `(scale: number) => void` | - | Reports the page's measured fit scale before any override |

### Controlled word selection

By default the view highlights the last pressed word itself. Pass
`selectedWordId` to own that highlight — for example to clear it when a word
details sheet closes:

```tsx
const [selectedWordId, setSelectedWordId] = useState<number | null>(null);

<OpenQuranViewRN
  page={1}
  selectedWordId={selectedWordId}
  onWordLongPress={(word) => setSelectedWordId(word.id)}
/>;

// Close the sheet and clear the highlight:
setSelectedWordId(null);
```

While `selectedWordId` is supplied, `onWordPress` and `onWordLongPress` still
fire but do not change the highlight. Omit the prop to keep the internal
selection behavior.

### Ahkam layer

`OpenQuranViewRN` colours ahkam letters per rule with `rnWordSegments`.
Unlike the React and Web views' `wordSegments`, the RN helper keeps combining
marks with their base letter, merges lam-alif clusters that carry different
rules into one winning colour, and inserts U+200D (ZWJ) at joining run
boundaries. This keeps Arabic cursive joins intact when React Native shapes
each styled nested `Text` run on its own.

Set `ahkam={false}` to draw the page in ink only. Ayah markers always stay in
ink. `wordSegments` is unchanged for the React and Web views; `wordAhkamColor`
stays exported from `core` for hosts that want a single dominant rule per word.

```ts
import {
  AHKAM_COLOR_CLASSES,
  AHKAM_PALETTE,
  getAhkamClassesForLayout,
  layoutHasAhkam,
  rnWordSegments,
  wordAhkamColor,
} from "open-quran-view/core";
```

`layoutHasAhkam(layoutId)` and `getAhkamClassesForLayout(layoutId)` are also
re-exported from `open-quran-view/view/rn` for React Native hosts that avoid
importing the web `./core` barrel. Each `AhkamColorClass` entry has shape
`{ riwaya, id, color, ar, en, rules }`, matching `open-quran-view/ahkam.json`.

### Highlight layers and word matching

`highlightedVerse` paints the verse backdrop and `highlightedWords` paints
individual words above it. React and Web identify a word by
`{ surah, verse, position }` using the pack position. React Native matches by
`WordLocation.id` when present and falls back to the same key otherwise.

```tsx
const id = await getWordIdForAyahPosition(2, 255, 4, "hafs-tanzil-unicode");

<OpenQuranViewRN
  page={42}
  highlightedWords={[{ surah: 2, verse: 255, position: 4, id: id ?? undefined }]}
  highlightedVerse={{ surah: 2, verse: 255 }}
/>
```

`getWordIdForAyahPosition` resolves a pack-unique word id from a 1-based
ayah word position (useful for audio follow-along across multi-line or
multi-page ayat). `getAyahWordPosition` is its inverse for word-by-word tafsir
keys.

### RN exports

`open-quran-view/view/rn` also exports:

```ts
import {
  defaultFontVariant,
  listFontVariants,
  listSurahNameFonts,
  resolveSurahName,
  surahNameCode,
  getLayoutPageCount,
  getTextFontFamily,
  listSurahs,
  getPageRangeForSurah,
  getAyahWordPosition,
  getWordIdForAyahPosition,
  getFirstVerseOfPage,
  loadSurahNameFont,
  surahNumberToFontCode,
  formatVerseNumber,
  prefetchPage,
  clearFitScaleCache,
  AHKAM_COLOR_CLASSES,
  HAFS_AHKAM_CLASSES,
  WARSH_AHKAM_CLASSES,
  AHKAM_PALETTE,
  getAhkamClassesForLayout,
  getAhkamRuleColors,
  layoutHasAhkam,
  type AhkamColorClass,
  type AhkamPaletteKey,
  type FontVariantOption,
  type MushafLayout,
  type NumberingSystem,
  type OrnamentChoice,
  type SurahNameFontId,
  type SurahSummary,
  type VerseLocation,
  type WordClickedData,
  type WordLocation,
} from "open-quran-view/view/rn";
```

`prefetchPage(layout, page)` returns a promise that resolves once the bundled
archive for that page is cached; `clearFitScaleCache()` clears the module-level
fit-scale cache (intended for tests). `OpenQuranViewRN` is also the default
export, and `OpenQuranViewRNProps` is the props type.

### Rendering behaviour

The RN reader measures every shaped line once at the base font size and paints
the page only after the fit scale for its
`(layout, page, face, baseSize, width)` key is known, with a 300 ms partial
fallback if a hidden line never reports (partial scales unblock paint without
being cached, so the complete pass still updates and caches the final scale).
Previously loaded pages, global font combinations, and complete fit scales are
read synchronously from module-level caches to prevent spinner flashes across
page flips; hosts can warm adjacent pages with `prefetchPage(layout, page)`.
Body lines are justified with `space-between` in a reversed row with contiguous
verse-highlight backdrops spanning inter-word gaps; centred pages (1, 2,
602-604) and bismillah lines keep their natural width and group consecutive
highlighted words into one background `Text`. The view reads all nine bundled
editions from compressed `pack.zip` archives via `src/core/static/*.rn.ts`
(`expo-file-system` on native file URIs, `fetch` on Web and HTTP(S)/root-relative
URIs).

---

## Comparison

| Feature | React View | Web Component | React Native |
|---------|------------|---------------|--------------|
| Framework | React | Vanilla JS / Any | React Native + expo-font |
| Bundle Size | ~115 KB raw / ~26 KB gz | ~111 KB raw / ~25 KB gz | ~1.31 MB raw / ~906 KB gz index + bundled pack/font assets |
| Custom Styling | CSS-in-JS, classes | Shadow DOM, encapsulated | React Native styles |
| State Management | React hooks | Internal state | React hooks |
| Event Handling | React props (`onWordClick`, `onWordLongPress`) | Custom events (`wordClick`, `wordLongPress`, `fitScale`) | React props (`onWordPress`, `onWordLongPress`) |
| Payload | full `WordClickedData` | full `WordClickedData` | full `WordClickedData` |
| Selection | `selectedWordId` controlled + internal | `selected-word-id` attribute/property + internal | `selectedWordId` controlled + internal |
| Range highlight | `highlightedVerseRange`, `rangeHighlightColor` | `highlighted-verse-range`, `range-highlight-color` | `highlightedVerseRange`, `rangeHighlightColor` |
| Memorisation mask | `hidden`, `revealedWords`, `revealedVerses`, `maskStyle`, `hideAyahMarkers`, `hideHeaders` | `hidden-range`, `revealed-words`, `revealed-verses`, `mask-style`, `hide-ayah-markers`, `hide-headers` | `hidden`, `revealedWords`, `revealedVerses`, `maskStyle`, `hideAyahMarkers`, `hideHeaders` |
| Ahkam toggle | `ahkam` prop (default `true`) | `ahkam` attribute (default `"true"`) | `ahkam` prop (default `true`) |
| Surah-name face | `surahNameFont` (fallback header) | `surah-name-font` (fallback header) | `surahNameFont` (header ornament) |
| Geometry | `verticalPadding`, `backgroundColor`, `fitScaleOverride`, `onFitScale` | matching attributes + `fitScale` event | `verticalPadding`, `backgroundColor`, `fitScaleOverride`, `onFitScale` |
| Cache/prefetch | `prefetchPage` export, cache-aware page render | `prefetchPage` export, cache-aware page render | `prefetchPage` export, module caches |
| Accessibility | Keyboard + ARIA | Keyboard + ARIA words, Arrow navigation | Native text |
| Theming | Prop-based | Attribute-based | Prop-based |
| Layouts | all nine | all nine | all nine |

### When to Use React View

- React applications
- Need for easy integration with React ecosystem
- Want to use React hooks and context
- Prefer CSS-in-JS solutions

### When to Use Web Component

- Vanilla JS projects
- Any framework (Vue, Angular, Svelte)
- Need isolated styles (Shadow DOM)
- Want framework-agnostic component
- Need to use in static HTML

### When to Use React Native

- Expo or bare React Native apps
- Need native touch interactions (`onWordPress`, `onWordLongPress`) and per-letter ahkam with shape-safe runs
- Want all nine bundled King Fahd editions loaded from lazy require thunks

---

## Type Definitions

### Shared Types

```typescript
export type MushafLayout =
  | "hafs-tanzil-unicode"
  | "hafs-madani-unicode"
  | "warsh-azraq-qud-unicode"
  | "warsh-azraq-madani-unicode"
  | "qalun-madani-unicode"
  | "duri-madani-unicode"
  | "susi-madani-unicode"
  | "shubah-madani-unicode"
  | "bazzi-madani-unicode";

export type NumberingSystem = "auto" | "arab" | "arabext" | "latn";
export type SurahNameFontId = "v4" | "v2" | "qul";
export type OrnamentChoice = OrnamentStyle | "auto" | "none";

export type WordLocation = {
  surah: number;
  verse: number;
  position: number;
  /** Optional pack-unique word id; all three views match by id when set. */
  id?: number;
};

export type WordClickedData = {
  id: number;
  surahNumber: number;
  ayahNumber: number;
  position: number;
  text: string;
  charType: "word" | "end" | "pause" | "rub" | "sajdah";
};

export type VerseRef = { surah: number; verse: number };
export type VerseRange = { from: VerseRef; to: VerseRef };
export type VerseRangeHighlight = VerseRange | "page";
export type MaskStyle = "blank" | "underline" | "blur";
export type HiddenTarget =
  | boolean
  | "page"
  | VerseRange
  | { lines: readonly [number, number] }
  | readonly VerseRef[];
export type HiddenInput = HiddenTarget | readonly HiddenTarget[] | null | undefined;
```

### React Props

```typescript
export type OpenQuranViewProps = {
  page?: number;
  width?: number;
  height?: number;
  ratio?: boolean | number;
  fit?: "width" | "height";
  theme?: "light" | "dark";
  mushafLayout?: MushafLayout;
  ornamentStyle?: OrnamentChoice;
  numberingSystem?: NumberingSystem;
  fontVariant?: string;
  surahNameFont?: SurahNameFontId;
  onPageChange?: (page: number) => void;
  onLoad?: (layout: PageLayout) => void;
  onWordClick?: (word: WordClickedData) => void;
  onWordLongPress?: (word: WordClickedData) => void;
  selectedWordId?: number | null;
  ahkam?: boolean;
  highlightedWords?: WordLocation[];
  highlightedVerse?: { surah: number; verse: number } | null;
  wordHighlightColor?: string;
  verseHighlightColor?: string;
  fullscreen?: boolean;
  onFullscreenToggle?: (isFullscreen: boolean) => void;
  navigationControls?: boolean;
  verticalPadding?: number;
  backgroundColor?: string;
  fitScaleOverride?: number;
  onFitScale?: (scale: number) => void;
  className?: string;
};
```

### Web Component Types

```typescript
export type OpenQuranViewProps = {
  page?: string;
  mushafLayout?: MushafLayout;
  width?: string;
  height?: string;
  fit?: "height" | "width" | "fill";
  theme?: "light" | "dark";
  fontVariant?: string;
  ahkam?: string;
  selectedWordId?: string;
  surahNameFont?: string;
  verticalPadding?: string;
  backgroundColor?: string;
  fitScaleOverride?: string;
};

export class OpenQuranView extends HTMLElement {
  page: number;
  selectedWordId: number | null | undefined;
  mushafLayoutAttr: MushafLayout;
  wordsHighlight: WordLocation[];
  verseHighlight: { surah: number; verse: number } | null;
  wordHighlightColorOverride: string;
  verseHighlightColorOverride: string;
  goToPage(page: number): void;
}

export type OpenQuranViewElement = OpenQuranView;

export function registerOpenQuranView(): void;
```

### React Native Props

```typescript
export type OpenQuranViewRNProps = {
  page?: number;
  mushafLayout?: MushafLayout;
  width?: number;
  height?: number;
  ratio?: boolean | number;
  fit?: "width" | "height";
  theme?: "light" | "dark";
  ornamentStyle?: OrnamentChoice;
  numberingSystem?: NumberingSystem;
  verticalPadding?: number;
  backgroundColor?: string;
  onPageChange?: (page: number) => void;
  onWordPress?: (data: WordClickedData) => void;
  onWordLongPress?: (data: WordClickedData) => void;
  selectedWordId?: number | null;
  onLoad?: (pageNumber: number) => void;
  fitScaleOverride?: number;
  onFitScale?: (scale: number) => void;
  highlightedWords?: WordLocation[];
  highlightedVerse?: { surah: number; verse: number } | null;
  wordHighlightColor?: string;
  verseHighlightColor?: string;
  ahkam?: boolean;
  fontVariant?: string;
  surahNameFont?: SurahNameFontId;
};
```

---

## Dependencies

All three views depend on internal core modules:

```typescript
import {
  loadPage,
  loadFont,
  surahNumberToFontCode,
  createLayoutCalculator,
  type MushafLayout,
  type PageLayout,
} from "../../core";
```

### Internal Font Loading

Fonts are loaded using the static asset system (v0.2.0+):

```typescript
import { getFontFileUrl } from 'open-quran-view/core';

// A single face serves every page.
const fontUrl = getFontFileUrl('hafs-text', 'kfgqpc-hafs-v30');
```

See [Static Assets Architecture](../architecture/static-assets.md) for details.

---

## Project Structure

```
src/core/
├── word-location.ts / verse-highlight.ts # shared matching + verse runs
├── page-fit.ts            # shared base size, fit scale math
├── data-loader.ts         # page cache, getCachedPage, prefetchPage
└── ...
src/view/
├── shared/long-press.ts   # DOM hold detector
├── react/
│   ├── index.tsx    # OpenQuranView component
│   └── __tests__/index.test.tsx
├── web/
│   ├── index.ts     # OpenQuranView + registerOpenQuranView
│   └── __tests__/index.test.ts
└── rn/
    ├── index.tsx    # OpenQuranViewRN + RN entry exports
    ├── line-content.tsx  # WordRun, LineContent, WordRow (ahkam runs, highlights)
    ├── measure-lines.tsx # fit pass at base font size
    ├── page.tsx / line.tsx / surah-header.tsx / sizing.ts
    └── hooks/       # use-page-data, use-fonts, use-bismillah
```

---

## Examples

### React with Custom Styling

```tsx
import { OpenQuranView } from 'open-quran-view/view';

function CustomQuranView() {
  return (
    <div className="quran-container">
      <OpenQuranView
        page={1}
        mushafLayout="hafs-tanzil-unicode"
        width={600}
        height={850}
        theme="dark"
        onWordClick={(word) => {
          console.log(`Surah ${word.surahNumber}:${word.ayahNumber}`);
        }}
        className="my-quran-view"
        style={{ border: '1px solid #ccc' }}
      />
    </div>
  );
}
```

### Web Component in Vanilla JS

```html
<!DOCTYPE html>
<html>
<head>
  <script type="module">
    import { registerOpenQuranView } from './dist/view/web/index.js';
    registerOpenQuranView();
  </script>
</head>
<body>
  <open-quran-view
    id="my-viewer"
    page="1"
    mushaf-layout="hafs-tanzil-unicode"
    width="600"
    height="850"
    theme="light"
  ></open-quran-view>

  <script>
    const viewer = document.getElementById('my-viewer');

    // Listen for word clicks
    viewer.addEventListener('wordClick', (e) => {
      console.log('Clicked:', e.detail);
    });

    // Listen for page changes (detail is the page number)
    viewer.addEventListener('pageChange', (e) => {
      console.log('Page changed to:', e.detail);
    });

    // Navigate after 3 seconds
    setTimeout(() => {
      viewer.page = 5;
    }, 3000);
  </script>
</body>
</html>
```

### Vue with Web Component

```vue
<template>
  <open-quran-view
    ref="viewer"
    page="1"
    mushaf-layout="hafs-tanzil-unicode"
    theme="light"
    @load="handleLoad"
    @wordClick="handleWordClick"
  />
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { registerOpenQuranView } from 'open-quran-view/view/web';

registerOpenQuranView();

const viewer = ref(null);

const handleLoad = (e) => {
  console.log('Layout loaded:', e.detail);
};

const handleWordClick = (e) => {
  console.log('Word:', e.detail);
};

onMounted(() => {
  viewer.value.page = 10;
});
</script>
```

---

## Theming

### Light Theme (Default)

| Element | Color |
|---------|-------|
| Background | `#fafafa` |
| Text | `#34495e` |
| Surah Name | `#2c3e50` |
| Navigation | `rgba(255,255,255,0.9)` |
| Buttons | `#667eea` |

### Dark Theme

| Element | Color |
|---------|-------|
| Background | `#1a1a2e` |
| Text | `#fff` |
| Surah Name | `#fff` |
| Navigation | `rgba(0,0,0,0.5)` |
| Buttons | `#333` |

### Custom Font

Fonts are loaded dynamically based on the `mushafLayout` prop/attribute using the static asset system:

```typescript
import { getFontUrl } from 'open-quran-view/core';

const fontFace = new FontFace("QuranFont", `url(${fontUrl})`);
await fontFace.load();
document.fonts.add(fontFace);
```

Fonts are managed internally based on the selected layout.

---

## Related Documentation

- [Core Module API](core.md) - Every `open-quran-view/core` export and `ahkam.json`
- [Ahkam and Layers](../guides/ahkam-and-layers.md) - Data/view layers, per-letter ahkam, highlights, ornaments
- [Mushaf Comparison](../guides/mushaf-comparison.md) - Choosing between the nine layouts
- [Static Assets Architecture](../architecture/static-assets.md) - Font and data URL generation
- [Data Structure](../architecture/data-structure.md) - Data formats and structures
