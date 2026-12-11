# Open Quran View - React + TypeScript Playground

This playground demonstrates the `OpenQuranView` React component with full TypeScript support.

## Usage

```bash
# From the project root
yarn playground:setup   # installs and builds the library once
yarn playground:react   # vite dev; predev copies the text packs
```

The dev/prebuild scripts copy `dist/data/packs/text` into `public/data/packs/text`
and `src/main.tsx` calls `setDataBaseUrl("/data/packs/text")`. Vite hashes the
package's `new URL(..., import.meta.url)` manifest paths, so without the copy a
production build cannot reach the page chunks (dev still works by serving the
linked package directly).

## Features

- React 18 with TypeScript
- Vite for fast development
- Hot Module Replacement (HMR)
- Workspace dependency resolution (`open-quran-view: link:../..`)

## Component Props

```typescript
interface OpenQuranViewProps {
  page: number;
  width: number;
  height: number;
  theme: "light" | "dark";
  mushafLayout?:
    | "hafs-tanzil-unicode"
    | "hafs-madani-unicode"
    | "warsh-azraq-qud-unicode"
    | "warsh-azraq-madani-unicode";
  onPageChange?: (page: number) => void;
  onWordClick?: (word: { id: number; surahNumber?: number; ayahNumber?: number }) => void;
  onLoad?: (layout: unknown) => void;
}
```

## Available Mushaf Layouts

| Value | Description |
|-------|-------------|
| `hafs-tanzil-unicode` | Hafs, Tanzil text with cpfair ahkam (default) |
| `hafs-madani-unicode` | Hafs, the printed King Fahd page, no ahkam |
| `warsh-azraq-qud-unicode` | Warsh, QUD corpus with QUD ahkam |
| `warsh-azraq-madani-unicode` | Warsh, the printed King Fahd page, no ahkam |
