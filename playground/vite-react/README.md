# Open Quran View - React + TypeScript Playground

This playground demonstrates the `OpenQuranView` React component with full
TypeScript support, including the API added in 1.2.0-rc.1.

## Usage

```bash
# From the project root
yarn build
yarn playground:setup   # installs and builds the library once
yarn playground:react   # vite dev; predev copies the text packs
```

If `yarn` is unavailable in your shell, run the dev server directly from
`playground/vite-react` after copying the data:

```bash
node ../sync-quran-data.mjs
node ../../node_modules/vite/bin/vite.js
```

## Manual test checklist

The **أدوات اختبار الميزات الجديدة** panel below the header exposes the newer
props (open by default on desktop, collapsed on phones):

- **تلوين الأحكام (`ahkam`)** — turn colours off on Hafs Tanzil or Warsh QUD;
  the text should draw in ink only while ayah markers stay ink.
- **خط اسم السورة (`surahNameFont`)** — choose `v4`, `v2` or `qul`; pair it with
  `ornamentStyle="none"` to see the fallback header face. QUL falls back to v4
  for surah 1.
- **الحشو الرأسي (`verticalPadding`)** — 5% default, 0 flush, 10%.
- **مقياس الرسم (`fitScaleOverride`)** — pick a fixed scale (including `0`)
  and watch the `المقاس` readout still show the measured `onFitScale` value.
- **تحديد محكوم (`selectedWordId`)** — toggle it on, click a word to select its
  id, and use **إلغاء التحديد** to pass `null` and clear the highlight. With it
  off the view owns the pressed-word selection internally.
- **الخلفية (`backgroundColor`)** — pick a custom colour, or reset to the
  theme colour.
- **Long press** — hold a word for 500 ms to fire `onWordLongPress`; opening
  the tafsir dialog and moving the pointer 8 px or more cancels the hold.
- **prefetchPage** — neighbouring pages are warmed automatically; page flips
  should paint without a spinner flash.

Word clicks and long presses display the full `WordClickedData` in the
`آخر حدث` readout and open the tafsir dialog when the word or verse has an
entry. Selection, face, layout, ornaments, digits, theme and the new options
persist in `localStorage`.

## Component Props (excerpt)

```typescript
interface OpenQuranViewProps {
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
  ahkam?: boolean;
  selectedWordId?: number | null;
  highlightedWords?: WordLocation[];
  highlightedVerse?: { surah: number; verse: number } | null;
  verticalPadding?: number;
  backgroundColor?: string;
  fitScaleOverride?: number;
  onFitScale?: (scale: number) => void;
  onWordClick?: (word: WordClickedData) => void;
  onWordLongPress?: (word: WordClickedData) => void;
  onPageChange?: (page: number) => void;
  onLoad?: (layout: PageLayout) => void;
}
```

## Available Mushaf Layouts

All nine editions are bundled:

| Value | Description |
|-------|-------------|
| `hafs-tanzil-unicode` | Hafs, Tanzil text with cpfair ahkam (default) |
| `hafs-madani-unicode` | Hafs, the printed King Fahd page, no ahkam |
| `warsh-azraq-qud-unicode` | Warsh, QUD corpus with QUD ahkam |
| `warsh-azraq-madani-unicode` | Warsh, the printed King Fahd page, no ahkam |
| `qalun-madani-unicode` | Qalun, printed King Fahd page, no ahkam |
| `duri-madani-unicode` | Duri, printed King Fahd page, no ahkam |
| `susi-madani-unicode` | Susi, printed King Fahd page, no ahkam |
| `shubah-madani-unicode` | Shubah, printed King Fahd page, no ahkam |
| `bazzi-madani-unicode` | Bazzi, printed King Fahd page, no ahkam |