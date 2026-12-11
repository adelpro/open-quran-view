# Open Quran View - React + TypeScript Playground

This playground demonstrates the `OpenQuranView` React component with full TypeScript support.

## Usage

```bash
# From the project root
pnpm playground:react

# Or directly in this directory
pnpm install
pnpm dev
```

## Features

- React 18 with TypeScript
- Vite for fast development
- Hot Module Replacement (HMR)
- Workspace dependency resolution (`open-quran-view: workspace:*`)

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
