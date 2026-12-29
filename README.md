<p align="center">
  <a href="https://adelpro.us.kg/open-quran-view/">
    <img src="docs/assets/readme-hero.png" alt="open-quran-view — Quran rendering for React, Web and React Native" width="100%" />
  </a>
</p>

# open-quran-view

[![CI](https://github.com/adelpro/open-quran-view/actions/workflows/ci.yml/badge.svg)](https://github.com/adelpro/open-quran-view/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/open-quran-view)](https://www.npmjs.com/package/open-quran-view)
[![npm downloads](https://img.shields.io/npm/dm/open-quran-view)](https://www.npmjs.com/package/open-quran-view)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-first-3178c6.svg)](https://www.typescriptlang.org/)
[![Offline-first](https://img.shields.io/badge/offline--first-zero%20API-0e7a57.svg)](#data-and-provenance)
[![9 Riwayat](https://img.shields.io/badge/riwayat-9%20King%20Fahd%20editions-1f6feb.svg)](#supported-riwayat)
[![Platforms](https://img.shields.io/badge/platforms-React%20%C2%B7%20Web%20%C2%B7%20RN-6f42c1.svg)](#quick-start)

[Documentation](https://adelpro.us.kg/open-quran-view/) · [Mubin demo](https://mubin.adelpro.us.kg) · [Mubin source](https://github.com/adelpro/mubin) · [Basic demo](https://open-quran-view-react.netlify.app/) · [Basic source](https://github.com/adelpro/open-quran-view-react) · [npm](https://www.npmjs.com/package/open-quran-view)

**Offline-first · Multi-riwaya · Multi-platform** Quran Mushaf rendering library on the King Fahd printed grid. Nine riwayat, 604 pages, per-letter ahkam, and layout-preserving memorisation masking — zero API, zero credentials.

`open-quran-view` ships React, Web Component, and React Native views that render real Unicode Quran text on the printed page grid with word-level interactivity.

---

## Features

- **Offline-first packs** — page chunks, text packs, font packs, metadata and ornaments ship in the package as compressed per-page ZIP archives or load from your own base URL. No API and no credentials at build or run time.
- **Multi-riwaya (9 King Fahd editions)** — Hafs, Warsh (al-Azraq), Qalun, Duri, Susi, Shubah and Bazzi; all nine layouts ship in npm for Web and React Native.
- **Multi-platform (3 official views)** — React component, Vanilla Web Component and React Native reader with consistent props, controlled selection, and word-level interactivity.
- **Memorisation & range highlighting** — optional `highlightedVerseRange` (`{ from, to }` or `"page"`) backdrop underneath `highlightedVerse`, plus layout-preserving masking (`hidden`, `revealedWords`, `revealedVerses`, `maskStyle`, `hideAyahMarkers`, `hideHeaders`) that keeps the 15-line grid intact and words interactive for tap-to-peek.
- **Ahkam as data** — exact codepoint ranges into the stored text, so nothing is aligned at render time. Per-letter colouring works on every view; React Native uses shape-safe runs and an `ahkam` toggle. Shared palette constants (`AHKAM_PALETTE`), per-riwaya colour classes (`AHKAM_COLOR_CLASSES`, `open-quran-view/ahkam.json`), and layout helpers (`layoutHasAhkam`, `getAhkamClassesForLayout`) keep legends in sync with rendered glyphs.
- **Layered rendering** — word, verse, and range highlight layers, printed-mushaf SVG ornaments (`ornamentStyle`), locale-aware ayah digits (`numberingSystem`), per-edition text faces (`fontVariant`) and three surah-name faces (`surahNameFont`).
- **TypeScript first** — the layout registry is the single source of truth and `MushafLayout` is derived from it.
- **Provenance you can check** — every pack is content-pinned with SHA-256 hashes; verify a checkout offline.

---

## Quick start

```bash
npm install open-quran-view
```

### React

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

Explicit import: `import { OpenQuranView } from 'open-quran-view/view/react';`

### Memorisation (tap-to-peek)

```tsx
import { useState } from 'react';
import { OpenQuranView, type WordLocation } from 'open-quran-view/view';

function HifzPage() {
  const [revealed, setRevealed] = useState<WordLocation[]>([]);
  return (
    <OpenQuranView
      page={2}
      highlightedVerseRange={{ from: { surah: 2, verse: 1 }, to: { surah: 2, verse: 5 } }}
      hidden={{ from: { surah: 2, verse: 1 }, to: { surah: 2, verse: 5 } }}
      revealedWords={revealed}
      maskStyle="underline"
      onWordClick={(word) =>
        setRevealed((prev) => [
          ...prev,
          { surah: word.surahNumber, verse: word.ayahNumber, position: word.position, id: word.id },
        ])
      }
    />
  );
}
```

### Web Component

```html
<script type="module">
  import { registerOpenQuranView } from 'open-quran-view/view/web';
  registerOpenQuranView();
</script>

<open-quran-view page="1" mushaf-layout="hafs-tanzil-unicode" width="600" height="850"></open-quran-view>
```

```ts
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

React Native renders all nine bundled editions from compressed per-page `pack.zip` assets (using `expo-asset`, `expo-file-system`, and `expo-font` with no custom `metro.config.js` rules). The page fills the host box with `ratio={false}`, or derives the printed 0.7 ratio by default.

Every prop, attribute, event, type definition and rendering layer is documented in the **[Views API](docs/api/views.md)**, and every shared export in the **[Core API](docs/api/core.md)**.

---

## Screenshots

| Foldable spread — pages 603–604 | React playground — Hafs Tanzil, ahkam |
| --- | --- |
| ![Mubin on an unfolded foldable showing pages 603 and 604 side by side](screenshots/mubin-foldable-spread-603-604.png) | ![Hafs Tanzil with per-letter ahkam](screenshots/hafs-tanzil-ahkam.png) |

| React playground — Warsh V30, ahkam | React Native on Android — Ali 'Imran, page 50 |
| --- | --- |
| ![Warsh V30 with per-letter ahkam](screenshots/warsh-azraq-ahkam.png) | ![React Native reader on Android showing the first page of Ali 'Imran with per-letter ahkam](screenshots/rn-al-imran-first-page.png) |

<details>
<summary>More screenshots (foldable layouts, RN Al-Fatiha, and earlier Mubin captures)</summary>

| Folded phone | Unfolded portrait |
| --- | --- |
| ![Mubin reader on a folded phone showing Al-Fatiha](screenshots/mubin-phone-reader.png) | ![Mubin reader unfolded in portrait showing Al-Fatiha](screenshots/mubin-foldable-portrait.png) |

| Foldable spread — pages 53–54 | React Native on Android — Al-Fatiha |
| --- | --- |
| ![Mubin on an unfolded foldable showing pages 53 and 54 side by side](screenshots/mubin-foldable-spread-53-54.png) | ![React Native reader on Android showing Al-Fatiha with per-letter ahkam](screenshots/rn-android-ahkam.png) |

**Earlier Mubin showcase captures (May 2026)**

| Mobile audio controls | Desktop word-level tafseer popup |
| --- | --- |
| ![Mubin mobile word audio highlight and controls drawer](screenshots/mubin-desktop-audio.png) | ![Mubin desktop word tafseer popup](screenshots/mubin-desktop-tafseer.png) |

| Mobile reading layout | Mobile controls drawer |
| --- | --- |
| ![Mubin mobile reading layout](screenshots/mubin-mobile-reading.png) | ![Mubin mobile controls drawer](screenshots/mubin-mobile-drawer.png) |

</details>

The package logomark is the Kufic monogram at [`docs/assets/quran-mark.png`](docs/assets/quran-mark.png).

---

## Supported riwayat

| Layout id | Riwaya | Text edition | Ayat | Ahkam | Font pack | Ships in npm | Data |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `hafs-tanzil-unicode` | Hafs 'an Asim | Tanzil Uthmani 1.0.2 + cpfair ahkam | 6,236 | cpfair, exact | `hafs-text` | yes | [`hafs-tanzil-604`](src/data/packs/text/hafs-tanzil-604/) |
| `hafs-madani-unicode` | Hafs 'an Asim | King Fahd printed page | 6,236 | none | `hafs-text` | yes | [`hafs-madani-print-604`](src/data/packs/text/hafs-madani-print-604/) |
| `warsh-azraq-qud-unicode` | Warsh 'an Nafi, al-Azraq | King Fahd Warsh V30 + QUD ahkam | 6,214 | QUD, re-projected | `warsh-text` | yes | [`warsh-v30-604`](src/data/packs/text/warsh-v30-604/) |
| `warsh-azraq-madani-unicode` | Warsh 'an Nafi, al-Azraq | King Fahd Warsh V30 printed | 6,214 | none | `warsh-text` | yes | [`warsh-v30-print-604`](src/data/packs/text/warsh-v30-print-604/) |
| `qalun-madani-unicode` | Qalun 'an Nafi | King Fahd Qalun 3.0 | 6,214 | none | `qalun-text` | yes | [`qalun-v30-604`](src/data/packs/text/qalun-v30-604/) |
| `duri-madani-unicode` | Duri 'an Abi 'Amr | King Fahd Duri 2.0 | 6,217 | none | `duri-text` | yes | [`duri-v20-604`](src/data/packs/text/duri-v20-604/) |
| `susi-madani-unicode` | Susi 'an Abi 'Amr | King Fahd Susi 3.0 | 6,218 | none | `susi-text` | yes | [`susi-v30-604`](src/data/packs/text/susi-v30-604/) |
| `shubah-madani-unicode` | Shubah 'an 'Asim | King Fahd Shubah 3.0 | 6,236 | none | `shubah-text` | yes | [`shubah-v30-604`](src/data/packs/text/shubah-v30-604/) |
| `bazzi-madani-unicode` | Bazzi 'an Abi 'Amr | King Fahd Bazzi 3.0 | 6,220 | none | `bazzi-text` | yes | [`bazzi-v30-604`](src/data/packs/text/bazzi-v30-604/) |

All nine editions ship inside the package as compressed per-page `pack.zip` archives (~1.2 MB each) with deduplicated shared OFL fonts, so they work offline on Web and React Native out of the box. You can still self-host or point to a CDN via `setDataBaseUrl`:

```ts
import { setDataBaseUrl } from "open-quran-view/core";

setDataBaseUrl("https://your-cdn.example/quran-packs/");
// <open-quran-view mushaf-layout="qalun-madani-unicode" ...>
```

- Each riwaya keeps its own ayah space (numbers above), so verse keys only resolve inside their layout.
- All nine layouts render in React, Web Component, and React Native.
- Only `hafs-tanzil-unicode` and `warsh-azraq-qud-unicode` carry an ahkam layer: `quranic-phonemizer` supports Hafs and Warsh only.
- Each layout draws from its `<riwaya>-text` pack: the King Fahd face plus Scheherazade New and Noto Naskh Arabic; Hafs, Duri and Shubah also include Amiri. See the [mushaf comparison](docs/guides/mushaf-comparison.md), [multi-riwaya notes](docs/architecture/multi-riwaya.md) and [font compatibility](docs/guides/font-compatibility.md).
- Layout ids `hafs-v2`, `hafs-v4`, `hafs-unicode`, `hafs-uthmani` and `warsh-azraq-unicode` were removed in 0.8.0; see [replacement ids](docs/index.md#breaking-change-in-080).

---

## Data and provenance

Every generated page and font is traceable to a committed directory in this repository and to its primary upstream source. The full per-file table, versions, licences and SHA-256 pins is generated into **[Data sources](docs/data-sources.md)**.

| Dataset | In this repository | Primary source | Licence |
| --- | --- | --- | --- |
| Hafs print layout & text | [`hafs-madani-print-604/`](src/data/packs/text/hafs-madani-print-604/) | [`hafs-3.0.zip`](https://fonts.qurancomplex.gov.sa/files/fonts/hafs-3.0.zip) | King Fahd EULA |
| Hafs text (Tanzil Uthmani 1.0.2) | [`hafs-tanzil-604/`](src/data/packs/text/hafs-tanzil-604/) | [cpfair pinned copy](https://github.com/cpfair/quran-tajweed/files/7281388/quran-uthmani.txt) (Tanzil terms) | CC-BY-3.0 / Tanzil |
| Hafs ahkam | [`hafs-tanzil-604/`](src/data/packs/text/hafs-tanzil-604/) | [cpfair/quran-tajweed](https://github.com/cpfair/quran-tajweed) @ `6689c33` | CC BY 4.0 |
| Warsh text & layout | [`warsh-v30-604/`](src/data/packs/text/warsh-v30-604/), [`warsh-v30-print-604/`](src/data/packs/text/warsh-v30-print-604/) | [`warsh-3.0.zip`](https://fonts.qurancomplex.gov.sa/files/fonts/warsh-3.0.zip), grid [`warsh-2.1.zip`](https://fonts.qurancomplex.gov.sa/files/fonts/warsh-2.1.zip) | King Fahd EULA |
| Warsh ahkam | [`warsh-v30-604/`](src/data/packs/text/warsh-v30-604/) | [quranic-phonemizer 3.0.5](https://github.com/QUD-Technologies/quranic-phonemizer) | MIT |
| Qalun, Duri, Susi, Shubah, Bazzi print packs | [`qalun-v30-604/`](src/data/packs/text/qalun-v30-604/), [`duri-v20-604/`](src/data/packs/text/duri-v20-604/), [`susi-v30-604/`](src/data/packs/text/susi-v30-604/), [`shubah-v30-604/`](src/data/packs/text/shubah-v30-604/), [`bazzi-v30-604/`](src/data/packs/text/bazzi-v30-604/) | [`qalun-3.0.zip`](https://fonts.qurancomplex.gov.sa/files/fonts/qalun-3.0.zip), [`duri-2.0.zip`](https://fonts.qurancomplex.gov.sa/files/fonts/duri-2.0.zip), [`susi-3.0.zip`](https://fonts.qurancomplex.gov.sa/files/fonts/susi-3.0.zip), [`shubah-3.0.zip`](https://fonts.qurancomplex.gov.sa/files/fonts/shubah-3.0.zip), [`bazzi-3.0.zip`](https://fonts.qurancomplex.gov.sa/files/fonts/bazzi-3.0.zip) | King Fahd EULA |
| Font packs | [`src/data/packs/fonts/`](src/data/packs/fonts/) | King Fahd archives above; Amiri, Scheherazade New, Noto Naskh Arabic from [google/fonts](https://github.com/google/fonts) | KFGQPC EULA / SIL OFL 1.1 |
| Metadata | [`surahs.json`](src/data/metadata/surahs.json), [`juz.json`](src/data/metadata/juz.json), [`provenance.json`](src/data/metadata/provenance.json) | Hafs V30 DOCX headers + pack index; committed juz table | see provenance |
| Shared surah-name faces & ornaments | [`src/data/shared/`](src/data/shared/), [`src/data/assets/`](src/data/assets/) | King Fahd faces; [quran-ws/quran-assets](https://github.com/quran-ws/quran-assets) | see notices |

Every pack's `manifest.json` records its source URLs, versions, licences and SHA-256 pins. Verify a checkout offline with the build check, or enforce pins at runtime with `setDataIntegrity("strict")`:

```bash
npx tsx scripts/build-page-chunks.ts --check   # recompute every manifest and index hash, write nothing
npx vitest run                                 # provenance, coverage, grid and ahkam assertions
```

See [Data provenance](docs/guides/data-provenance.md) for every pin and verification step, and [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) for licence terms and attribution.

---

## Documentation

| Document | What it covers |
| --- | --- |
| [Docs hub](docs/index.md) | Map of all documentation and the 0.8.0 migration table |
| [Data sources](docs/data-sources.md) | Generated per-pack sources, versions, repository paths, primary links and hashes |
| [Views API](docs/api/views.md) | React, Web Component and React Native props, attributes, events and types |
| [Core API](docs/api/core.md) | Every `open-quran-view/core` export and `ahkam.json` |
| [Data structure](docs/architecture/data-structure.md) | Page chunks, word elements, line records and metadata formats |
| [Package layout](docs/architecture/package-layout.md) | Layout registry, pack delivery and adding a layout |
| [Multi-riwaya](docs/architecture/multi-riwaya.md) | Nine King Fahd editions, ayah spaces, fonts and packaging |
| [Warsh V30](docs/architecture/warsh-v30.md) | Rebuilt Warsh 3.0 edition, ahkam re-projection and the two-ayah fix |
| [Static assets](docs/architecture/static-assets.md) | Generated font/data URL modules and CDN base URLs |
| [Project journey](docs/architecture/open-quran-view-journey.md) | Design decisions and history |
| [Simple guide](docs/guides/simple-guide.md) | Minimal integration walkthrough |
| [Advanced guide](docs/guides/advanced-guide.md) | Mubin showcase patterns: word audio sync, tafseer, responsive layouts |
| [Ahkam and layers](docs/guides/ahkam-and-layers.md) | Ahkam ranges, per-letter runs, highlights, ornaments and numbering |
| [Mushaf comparison](docs/guides/mushaf-comparison.md) | Choosing between the nine layouts |
| [Responsive sizing](docs/guides/responsive-sizing.md) | Ratio, fit and container sizing rules |
| [Font loading](docs/guides/font-loading.md) | Font loading strategy for web and React Native |
| [Font compatibility](docs/guides/font-compatibility.md) | Coverage measurements and dropped faces |
| [Data generation](docs/guides/data-generation.md) | Build scripts and data pipeline |
| [Data provenance](docs/guides/data-provenance.md) | Upstream pins, hashes and verification |
| [Third-party notices](THIRD-PARTY-NOTICES.md) | Licence terms and attribution |
| [Changelog](CHANGELOG.md) | Release history |

---

## Scripts

| Script | Description |
| --- | --- |
| `yarn generate:all` | Regenerate text packs, font packs, metadata and static modules |
| `yarn generate:packs` | Rebuild page chunks from a pack's `pages.json` |
| `yarn generate:font-packs` | Rebuild font manifests and coverage |
| `yarn generate:metadata` | Write `surahs.json` from printed headers and pack index |
| `yarn generate:static` | Regenerate static font and data URL modules |
| `yarn build` | Build the package |
| `yarn test` | Run tests |
| `yarn lint` | Lint source |
| `yarn check:docs-links` | Check relative links and images in README and docs |

## Development

```bash
yarn install
yarn generate:all
yarn build

yarn playground:setup
yarn playground:react   # React playground
yarn playground:web     # Web Component playground
yarn playground:rn      # Expo React Native playground
```

The React and Web playgrounds expose the aligned API in their existing toolbars:
`ahkam`, surah-name face, vertical padding, fit-scale override with
measured-scale readout, controlled word selection, custom background, long
press, **verse range highlighting**, and **memorisation masking** (`hidden`,
`maskStyle`, `hideAyahMarkers`, and tap-to-peek `revealedWords`). The Expo
playground wires controlled `selectedWordId` to its tafsir sheet, exposes
range highlight and memorisation controls in Settings, and prefetches
neighbouring pages.

The README hero at `docs/assets/readme-hero.png` is composed from real Mubin screenshots in `docs/assets/readme-hero.html`; regenerate it with headless Chrome:

```bash
chrome --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
  --window-size=1280,640 --screenshot=docs/assets/readme-hero.png \
  file:///$(pwd)/docs/assets/readme-hero.html
```

---

## Porting to other frameworks

`open-quran-view` is data-first and specification-first. The page packs, font packs and metadata are framework-agnostic files, so a Flutter, Swift, Kotlin or Vue view can read the same data:

1. **Read the specification** — [Data Structure Reference](docs/architecture/data-structure.md) covers coordinate mapping, word elements, line structure and metadata.
2. **Load the fonts** — each edition uses one King Fahd face plus the shared ayah-marker face and a surah-name face; no per-page fonts.
3. **Map coordinates and taps** — draw lines and words from the page chunks and hit-test word boxes; see [Package layout](docs/architecture/package-layout.md) for the registry.

If you build an adapter, wrapper or port for another framework, submit a PR so it can be linked as a community-supported view.

---

## License and attribution

The code is licensed under the [MIT License](LICENSE). Quran text, fonts and ornaments keep their upstream terms — see [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) and [Data sources](docs/data-sources.md).

Jazakum Allahu Khairan.
