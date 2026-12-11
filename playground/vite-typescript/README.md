# Open Quran View - Vanilla TypeScript Playground

This playground demonstrates the `OpenQuranView` Web Component with pure TypeScript.

## Usage

```bash
# From the project root
yarn playground:setup   # installs and builds the library once
yarn playground:web     # vite dev; predev copies the text packs
```

The dev/prebuild scripts copy `dist/data/packs/text` into `public/data/packs/text`
and `main.ts` calls `setDataBaseUrl("/data/packs/text")`. Vite hashes the
package's `new URL(..., import.meta.url)` manifest paths, so without the copy a
production build cannot reach the page chunks (dev still works by serving the
linked package directly).

## Features

- Vanilla TypeScript (no framework)
- Web Component custom element (`<open-quran-view>`)
- Vite for fast development
- Hot Module Replacement (HMR)
- Workspace dependency resolution (`open-quran-view: link:../..`)

## Usage Example

```typescript
import { registerOpenQuranView } from "open-quran-view/view/web";

registerOpenQuranView();

const viewer = document.getElementById("quran-viewer") as HTMLElement;

// Navigate to page
viewer.setAttribute("page", "5");

// Listen for word clicks
viewer.addEventListener("wordclick", (e) => {
  const { id, surahNumber, ayahNumber } = e.detail;
  console.log("Word clicked:", { id, surahNumber, ayahNumber });
});
```

## Custom Element Attributes

| Attribute | Type | Description |
|-----------|------|-------------|
| `page` | string | Page number (1-604) |
| `mushaf-layout` | string | Text edition (e.g., "hafs-tanzil-unicode") |
| `width` | string | Viewer width in pixels |
| `height` | string | Viewer height in pixels |
| `fit` | "height" \| "width" \| "fill" | How the page fills the element when width/height are absent. `fill` is edge-to-edge, used for phones |
| `theme` | "light" \| "dark" | Color theme |

## Events

| Event | Detail |
|-------|--------|
| `load` | `{ lines: [...], metrics: {...} }` |
| `pagechange` | `{ page: number }` |
| `wordclick` | `{ id: number; surahNumber?: number; ayahNumber?: number }` |
