# Core Module API

> Complete reference for every export of `open-quran-view/core` and the
> `open-quran-view/ahkam.json` static dataset.

```ts
import {
  getLayout,
  listFontVariants,
  loadPage,
  wordSegments,
  createLayoutCalculator,
} from "open-quran-view/core";
```

`open-quran-view/core` is the browser-safe shared barrel: layout registry,
page and metadata loaders, pack URL helpers, font loaders, layout geometry, fit
math, lookup helpers, word matching, ahkam segments and shared types. React
Native-specific helpers (bundled `pack.zip` loaders, RN word segments, RN
lookup) live on `open-quran-view/view/rn` and are documented in the
[Views Module API](views.md#react-native-view).

Only the package subpaths listed in `package.json#exports` are public:
`open-quran-view/view`, `open-quran-view/view/react`, `open-quran-view/view/web`,
`open-quran-view/view/rn`, `open-quran-view/core` and `open-quran-view/ahkam.json`.

## Layouts and registry

| Export | Signature | Description |
|--------|-----------|-------------|
| `LAYOUT_IDS` | `readonly LayoutId[]` | All nine layout ids in registry order. |
| `LAYOUTS` | `Record<LayoutId, LayoutDescriptor>` | Descriptor table keyed by layout id. |
| `ORNAMENT_STYLES` | `readonly { id; label; riwaya }[]` | Vendored ornament sets. |
| `isLayoutId` | `(value: string) => value is LayoutId` | Runtime guard for a known id. |
| `listLayouts` | `() => LayoutDescriptor[]` | All descriptors in id order. |
| `getLayout` | `(id: string) => LayoutDescriptor \| undefined` | Lookup without throwing. |
| `requireLayout` | `(id: string) => LayoutDescriptor` | Lookup that throws on an unknown id. |
| `getLayoutPageCount` | `(id: string) => number` | Page count from the descriptor (604 fallback). |
| `isTextLayout` | `(id: string) => boolean` | True when the layout stores real Unicode word text. |
| `usesGlobalFont` | `(id: string) => boolean` | True when one face serves every page. |
| `getTextFontFamily` | `(id: string, requested?: string) => string` | Family for word text; falls back to the layout's own face. |
| `getTextFontStack` | `(id: string, requested?: string) => string` | CSS font stack for word text. |
| `listFontVariants` | `(id: string) => FontVariantOption[]` | Selectable text faces for a layout, without fetching. |
| `defaultFontVariant` | `(id: string) => string \| undefined` | Face id the layout draws with when no `fontVariant` is passed. |
| `getOrnamentStyle` | `(layout: string) => OrnamentStyle \| undefined` | Resolves a layout's `auto` ornament set. |
| `isOrnamentStyle` | `(value: string) => value is OrnamentStyle` | Runtime guard for an ornament style id. |
| `listOrnamentStyles` | `() => readonly { id; label; riwaya }[]` | Ornament styles for a picker. |
| `listSurahNameFonts` | `() => SurahNameFontDescriptor[]` | The three surah-header faces (`v4`, `v2`, `qul`). |
| `resolveSurahName` | `(fontId: string \| undefined, surahNumber: number) => { family: string; code: string }` | Family and ligature code to draw; applies the face's missing-surah fallback. |
| `surahNameCode` | `(fontId: string \| undefined, surahNumber: number) => string` | Code such as `surah002` or `surah-002`. |

Types: `LayoutId`, `MushafLayout` (alias of `LayoutId`), `LayoutDescriptor`,
`PackRef`, `FontRef`, `FontVariantOption`, `OrnamentStyle`, `OrnamentChoice`,
`OrnamentAsset`, `AyahSpace`, `Encoding`, `PrintEdition`, `TajweedStrategy`,
`Tariq`, `SurahNameFontId`.

## Fonts

| Export | Signature | Description |
|--------|-----------|-------------|
| `loadFont` | `(layout: MushafLayout, page: number, variant?: string) => Promise<void>` | Loads the text face (and ayah face for global-font layouts). Cached per family. |
| `loadBismillahFont` | `(layout: MushafLayout) => Promise<void>` | Loads the legacy bismillah face for per-page layouts. |
| `loadSurahNameFont` | `(id?: SurahNameFontId) => Promise<void>` | Loads a surah-header face (`v4` default). |
| `loadAyatMarkerFont` | `(layout?: MushafLayout) => Promise<void>` | Loads the ayah-marker face for a layout. |
| `surahNumberToFontCode` | `(surahNumber: number, id?: SurahNameFontId) => string` | Backwards-compatible surah code helper. |
| `getFontUrl` | `(layout: MushafLayout, page: number) => string` | URL of a per-page text font. |
| `getFontBuffer` | `(layout: MushafLayout, page: number) => Promise<ArrayBuffer>` | Fetches a per-page font as bytes. |
| `getFontFileUrl` | `(packId: string, key: string \| number) => string` | URL for a bundled font variant id or page number. |
| `loadFontPack` | `(ref: PackRef) => Promise<FontPackManifest \| null>` | Loads a font pack manifest (remote fallback). |
| `pickFontVariant` | `(manifest: FontPackManifest, requested?: string) => FontVariant` | Resolves a variant with pack-default fallback. |

Types: `FontPackManifest`, `FontVariant`.

## Data loading and metadata

| Export | Signature | Description |
|--------|-----------|-------------|
| `loadPage` | `(layout: MushafLayout, pageNumber: number) => Promise<Page \| null>` | Loads one page (memoised; validates bounds). |
| `getCachedPage` | `(layout: MushafLayout, pageNumber: number) => Page \| null` | Synchronous cache reader for a previously loaded page. |
| `prefetchPage` | `(layout: MushafLayout, pageNumber: number) => Promise<void>` | Warms the page cache. |
| `loadPages` | `(layout, pageNumber?) => Promise<Page \| Page[] \| null>` | Legacy wrapper: one page, or all pages when omitted. |
| `loadAllPages` | `(layout: MushafLayout, concurrency?: number) => Promise<Page[]>` | Loads every page with bounded concurrency. |
| `loadSurahs` | `() => Promise<Surah[]>` | Loads the 114 surah records. |
| `loadJuzs` | `() => Promise<Juz[]>` | Loads the juz records. |
| `getSurah` | `(id: number) => Promise<Surah \| null>` | One surah by id. |
| `getJuz` | `(id: number) => Promise<Juz \| null>` | One juz by id. |
| `getSurahByPage` | `(pageNumber: number) => Promise<Surah \| null>` | Surah covering a page. |
| `clearCache` | `(layout?: MushafLayout) => void` | Clears page/pack/metadata caches (all layouts when omitted). |

## Packs, integrity and data URLs

| Export | Signature | Description |
|--------|-----------|-------------|
| `setDataBaseUrl` | `(url: string \| null) => void` | Points text and remote font packs at a custom root. |
| `getDataBaseUrl` | `() => string \| null` | Returns the current root override. |
| `setDataIntegrity` | `(mode: DataIntegrity) => void` | `"off"` (default), `"warn"` or `"strict"` SHA-256 verification. |
| `getDataIntegrity` | `() => DataIntegrity` | Current integrity mode. |
| `getTextPackBaseUrl` | `(packId: string) => string` | Base URL of a bundled text pack. |
| `getTextPackId` | `(layout: string) => string` | Text pack id a layout reads. |
| `getTextPackPageCount` | `(layout: string) => number` | Page count used by the loaders. |
| `getPageChunkUrl` | `(layout: string, page: number) => string` | URL for `pages/NNN.json`. |
| `getPackIndexUrl` | `(layout: string) => string` | URL for `index.json`. |
| `getPackManifestUrl` | `(layout: string) => string` | URL for `manifest.json`. |
| `loadPackIndex` | `(layout: string) => Promise<PackIndex \| null>` | Loads/caches the pack index. |
| `loadPackManifest` | `(layout: string) => Promise<PackManifest \| null>` | Loads/caches the pack manifest. |
| `clearPackCache` | `(layout?: string) => void` | Clears pack archive/manifest/index caches. |
| `parsePageResponse` | `(response, layout, pageNumber, root) => Promise<Page>` | Parses and validates a page response. |
| `getPackBaseUrl` | `(layout: string) => string` | Legacy pack-root URL helper. |
| `getPagesUrl` | `(layout: string) => string` | Backwards-compatible alias returning the pack root. |
| `getSurahFrameUrl` | `() => string` | Legacy surah-frame SVG URL. |
| `getAyahMarker` | `(style: string) => OrnamentAsset \| undefined` | Ayah-marker asset for an ornament style id. |
| `getSurahHeader` | `(style: string) => OrnamentAsset \| undefined` | Surah-header asset for an ornament style id. |

Types: `DataIntegrity`, `PackFile`, `PackIndex`, `PackManifest`, `PackSource`,
`PackSurahRange`, `PackTotals`.

## Layout calculation and fitting

| Export | Signature | Description |
|--------|-----------|-------------|
| `createLayoutCalculator` | `(options: LayoutCalculatorOptions) => { calculatePageLayout(page: Page): PageLayout; getMetrics(): PageMetrics }` | Computes line and word geometry from a page record. |
| `BASE_FONT_SIZE_DIVISOR` | `1.42` | Shared line-height divisor used by all three views. |
| `baseFontSizeForLineHeight` | `(lineHeight: number \| null \| undefined, fallback?: number) => number` | `lineHeight / 1.42`, falling back to 24 when absent. |
| `lineFitScale` | `(line: FitLine, options?: FitOptions) => number` | Largest scale that fits one line's width and ink height. |
| `pageFitScale` | `(lines: readonly FitLine[], options?: FitOptions) => number` | Smallest line scale on the page. |
| `scaleFromLineWidths` | `(lines: readonly FitLineBox[], widths: ReadonlyMap<number, number>, allowPartial?: boolean) => number \| null` | RN fit scale from measured line widths (0.96 safety, 0.2 floor). |

Types: `LineLayout`, `WordLayout`, `PageMetrics`, `PageLayout`,
`LayoutCalculatorOptions`, `FitLine`, `FitLineBox`, `FitWord`.

## Lookup helpers

| Export | Signature | Description |
|--------|-----------|-------------|
| `getPageForVerse` | `(verseKey: string, layout?: MushafLayout) => Promise<{ page: Page \| null; verseLocation: VerseLocation \| null }>` | Page and location for a `"surah:verse"` key. |
| `getVerseLocation` | `(chapter: number, verse: number, layout?: MushafLayout) => Promise<VerseLocation \| null>` | Verse location tuple. |
| `getNavigation` | `(pageNumber: number, layout?: MushafLayout) => Promise<NavigationInfo>` | Previous/next page and surah span. |
| `getPageRangeForSurah` | `(surahId: number, layout?: MushafLayout) => Promise<[number, number] \| null>` | First and last page of a surah. |
| `getFirstVerseOfPage` | `(pageNumber: number, layout?: MushafLayout) => Promise<VerseLocation \| null>` | First verse starting on a page. |
| `getLastVerseOfPage` | `(pageNumber: number, layout?: MushafLayout) => Promise<VerseLocation \| null>` | Last ayah location on a page. |
| `getWordLocation` | `(word: Word, verseKey?: string) => VerseLocation` | Verse location for a word record. |
| `getBismillahWords` | `(layout: MushafLayout) => Promise<Word[]>` | Basmala words for a layout. |
| `clearBismillahCache` | `(layout?: MushafLayout) => void` | Clears the basmala cache. |

Types: `VerseLocation`, `NavigationInfo`.

## Word matching, verse highlight geometry and memorisation

| Export | Signature | Description |
|--------|-----------|-------------|
| `matchesWordLocation` | `(word: MatchableWord, location: WordLocation) => boolean` | Matches by `id` when provided, else by `{ surah, verse, position }`. |
| `isWordHighlighted` | `(word: MatchableWord, highlightedWords: readonly WordLocation[] \| undefined, selectedWordId?: number \| null) => boolean` | Shared highlight rule for all three views. |
| `compareVerseRef` | `(a: VerseRef, b: VerseRef) => number` | Orders two `{ surah, verse }` references in reading order. |
| `isVerseInRange` | `(word: VerseRef, range: VerseRangeHighlight \| null \| undefined) => boolean` | True for `"page"` or when `word` is inside the normalized inclusive `VerseRange`. |
| `findWordRuns` | `<T>(words: readonly T[], predicate: (word: T) => boolean) => VerseRun[]` | Contiguous runs matching an arbitrary predicate with `isStart` / `isEnd` flags. |
| `findVerseRuns` | `(words: readonly VerseRef[], verse: VerseRef \| null \| undefined) => VerseRun[]` | Contiguous verse runs with `isStart` / `isEnd` flags. |
| `findVerseRangeRuns` | `(words: readonly VerseRef[], range: VerseRangeHighlight \| null \| undefined) => VerseRun[]` | Contiguous runs inside a `VerseRange` or `"page"`. |
| `isWordHidden` | `(word: MatchableWord & { charType?: CharType }, lineNumber: number, hidden: HiddenInput, options?: HiddenOptions) => boolean` | Layout-preserving memorisation mask predicate. Keeps ayah markers visible unless `hideAyahMarkers` is `true`; `revealedWords` and `revealedVerses` override `hidden`. |
| `isHeaderHidden` | `(lineNumber: number, hidden: HiddenInput, hideHeaders?: boolean) => boolean` | True only when `hideHeaders` is `true` and `hidden` covers the full page or a `{ lines }` target containing `lineNumber`. |
| `unionRect` | `(rects: readonly Rect[]) => Rect \| null` | Bounding box of rects, or `null` for none. |

Types: `MatchableWord`, `Rect`, `VerseRef`, `VerseRange`, `VerseRangeHighlight`,
`VerseRun`, `MaskStyle` (`"blank" | "underline" | "blur"`), `HiddenTarget`,
`HiddenInput`, `HiddenOptions`.

## Ahkam colours and segments

| Export | Signature | Description |
|--------|-----------|-------------|
| `AHKAM_PALETTE` | `Readonly<Record<AhkamPaletteKey, string>>` | Shared hex constants for ahkam roles. |
| `AHKAM_COLOR_CLASSES` | `Partial<Record<Riwaya, readonly AhkamColorClass[]>>` | Ordered colour classes per riwaya. |
| `HAFS_AHKAM_CLASSES` | `readonly AhkamColorClass[]` | Hafs colour classes. |
| `WARSH_AHKAM_CLASSES` | `readonly AhkamColorClass[]` | Warsh colour classes. |
| `getAhkamClassesForLayout` | `(layoutId: string) => readonly AhkamColorClass[]` | Colour classes for an ahkam-capable layout, else `[]`. |
| `getAhkamRuleColors` | `(riwaya?: Riwaya) => Readonly<Record<string, string>> \| undefined` | Rule-id to hex map for one riwaya. |
| `layoutHasAhkam` | `(layoutId: string) => boolean` | True only for `hafs-tanzil-unicode` and `warsh-azraq-qud-unicode`. |
| `TAJWEED_COLORS` | `Readonly<Record<string, string>>` | Flat rule-id to hex map (derived from the classes). |
| `WARSH_AHKAM_GROUPS` | `Readonly<Record<string, readonly string[]>>` | Precedence groups for overlapping Warsh ranges. |
| `wordSegments` | `(word: Word, precedence?: readonly string[]) => WordSegment[]` | Per-codepoint coloured runs for React/Web (unmodified text). |
| `rnWordSegments` | `(word: Word, precedence?: readonly string[]) => WordSegment[]` | Shape-safe runs for RN: keeps marks and lam-alif together, inserts U+200D at joining boundaries. |
| `wordAhkamColor` | `(word: Word, precedence?: readonly string[]) => string \| null` | Single dominant colour for a word (hosts that prefer whole-word tinting). |

Types: `AhkamPaletteKey`, `AhkamColorClass` (`{ riwaya, id, color, ar, en, rules }`),
`WordSegment` (`{ text, rule, color }`).

## Formatting and shared data types

```ts
formatVerseNumber(verse: number, numberingSystem?: NumberingSystem): string
parseVerseKey(verseKey: string): { surah: number; verse: number }
createVerseKey(surah: number, verse: number): string
```

Export types: `NumberingSystem`, `CharType`, `LineType`, `WordLocation`,
`TajweedRun`, `Word`, `WordClickedData`, `LineMetadata`, `Line`, `PageLine`,
`Page`, `QuranPage`, `TranslatedName`, `Surah`, `Juz`, `Riwaya` (deprecated
legacy type), plus the registry, font, pack, layout and ahkam types listed
above. The view-facing shapes are repeated in
[Views Module API — Type Definitions](views.md#type-definitions).

## `open-quran-view/ahkam.json`

Static JSON copy of the per-riwaya ahkam colour classes matching
`AHKAM_COLOR_CLASSES` (each entry `{ riwaya, id, color, ar, en, rules }`). Use
it when you need the legend dataset without importing the JS module; the export
is resolved by `package.json#exports` as `open-quran-view/ahkam.json`.

## Related Documentation

- [Views Module API](views.md) — React, Web Component and React Native views
- [Ahkam and Layers](../guides/ahkam-and-layers.md)
- [Mushaf Comparison](../guides/mushaf-comparison.md)
- [Static Assets Architecture](../architecture/static-assets.md)
- [Data Structure](../architecture/data-structure.md)