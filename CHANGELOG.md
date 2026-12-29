# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Conventional Commits](https://conventionalcommits.org/).


## [1.3.0-rc.0] - 2026-12-29

### Added

- **Verse range highlighting across all three views.** Added optional
  `highlightedVerseRange` (`VerseRange` or `"page"`) and `rangeHighlightColor`
  props to React and React Native (matching `highlighted-verse-range` /
  `range-highlight-color` attributes and `verseRangeHighlight` /
  `rangeHighlightColorOverride` properties on Web Component). Range backdrops
  render underneath `highlightedVerse` and `highlightedWords` without breaking
  backwards compatibility.
- **Layout-preserving memorisation masking across all three views.** Added
  optional `hidden` (Web: `hidden-range`), `revealedWords`, `revealedVerses`,
  `maskStyle` (`"blank" | "underline" | "blur"`), `hideAyahMarkers`, and
  `hideHeaders` controls. Hidden words keep their exact measured box dimensions
  and remain interactive so host apps can implement tap-to-peek and progressive
  reveal.
- **Shared core helpers.** Added `compareVerseRef`, `isVerseInRange`,
  `findWordRuns`, `findVerseRangeRuns`, `isWordHidden`, and `isHeaderHidden`
  (with `VerseRange`, `VerseRangeHighlight`, `MaskStyle`, `HiddenTarget`,
  `HiddenInput`, and `HiddenOptions` types) to `open-quran-view/core` and
  `open-quran-view/view/rn`.
- **Two-stage GitHub Actions CI pipeline.** Added `.github/workflows/ci.yml`
  using `actions/checkout@v7` and `actions/setup-node@v7` (Stage 1: build,
  tests, docs links, publish gate; Stage 2: lint, chunk provenance check, and
  React/Web/RN playground checks) plus a live CI status badge in `README.md`.
- **Playground demos.** Added range highlight and memorisation tap-to-peek
  controls across `playground/vite-react`, `playground/vite-typescript`, and
  `playground/rn-expo`.

### Fixed

- **React Native `WordRow` ESLint `react-hooks/refs` errors.** Replaced
  render-time ref reads/writes with `layoutState` so `yarn lint` passes with
  0 errors and 0 warnings.
- **React 18/19 JSX return-type compatibility.** Changed `OpenQuranView` to a
  function declaration returning `React.JSX.Element`, fixing `tsc -b` in React
  18 consumers such as `playground/vite-react`.
- **Clean Linux CI test resolution.** Added Vitest stubs for `expo-asset` and
  `expo-file-system` in `vitest.config.ts` and converted local asset paths to
  `file://` URLs in `src/core/data-loader.rn.test.ts` so POSIX paths are not
  routed to `fetch`.

### Changed

- **Package identity & presentation.** Updated `package.json` description and
  keywords, `docs/index.md`, `README.md` (badges, structure, streamlined
  screenshots, tap-to-peek snippet, removed stale `yarn prepare` row), and
  regenerated `docs/assets/readme-hero.png` around **Offline-first ·
  Multi-riwaya · Multi-platform**.

### Documentation

- Updated `docs/api/core.md`, `docs/api/views.md`, and
  `docs/guides/ahkam-and-layers.md` with the new range highlight and
  memorisation APIs, layer order, and tap-to-peek example.


## [1.2.0] - 2026-12-24

### Added

- **Cross-view API parity for React and Web.** `OpenQuranView` and
  `<open-quran-view>` now support controlled word selection
  (`selectedWordId` / `selected-word-id`), DOM long press
  (`onWordLongPress` / `wordLongPress`), an `ahkam` toggle, and full
  `WordClickedData` payloads (including bismillah words on Web).
- **Shared sizing and geometry controls.** React and Web gain
  `verticalPadding` / `vertical-padding`, `backgroundColor` /
  `background-color`, `fitScaleOverride` / `fit-scale-override`, and
  measured-scale reporting (`onFitScale` / the `fitScale` event). Web also
  adds `surah-name-font` for fallback headers, keyboard/ARIA word activation,
  Arrow-key page navigation, and exports `OpenQuranViewElement`. All views
  export `prefetchPage`, and React/Web render cached pages without a loading
  flash.
- **Shared core helpers.** Added `matchesWordLocation`,
  `isWordHighlighted`, `findVerseRuns`, `unionRect`,
  `BASE_FONT_SIZE_DIVISOR`, `baseFontSizeForLineHeight`,
  `scaleFromLineWidths`, `getCachedPage`, and a DOM long-press detector.
  Existing `wordSegments` / `rnWordSegments` output and RN fit-scale output
  stay unchanged.

