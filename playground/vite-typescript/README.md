# Open Quran View - Vanilla TypeScript Playground

This playground demonstrates the `OpenQuranView` Web Component with pure
TypeScript, including the API added in 1.2.0-rc.1.

## Usage

```bash
# From the project root
yarn build
yarn playground:setup   # installs and builds the library once
yarn playground:web     # vite dev; predev copies the text packs
```

If `yarn` is unavailable in your shell, run the dev server directly from
`playground/vite-typescript` after copying the data:

```bash
node ../sync-quran-data.mjs
node ../../node_modules/vite/bin/vite.js
```

## Manual test checklist

The toolbar exposes the aligned Web API:

- **Layout** — all nine bundled editions (Hafs, Warsh, Qalun, Duri, Susi,
  Shubah, Bazzi).
- **Ahkam** — uncheck to set `ahkam="false"`; the text draws ink only.
- **Header face** — `surah-name-font` = `v4`, `v2` or `qul` (use
  Ornaments: none or the Bazzi layout to see the fallback header; QUL falls
  back to v4 for surah 1).
- **Padding** — `vertical-padding` default, `0` or `0.1`.
- **Fit scale** — `fit-scale-override` = measured, `0`, `0.5`, `0.75` or `1`;
  the `fitScale:` readout updates from the `fitScale` event with the measured
  value before the override.
- **Controlled selection** — when checked, clicks set
  `viewer.selectedWordId = id`; **Clear** sets `null`; unchecking removes the
  attribute and returns to internal press selection.
- **Custom background** — writes/removes `background-color`.
- **Word info** — click or long-press a word (500 ms, cancels at 8 px movement)
  to see the full `WordClickedData` payload, or open the tafsir dialog when an
  entry exists. Long press suppresses the following click.
- **Keyboard** — Tab to a word, Enter/Space activates it; ArrowLeft/ArrowRight
  change pages.
- **prefetchPage** — imported from `open-quran-view/view/web` and available for
  warming neighbouring pages; the toolbar shows `wordClick`, `wordLongPress`,
  `pageChange` and `fitScale` events with their real payloads.

## Usage Example

```typescript
import {
  registerOpenQuranView,
  type OpenQuranViewElement,
} from "open-quran-view/view/web";

registerOpenQuranView();

const viewer = document.getElementById("quran-viewer") as OpenQuranViewElement;

// Navigate to page
viewer.setAttribute("page", "5");

// Controlled selection (undefined returns to internal selection)
viewer.selectedWordId = 5;
viewer.selectedWordId = null;
viewer.selectedWordId = undefined;

// Listen for word events
viewer.addEventListener("wordClick", (e) => {
  const { id, surahNumber, ayahNumber, position, text, charType } = (
    e as CustomEvent
  ).detail;
  console.log("Word clicked:", { id, surahNumber, ayahNumber, position, text, charType });
});

viewer.addEventListener("wordLongPress", (e) => {
  console.log("Word long-pressed:", (e as CustomEvent).detail);
});
```

## Custom Element Attributes

| Attribute | Type | Description |
|-----------|------|-------------|
| `page` | string | Page number (1-604) |
| `mushaf-layout` | string | Text edition (all nine ids) |
| `width` | string | Viewer width in pixels |
| `height` | string | Viewer height in pixels |
| `fit` | "height" \| "width" \| "fill" | How the page fills the element when width/height are absent. `fill` is edge-to-edge, used for phones |
| `theme` | "light" \| "dark" | Color theme |
| `font-variant` | string | Text face id from `listFontVariants(layout)` |
| `surah-name-font` | "v4" \| "v2" \| "qul" | Fallback header face |
| `ahkam` | "true" \| "false" | Colour letters by ahkam rule |
| `selected-word-id` | string | Controlled selected word id; `""` clears, remove attribute for internal selection |
| `ornament-style` | string | `auto`, `none`, or an ornament style id |
| `numbering-system` | string | `auto`, `arab`, `arabext`, `latn` |
| `vertical-padding` | string | Non-negative fraction passed to the layout calculator |
| `background-color` | string | Container background override |
| `fit-scale-override` | string | Non-negative paint scale override |

## Events

| Event | Detail |
|-------|--------|
| `load` | `PageLayout` |
| `pageChange` | page number |
| `wordClick` | full `WordClickedData` |
| `wordLongPress` | full `WordClickedData` |
| `fitScale` | measured page scale before override |