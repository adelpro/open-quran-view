# rn-expo playground

React Native (Expo) playground for `open-quran-view/view/rn`.

Renders one Mushaf page (Al-Fatiha, page 1) from the King Fahd printed grid,
drawn by the KFGQPC Hafs face. The full asset pipeline (page chunks, the Hafs
and Warsh faces, the ahkam, the surah-name font, the ayah-marker font) is
bundled — disable network and the app still renders.

## Run

```bash
# From the repo root
yarn install
yarn build              # rebuilds the library + copies dist/data
cd playground/rn-expo
npx expo prebuild --clean
yarn start
# in another terminal
yarn android   # or yarn ios
```

## What to look for

- **Page 1 (Al-Fatiha) renders** with all 7 lines, tashkeel correct, no tofu.
- **Tap a word** — selection highlight appears at the tap position.
- **Toggle Ahkam colours in Settings** — the Tanzil and QUD editions show
  per-letter ahkam colours; switch the toggle off (or pick a printed edition)
  to compare plain ink.

## The four editions

Every layout draws the same printed grid; the id names the text edition.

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

Each layout uses one text face, so there are no per-page downloads. The Warsh
ids carry the 6,214-ayah verse space; a page number means the same printed
page in both riwayat.