### Fixed

- **React Native internal selection without callbacks.** A pressed or
  long-pressed word now updates the internal selection even when
  `onWordPress` / `onWordLongPress` are omitted.
- **Long-press cancellation on DOM pointer events.** Pointer coordinates are
  copied from the event instead of spread, so movement cancels the 500 ms
  timer correctly.
- **Word highlight matching.** React and Web now match `highlightedWords` by
  `id` when present, falling back to `{ surah, verse, position }`, matching
  RN.
- **Web `wordClick` payload.** Now carries the full `WordClickedData`;
  `ahkam="false"` draws ink only.
- **React page overflow on tightly fitted pages.** Canvas text measurement now
  uses the same shared 1.42 base size as painting, so pages such as page 4 no
  longer overflow their line boxes.
- **Surah header ink in dark theme.** React and Web ornament and fallback
  headers now draw the surah name in white on dark themes.

### Changed

- **Shared base font size.** React and Web derive word size from the line
  height with the shared 1.42 divisor (RN unchanged), using the existing
  platform fit-scale measurement.
- **Docs aligned with shipped behavior.** Updated the views API reference and
  architecture/guides for all-nine bundled editions, correct package names and
  subpaths, event payloads, capability matrix, and bundle sizes.


## [1.1.0-rc.3] - 2026-12-24

### Added

- **Controlled word selection on React Native.** `OpenQuranViewRN` accepts an
  optional `selectedWordId` prop. When provided (including `null` to clear),
  the host owns the highlighted word id: word presses still emit
  `onWordPress` / `onWordLongPress` but no longer update the highlight.
  Omitting the prop keeps the existing internal selection behavior.


## [1.1.0-rc.2] - 2026-12-23

### Added

- **RN `prefetchPage(layout, page)` helper.** Exported from
  `open-quran-view/view/rn` to warm the RN view's page cache and pack archive
  directly. Also exported synchronous `getCachedPageFromJson` from the RN loader
  and test cache reset helpers (`clearReadyFontsCache`, `clearFitScaleCache`).

### Fixed

- **Web and HTTP(S) `pack.zip` loading on React Native Web.** `readAssetBytes`
  now uses `fetch()` on `Platform.OS === "web"` and for `http://`, `https://`,
  and root-relative `/` URIs instead of calling `expo-file-system`'s `File`
  class, with explicit HTTP error checks.
