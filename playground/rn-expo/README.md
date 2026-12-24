# rn-expo playground

React Native (Expo) playground for `open-quran-view/view/rn`.

Renders the mushaf from the King Fahd printed grid with all nine riwayat bundled
(Hafs, Warsh, Qalun, Duri, Susi, Shubah, Bazzi). The full asset pipeline (page
packs, text faces, ahkam, surah-name fonts, ayah-marker font) is bundled —
disable network and the app still renders.

## Run

```bash
# From the repo root
yarn build
cd playground/rn-expo
npx expo prebuild --clean
yarn start
# in another terminal
yarn android   # or yarn ios
```

## What to look for

- **Mushaf tab** — swipe or use the page stepper; pages render from the bundled
  `pack.zip` archives. Neighbouring pages are prefetched with `prefetchPage()`.
- **Tap or long-press a word** — the view now receives a controlled
  `selectedWordId`; the tapped word is highlighted through the prop and the
  tafsir sheet opens. Closing the sheet sets `selectedWordId` to `null` and
  clears the highlight.
- **Settings** — switch the edition (all nine), text face, ornamental style,
  surah-name face (`v4` / `v2` / `qul`), numbering system and theme. Toggle
  **Ahkam colours** off to draw ink only; the printed editions carry no ahkam
  ranges.
- **Per-word tafsir** — tapping a word with an entry opens the inline tafsir
  dataset from the bundled `quran-words.tafseer` file.
- **Ayah marker** — tap an ayah end marker to open its verse tafsir.

## Layout ids

Every layout draws the same 604-page printed grid; the id names the text
edition and its ahkam layer. All nine are bundled on React Native:

```tsx
// Tanzil Uthmani text with cpfair ahkam (default)
<OpenQuranViewRN page={1} theme="light" mushafLayout="hafs-tanzil-unicode" />

// the printed King Fahd page, no ahkam
<OpenQuranViewRN page={1} theme="light" mushafLayout="hafs-madani-unicode" />

// Warsh 'an Nafi' al-Azraq: QUD corpus with QUD ahkam
<OpenQuranViewRN page={1} theme="light" mushafLayout="warsh-azraq-qud-unicode" />

// the printed King Fahd Warsh page, no ahkam
<OpenQuranViewRN page={1} theme="light" mushafLayout="warsh-azraq-madani-unicode" />
```

The additional ids are `qalun-madani-unicode`, `duri-madani-unicode`,
`susi-madani-unicode`, `shubah-madani-unicode` and `bazzi-madani-unicode`.
Each layout uses one text face, so there are no per-page downloads. Each riwaya
keeps its own ayah space (see the README table).