- **Contiguous verse highlighting on centered and justified lines.**
  `LineContent` wraps consecutive highlighted words and separating spaces inside
  one background `Text`; `WordRow` tracks word frames while interactive and
  paints merged absolute backdrop spans across flex gaps (falling back to
  per-word tint only until a word's initial `onLayout` resolves).

### Changed

- **Synchronous page, global-font, and `fitScale` caching on React Native.**
  `usePageData` reads `pageCache` synchronously, `useFonts` caches loaded font
  keys without `page` for global-font layouts, `MeasureLines` lowers
  `FALLBACK_MS` to `300` ms and reports `(scale, isComplete)`, and
  `OpenQuranViewRN` caches complete `fitScale` values keyed by
  `(layout, page, variant, baseFontSize, containerWidth)` without poisoning the
  cache on partial fallback measurements.


## [1.1.0-rc.1] - 2026-12-22

### Added

- **All 9 riwayat bundled for Web and React Native.** Enabled Qalun, Duri, Susi,
  Shubah, and Bazzi alongside Hafs and Warsh (`platforms: { web: true, rn: true }`)
  with full bundled text and font packs.
- **Compressed per-page `pack.zip` archives and zero-dependency ZIP/DEFLATE reader.**
  Added `scripts/build-pack-archives.ts` and `src/core/zip-reader.ts` to package
  every text pack (including Hafs and Warsh) as one per-page DEFLATE archive
  (~1.2 MB each) with on-demand single-page extraction on Web and React Native
  (using `expo-asset` and `expo-file-system`, with `.zip` supported by Metro's
  default `assetExts`).
- **SHA-256 font deduplication across packs.** Shared OFL fonts (Noto Naskh Arabic,
  Scheherazade New, Amiri) now ship once in `dist/data/packs/fonts/`, saving ~4.5 MB
  while keeping every riwaya's full font variant list available.
- **RN surah-header ornaments for Qalun, Duri, Susi, and Shubah.** Added rasterised
  surah-header ornament assets to `src/view/rn/ornaments/surah-header-assets.ts`
  and enabled all 9 editions in the Expo RN playground.

### Changed

- **Peer dependencies.** Added `expo-asset` (`>=10.0.0`) and `expo-file-system`
  (`>=18.0.0`) to `peerDependencies` for React Native compressed pack loading.
- **`getPackIndexFromJson` is now async** (`Promise<PackIndex | null>`) to read
  `index.json` lazily from `pack.zip` on React Native.


## [1.0.0-rc.9] - 2026-12-22

### Added

- **Shared ahkam palette constants (`AHKAM_PALETTE`).** Added reusable semantic
  hex constants in `src/core/ahkam-palette.ts` for ahkam colour roles across
  riwayat, preserving existing Hafs colours for backward compatibility.
- **Per-riwaya ahkam colour classes and JSON export.** Added
  `AhkamColorClass`, `HAFS_AHKAM_CLASSES` (8 classes), `WARSH_AHKAM_CLASSES`
  (9 classes matching `ahkamPrecedence`, excluding `ishmam`),
  `AHKAM_COLOR_CLASSES`, `getAhkamRuleColors(riwaya)`, `layoutHasAhkam(layoutId)`,
  and `getAhkamClassesForLayout(layoutId)`, exported from `open-quran-view/core`
  and `open-quran-view/view/rn`, plus static `open-quran-view/ahkam.json`.
- **Documentation and tests.** Updated `README.md`, `docs/api/views.md`, and
  `docs/guides/ahkam-and-layers.md`, and added `src/core/ahkam-classes.test.ts`.

### Fixed

- **Warsh `madd` colour split.** Derived `TAJWEED_COLORS` and
  `WARSH_AHKAM_GROUPS` from the per-riwaya definitions and resolved Warsh calls
  (when `precedence` is passed) through `getAhkamRuleColors("warsh")`, unifying
  all 10 Warsh madd rules under `AHKAM_PALETTE.madd` without changing Hafs.


## [1.0.0-rc.8] - 2026-12-22

### Fixed

- **Android Quran words are no longer clipped vertically.** Removed the `0.2 em`
  `paddingVertical` (`INK_PADDING_EM`) that pushed baselines down and sliced off
  the bottom half of justified words and bottom dots/kasras on Page 1. Disabled
  Android font padding on `WordRun` (`includeFontPadding: false`) and set
  `overflow: "visible"` on `WordRow`.
- **Surah-header pages size glyphs from the actual text row height.** Restored
  `textLineHeight` in `OpenQuranViewRN` `baseFontSize` so multi-surah pages keep
  glyphs fitted to their compressed row slots.
- **Tight centred lines no longer truncate with an ellipsis on Android.** Widened
  the `scaleFromLineWidths` horizontal fit safety factor from `0.99` to `0.96`
  so lines like Al-Masad line 1 on page 603 keep their final ayah marker visible.
- **Surah ornament banners use natural proportions and wider text lines.** Lowered
  `HEADER_LINE_HEIGHT_MULTIPLIER` from `1.8` to `1.35` and tightened horizontal
  page padding from `0.08` to `0.065` per side.


## [1.0.0-rc.7] - 2026-12-21

### Fixed

- **Surah headers follow the page theme.** The ornament slot no longer paints
  a cream panel over the transparent SVG; the surah-name ink uses the dark-page
  or light-page colour, and `Line` forwards the page theme to `SurahHeader`.
- **Android surah names are centred optically.** `SurahHeader` centres the
  line box explicitly, drops Android font padding, and shifts each face/surah
  name by its measured glyph-ink offset so QUL, V2 and V4 sit centred in the
  ornament slot.
- **QUL headers load their Al-Fatiha fallback.** `loadSurahNameFont("qul")`
  now loads the default v4 face alongside QUL, so surah 1 never falls back to
  an unloaded family.
- **Pages with surah ornaments no longer draw smaller text.** `OpenQuranViewRN`
  sized the font from the first text line's height. A page with surah headers
  gives each header 1.8 lines and scales every line down to fit, so page 604
  (three headers) drew its text about 14% smaller than a plain page. The base
  font size now comes from the unscaled page line height.
- **Tall letters and marks are no longer cut at the line edges.** Android
  clips glyph ink at the Text view's own bounds, and the Quran faces draw
  descenders (lam, jim, ha, kha) and marks near or past the font's ascent and
  descent. Every text run now carries a vertical margin of 0.2 em, so the view
  is taller than the font box.


## [1.0.0-rc.5] - 2026-12-16

### Added

- **Shared fit scale props on `OpenQuranViewRN`.** `fitScaleOverride` lets
  hosts render two spread pages at the same text height, and `onFitScale`
  reports each page's measured scale before any override is applied.

### Fixed

- **React Native pages fill their height like mobile.** Line positions and
  heights stay at the full page height instead of being scaled down with the
  glyph size. The base font size now uses the actual text-line height, so pages
  with surah headers no longer shrink or clip their glyphs, and body lines can
  paint outside their line box without clipping. The minimum fit scale is
  lowered from 0.5 to 0.2 for wide or tall pages.


## [1.0.0-rc.4] - 2026-12-14

### Added

- **Per-letter ahkam colours in React Native.** `OpenQuranViewRN` now draws
  each tajweed rule on its exact letters like the React and web views. A new
  `rnWordSegments` helper keeps combining marks and lam-alif ligatures intact
  and inserts U+200D (ZWJ) at joining run boundaries, so nested `Text` spans
  keep their Arabic shaping on Android. `wordSegments` is unchanged for other
  views; `wordAhkamColor` stays exported for whole-word hosts.
- **Ahkam colours toggle in the RN playground.** The settings screen can turn
  the per-letter ahkam layer on or off, persisted between sessions.

### Fixed

- **React Native per-letter ahkam keeps Arabic joins.** Previously React
  Native painted a whole word with one dominant rule colour because nested
  styled runs broke cursive joins; the new joined runs render per-letter
  colours without fragmenting words.


## [1.0.0-rc.3] - 2026-12-14

### Added

- **`onWordLongPress` callback in React Native (`OpenQuranViewRN`).** Words now support long-press callbacks threaded through `Page`, `Line`, `LineContent`, `WordRow`, and `WordRun`. `onPress` and `onLongPress` handlers are attached only when their corresponding prop is supplied, allowing host single-tap gestures to bubble cleanly when only `onWordLongPress` is wired.
- **Exact multi-line audio word highlight matching (`WordLocation.id` + `getWordIdForAyahPosition`).** Added optional `id?: number` to `WordLocation` so `WordRun` can match `highlightedWords` by pack-unique word id across multi-line and multi-page ayahs, along with `getWordIdForAyahPosition(surah, verse, ayahWordPosition, layout)` exported from `open-quran-view/view/rn`.


## [1.0.0-rc.2] - 2026-12-14

### Changed

- **React Native draws the ahkam editions in ink.** Per-letter tajweed colour
  needs nested styled runs, and Android shapes each styled run on its own, so
  every word fragmented at a colour boundary (verified on page 1). The RN view
  now draws the pack's text uncoloured; the React and web views keep per-letter
  colours. `wordAhkamColor` stays exported for hosts that want the dominant
  rule per word.
- **React Native can fill the host box.** `ratio={false}` now means "no
  dimension derivation" (page = container on both axes), matching the React
  view, and the RN playground uses it, so the sheet no longer keeps the printed
  0.7 ratio and its letterbox bands. The RN view also builds its layout with
  `reserveNavBar: false`: it draws its footer outside the page, so the text
  gets the web view's 80 px in-page nav reservation back and reaches the 5 %
  bottom margin. Centred pages (1, 602-604) still centre their body, so they
  keep their printed empty space.
- **Warsh now ships the rebuilt King Fahd edition (Warsh 3.0).** Both Warsh
  layouts keep their ids and their ahkam/no-ahkam split, but carry the V30 text
  and face: a redrawn typeface and a standard-Unicode encoding (Arabic
  Extended-B alefs, open tanwin, rounded high stops). The 50,083 QUD ahkam
  ranges were moved onto the new characters by base-letter alignment, so no
  rule was lost; the V21 packs and face are removed. Copy and search now return
  the V30 characters, and word keys shift by one in 27:20 and 36:21, the two
  ayat the edition splits. See `docs/architecture/warsh-v30.md`.

### Fixed

- **A tap on the second line of an ayah highlights the tapped word.** The RN
  view matched `highlightedWords` on a continuous index of its own while the
  tap payload carried the pack's `Word.position`, which restarts on every line,
  so the highlight landed on the ayah's first word instead. RN now matches the
  pack position, the key the React and web views use. The helper that guessed
  the continuous index is gone: one page cannot know how many words came before
  it.
- **Ayah markers in React Native carry no blank padding.** The marker face
  draws plain numerals, and the U+FD3E/U+FD3F parentheses wrapped around every
  verse number are empty glyphs in it, so each marker reserved about one em of
  blank space. The marker also keeps the ink colour under ahkam.

- **React Native body lines justify to the page column.** Each body line now
  draws its words as separate runs in a reversed row and spreads the leftover
  space between them, so the text reaches both 8% margins like a printed page
  instead of ending ragged. The fit pass measures the same row (the glyph sum,
  with no inter-word spaces), so it no longer over-shrinks the page by the
  width of those spaces. Centred pages (1, 602-604) and bismillah lines keep
  their natural width.
- **Page text no longer clips at line ends or under ayah markers.** The word
  rows used to shrink below their own text because every word carried 4px of
  side padding and no minimum width; the nowrap glyphs then painted under the
  next marker or past the line edge. Each page now measures its shaped text
  once per font and applies a single fit scale, keeps words at their content
  minimum, and gives ayah markers a fixed width. Verified on every selectable
  face with no clipped words or marker overlaps.
- **Pages 1 and 2 centre their text below the surah header.** The shared
  layout calculator pins the leading header and ornament at the top and
  centres the remaining lines in both Hafs and Warsh, whether or not the pack
  carries `isVerticallyCentered`.
- **Surah names keep their bottom padding.** The ornament label now measures
  each name's glyph ink and centres it in the slot, so a raa or other
  descender no longer sits on the frame. Applied to the React and web views.
- **The Tanzil edition no longer paints U+06DF as a disc.** KFGQPC Hafs V3
  maps the Tanzil silent-letter mark `U+06DF` to a placeholder outline (a
  dotted circle with a filled dot), so words such as `أُو۟لَٰٓئِكَ` on page 2
  showed a large inline dot and an extra gap. `hafs-tanzil-unicode` now
  selects the `scheherazade-new` face; `hafs-madani-unicode` keeps KFGQPC,
  which draws its DOCX characters correctly. The coverage gate only checked
  the cmap, which is why the placeholder passed 75/75.
- **Ahkam words keep their Arabic shaping.** The coloured runs were rendered
  inside a flex container, and each flex item is a separate shaping context,
  so a word split by ahkam ranges came out as disconnected glyphs with wrong
  widths (the collisions seen on `hafs-tanzil-unicode` and
  `warsh-azraq-qud-unicode`). Runs now flow inline in the React view and the
  web component; a regression test pins it.
- **Ayah markers no longer add horizontal space.** The 8px side margins are
  gone; the ornament carries its own breathing room.
- **Hafs surah headers were all labelled Al-Fatiha.** The pack builder counted
  headers per page instead of per book, so every header that opened a page got
  surah number 1. The parser now records the surah a header opens, and all 114
  headers in both Hafs packs are relabelled.
- **Warsh drew Al-Fatiha's opening as its basmala.** The view guessed the
  basmala from 1:1, but Warsh 1:1 is "الحمد لله". Every pack now ships
  `bismillah.json`; the Warsh builders take the printed basmala from the
  mushaf, so page 2 shows "بِسْمِ اِ۬للَّهِ …" under the Baqarah header instead
  of Fatiha text.

### Added

- **Choose the text face in the component.** `fontVariant` on the React and RN
  views and `font-variant` on the web component select one of the four faces
  the layout's pack ships (`kfgqpc-hafs-v30`, `amiri`, `scheherazade-new`,
  `noto-naskh-arabic`). Omit it to keep the layout's own choice; an unknown id
  falls back to that choice. `listFontVariants(layout)` and
  `defaultFontVariant(layout)` feed a picker without a fetch, and the React
  playground now has a face selector.
- **Printed-mushaf ornaments.** Ayah markers and surah headers are now SVG
  tracings from [quran-ws/quran-assets](https://github.com/quran-ws/quran-assets)
  (eight styles, vendored at a pinned commit). `ornamentStyle` / the
  `ornament-style` attribute pick a set (`auto` matches the layout, `none`
  falls back to text), and `listOrnamentStyles()` feeds a picker.
- **Locale-aware ayah numbers.** `numberingSystem` / `numbering-system`
  (`auto` by default) formats the number through `Intl.NumberFormat`, so the
  digits follow the reader's system locale.

## [0.8.0] - 2026-12-10

### Breaking

- **The Quran Foundation API is gone.** No endpoint, credential, QF text pack
  or QCF page font remains in the package, its build scripts or its
  documentation. Nothing is fetched at build or run time to obtain text.
- **`LAYOUT_IDS` is now four King Fahd editions.** A consumer pinning a removed
  id gets `Unknown mushaf layout` from `requireLayout`, naming the known ids.

  | Removed | Replacement |
  | --- | --- |
  | `hafs-v2`, `hafs-v4` | `hafs-madani-unicode` (printed page) or `hafs-tanzil-unicode` (Tanzil text + ahkam) |
  | `hafs-unicode` | `hafs-tanzil-unicode` |
  | `hafs-uthmani`, `hafs-uthmani-604` | `hafs-tanzil-unicode` |
  | `hafs-madani-604-unicode` | `hafs-madani-unicode` or `hafs-tanzil-unicode` |
  | `warsh-azraq-unicode` | `warsh-azraq-qud-unicode` (ahkam) or `warsh-azraq-madani-unicode` (print) |

- **No per-page fonts.** Every layout draws real Unicode text with one face
  (`hafs-text` or `warsh-text`) plus the `ayah-quran-2` marker face. The
  QCF v2/v4 page packs, the QCF font downloads and the WOFF2 conversion script
  are removed.
- **The `tajweed` prop is gone.** Colour is data: `word.tajweed` ranges are
  projected into the text pack, and Warsh colour follows
  `layout.ahkamPrecedence` (`taqlil > hamz > lam_raa > qalqalah > iqlab >
  ikhfa > idgham > ghunnah > madd`).
- **Metadata is local.** `surahs.json` is built from the 114 printed DOCX
  headers and the pack index, with `provenance.json`; `juz.json` is a
  committed table. `@quranjs/api` and the `.env` pair are removed.

### Added

- Four layouts: `hafs-tanzil-unicode`, `hafs-madani-unicode`,
  `warsh-azraq-qud-unicode`, `warsh-azraq-madani-unicode`, each with a
  `textEdition` field naming its published text.
- Text packs on the King Fahd grid: `hafs-tanzil-604` (Tanzil + cpfair,
  70,085 exact ahkam ranges), `hafs-madani-print-604` (printed text),
  `warsh-qud-604` (QUD, 50,083 ranges) and
  `warsh-madani-print-604`.
- Font packs: `hafs-text` (KFGQPC Hafs V30 default, Amiri, Scheherazade New,
  Noto Naskh Arabic; 75/75 codepoints), `warsh-text` (KFGQPC Warsh V21
  default plus the same OFL faces; 67/67) and `ayah-quran-2`.
- `scripts/kfgqpc-docx.ts` — one DOCX parser for both riwayat.
- `scripts/build-metadata.ts` and `src/data/metadata/provenance.json`.
- `src/core/no-qf.test.ts` — a gate that fails if a QF endpoint, credential or
  field name returns to `src`, `scripts` or the shipped docs.

### Changed

- `loadPage` serves King Fahd chunks; `loadPages`, `loadAllPages`,
  `getPackBaseUrl`/`getPagesUrl`, `setDataIntegrity` and `setDataBaseUrl`
  keep their contracts.
- Default layout for every view and loader is `hafs-tanzil-unicode`.
- Grid totals are now 9,046 line records per riwaya (the King Fahd print),
  with 8,820 Hafs text lines and 8,819 Warsh.

### Licence notes

- KFGQPC faces ship unmodified; the EULA forbids conversion, subsetting and
  sale, so there is no WOFF2.
- cpfair ahkam are CC BY 4.0 (declared in its README). The QUD repository is
  MIT for its normalised corpus; the upstream King Fahd source has no recorded
  licence, and all four packs ship by project decision 2026-12-11. The
  ayah-marker font's name table asserts all rights reserved. See
  `THIRD-PARTY-NOTICES.md`.

## [0.7.0] - 2026-XX-XX

### Added

- **`open-quran-view/view/rn`** — new React Native entry point exporting `OpenQuranViewRN`. QCF v2/v4 font-based Mushaf renderer for Expo (and bare RN via `expo prebuild`). Per-page fonts are lazy-loaded at runtime via `Font.loadAsync` (expo-font); only pages the user navigates to ship in the binary.
- **`tajweed` prop** (web component `tajweed` attribute) colours each letter on `hafs-unicode` by its cpfair tajweed rule: eighteen rules, each with a light and a dark value. It has no effect on `hafs-v2` (one development-mode warning) or `hafs-v4` (its COLRv1 fonts already paint the same colours).
- **`src/data/tajweed/tajweed.json`**, generated by `scripts/build-tajweed.ts` (`yarn generate:tajweed`) from the pinned Tanzil text and cpfair annotations.
- **Layout registry** (`src/registry/`) — every mushaf is a descriptor (riwaya, tariq, encoding, print, ayah space, page count, pack, fonts, tajweed profile, platforms). `MushafLayout` is derived from it, so adding a layout is a compile-time event. New helpers: `getLayout`, `listLayouts`, `getLayoutPageCount`, `isTextLayout`, `usesGlobalFont`, `getTextFontFamily`, `hasTajweedData`.
- **Per-page data packs** — `pages.json` is gone. Each layout ships `manifest.json`, `index.json` and `pages/NNN.json` (`scripts/build-page-chunks.ts`, `yarn generate:packs`). First paint fetches one page instead of 22 MB, and verse lookup reads the index instead of scanning the mushaf.
- **Pack integrity and delivery** — `setDataIntegrity("off" | "warn" | "strict")` verifies SHA-256 against the manifest when WebCrypto is available; `setDataBaseUrl(url)` serves packs from a self-hosted mirror or a commit-pinned CDN.

### Changed

- `loadPages(layout)` without a page number now loads the pack with bounded concurrency; `loadPage` is the single-page path. `getPageForVerse` and `getNavigation` no longer load all 604 pages.
- `getPagesUrl(layout)` returns the pack root (it used to return a `pages.json` URL). `getPackBaseUrl` is the new name.
- `getNavigation` takes surah page spans and the page count from the layout's own pack, falling back to shared metadata only when a pack has no index.

### Notes

- Existing `view` and `view/web` exports are unchanged.
- New RN code lives under `src/view/rn/`, `src/core/font-loader.rn.ts`, `src/core/data-loader.rn.ts`, `src/core/index.rn.ts`, `src/core/static/{fonts,data}.rn.ts`.
- The per-page QCF fonts this release shipped were removed in 0.8.0 with the rest of the QF chain; every layout now draws one face for the whole mushaf.
- The three always-loaded fonts — DigitalKhatt (`.otf`), AyatQuran (`.ttf`), SurahName (`.ttf`) — are registered in the consumer's `app.json` via the `expo-font` plugin. No `QCF_BSML.ttf` — the bismillah is rendered with page 1's font, loaded at runtime via `loadBismillahFont`.
- The surah-name v4 font is downloaded from the QUL CDN at `https://static-cdn.tarteel.ai/qul/fonts/surah-names/v4/surah-name-v4.ttf`. License is not explicitly cited on the QUL page; a NOTICE file is tracked as a follow-up.
- New peer deps: `expo-font >=12.0.0`, `react-native >=0.74`. Existing peer: `react >=18`.
- New test dev deps: `react`, `react-dom`, `@testing-library/dom`, `expo-font`, `react-native` (so the dts build and Vitest can resolve them).
- A `react-native` stub at `src/test/react-native-stub.ts` is aliased in `vitest.config.ts` so component tests don't try to parse the real package's Flow type files.
- The static `*.rn.ts` modules are externalized in `tsup.config.ts` via a regex (`/static/(fonts|data).rn/`) so their `() => require(...)` thunks are not inlined into `dist/view/rn/index.js`. Metro resolves them in the consumer's app at runtime.

### Fixed

- Regenerated all three Hafs layouts: the committed data was missing 305 words across 56 ayahs and 56 ayah markers.
- `hafs-v4` is now generated from mushaf 1, keeping its page data byte-identical to `hafs-v2`.
- `hafs-unicode` now assigns words to the same lines as the V2 and V4 layouts.

### Docs

- Added `docs/guides/data-provenance.md` with upstream revisions, file hashes and verification results.
- Documented the `tajweed` prop and attribute, the generated file and its transfer limits.
- Added `docs/architecture/package-layout.md` (facets, layout ids, descriptor, pack/manifest contract, loader behaviour, delivery, add-a-layout checklist) and the generated `docs/data-sources.md`.
- Added `LICENSE` (MIT) and `THIRD-PARTY-NOTICES.md` recording the licence status of every bundled layer, including the unverified ones.

## [0.6.1] - 2026-11-06

### Fixed

- **React**: Container sizing now uses observed width/height, so `ratio` and `fit` stay correct on resize and when neither `width` nor `height` is provided
- **Web Component**: Fixed QCF font race condition where page navigation could render glyph placeholders instead of proper Arabic text
- **Web Component**: Added `loadFontForPage()` method to ensure fonts are loaded before rendering on page change
- **Web Component**: Fixed verse end markers in hafs-unicode layout rendering as raw glyphs (like ﴾6﴿) instead of proper Arabic-Indic numerals

### Docs

- Added a guide for porting the viewer to other frameworks

## [0.5.0] - 2026-05-22

### Features

- Add `ratio` prop (boolean | number, default `true`)
  - `true`: Uses mushaf ratio (0.7) to derive missing dimension
  - `false`: Fills container dimensions without ratio derivation
  - number: Custom ratio value (e.g., `0.8`)
- Add `fit` prop (`"width" | "height"`, default `"width"`)
  - `"width"`: Fill container width, derive height
  - `"height"`: Fill container height, derive width
  - Only applies when neither `width` nor `height` is provided

### Refactored

- Font size calculation now uses `min(fontSizeFromHeight, fontSizeFromWidth)` to prevent text overflow when dimensions don't match 0.7 ratio

### Fixed

- Resolved text overflow issue when providing custom width/height that violates the default 0.7 ratio

### Docs

- Updated API documentation with `ratio` and `fit` props
- Added Prop Validation Warnings section
- Added Font Size Calculation explanation
- Updated web component documentation with new attributes

## [0.4.7] - 2026-04-29

### Refactored

- Update width and height calculation

## [0.4.6] - 2026-04-26

### Features

- Add a new prop to handle navigations show hide

### Refactored

- Fixing word highlight
- Debuging word highlighting

### Fixed

- Fix word highlight overwritten by aya highlight

## [0.4.1] - 2026-04-25

### Changed

- Improved verse highlighting with precise segment shapes
- Added absolute-positioned highlight layer to bridge word gaps in justified text
- Ported precise highlighting logic to both React and Web Component views
- Fixed highlight selection to perfectly match ayah bounds even when starting or ending mid-line

## [0.4.0] - 2026-04-25

### Added

- Word-level highlighting (`highlightedWords`) for both React and Web Component views
- Verse-level background highlighting (`highlightedVerse`)
- Customizable highlight colors for words and verses
- Optimized `applyHighlights()` method for Web Component to enable real-time updates (e.g., audio sync)
- Comprehensive usage examples for audio synchronization and search results

## [0.3.0] - 2026-04-25

### Added

- Fullscreen mode for immersive Quran reading experience
  - Fullscreen toggle button in navigation controls with expand/collapse icons
  - Keyboard shortcut: press `F` to toggle fullscreen
  - Auto-hide navigation controls after 3 seconds of inactivity in fullscreen
  - Show controls on mouse move with smooth fade animation
  - Arrow key navigation (← → for prev/next page)
- Word and verse tafseer (explanation) display on word click
- Script to scrape Quran word-level tafseer and align it with pages.json

### Changed

- Migrated from pnpm to yarn package manager
- Added axios, cheerio and @types/cheerio dependencies for data scraping

### Removed

- Removed pnpm lock file in favor of yarn.lock

## [0.2.1] - 2026-02-04

### Added

- Screenshots for Hafs Unicode Digital Khatt and Hafs V2 Tajweed mushaf styles
- Comprehensive documentation structure with guides for API integration, data generation, and font loading
- New architecture documentation: Open Quran View Journey, Static Assets
- Mushaf comparison guide comparing different Quran editions (Hafs V2 Tajweed, Hafs Unicode Digital Khatt, Indo/Pak)
- New architecture article: "Open Quran View Journey" documenting the full story from local files to Quran Foundation API
- Development infrastructure documentation (PNPM workspace, TypeScript, Tsup, Vitest, playgrounds)
- Web Component TypeScript example in README
- Playground commands: `playground:setup`, `playground:react`, `playground:web`

### Changed

- Restructured documentation from artifacts/ to docs/guides/ and docs/architecture/
- Updated README with screenshots, preview links, and improved documentation references
- Renamed script function to `transformPageData` for improved clarity
- Clarified Hafs narration description in architecture documentation
- Updated README with Web Component TypeScript example
- Added playground commands to Development section

## [0.2.0] - 2026-02-04

### Added

- Static asset generation scripts (`generate-static-fonts.ts`, `generate-static-data.ts`)
- Static file URL generation for fonts and metadata
- `prepare` lifecycle for automatic asset generation
- Documentation for Quran Foundation API integration
- Data generation guide with complete pipeline documentation
- Static assets architecture documentation

### Fixed

- Font loading issues by including static files in build output
- Vite configuration for font MIME types and headers

### Changed

- Build workflow to include `core/static` directory in distribution
- Updated documentation to reference Quran Foundation API instead of QUL
- Removed all QUL (Quranic Universal Library) references from docs and README

## [0.1.0] - 2026-01-XX

Initial release.
