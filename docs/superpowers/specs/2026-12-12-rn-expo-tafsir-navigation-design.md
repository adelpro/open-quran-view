# RN playground: tafsir, page & surah navigation, expo-ui migration

Date: 2026-12-12
Status: approved in conversation ("go")
Owner: RN playground (`playground/rn-expo`)

## Intent

Make the React Native reader usable for study, not only reading:

1. Tapping a word opens its per-word tafsir.
2. Tapping an ayah marker opens the full ayah tafsir.
3. A setting switches word taps between word tafsir and full ayah tafsir.
4. A More (…) popup replaces the About tab and hosts About plus navigation.
5. Navigation works by page number (with strict validation) and by surah name.
6. Adopt `@expo/ui` wherever it preserves the current look and behavior.

The web playground (`playground/vite-react`) is already the reference for the tafsir dialog and data; this ports it to native.

## Goals

- Word/ayah tafsir works offline from the same dataset the web playground uses.
- Per-word mode is persisted and can be changed from Settings and from the tafsir sheet.
- Page navigation never sends the reader to page 0, a negative, a decimal or a page past the layout's count.
- Surah navigation jumps to the surah's start page for the **current layout**, not a hard-coded Hafs page.
- The reading surface (mushaf rendering, swipe paging, top bar) is visually unchanged.

## Non-goals

- Ayah-level navigation (e.g. al-Baqarah 255) — surah start only in this pass.
- Multi-word or multi-ayah selection/highlighting.
- Moving tafsir data into the library's pack system.
- Redesigning Settings/About as native stock screens.
- Changing `src/view/react` or `src/view/web`.

## Anti-goals

- A 13.7 MB JSON becoming part of the JavaScript bundle.
- Native controls that change the reading screen's typography or layout.
- Silent clamping of typed page numbers (a typo must be visible, not teleport the reader).

## Constraints

- Expo SDK 58 / RN 0.88 / React 19.3; Expo Go for development.
- `@expo/ui` 58.1.2 (installed by `expo install`), universal layer.
- `@expo/ui` BottomSheet requires `isPresented` / `onDismiss`; content taller than the snap point scrolls.
- Metro treats `.json` as source, so the tafsir dataset cannot be a JSON asset.
- `@expo/ui` List is not virtualized; the 114-surah list must be a `FlatList`.
- Library is consumed as built `dist` through Metro; `yarn build` is required after library edits.

## Approaches considered

1. **Controls-first (chosen).** Native BottomSheet for every popup; native segmented control for Page | Surah; native switches; everything else stays React Native so the app keeps its palette, Arabic typography, RTL and virtualized lists. Reading screen untouched.
2. **Full native settings.** Rebuild Settings and About with `List`/`FieldGroup`/picker rows. Least code, but the app would look like an OS settings page and lose the current grouping; the reading screen still stays RN, so consistency breaks between screens.
3. **Sheet only.** Add the tafsir sheet and nothing else. Rejected: does not honour the requested navigation or migration.

Approach 2 is rejected because "same consistency" is the stated requirement, and native stock rows cannot preserve it. Approach 1 gives native presentation where it is invisible to the design (sheet, switch, segmented) and keeps the custom surfaces.

## Decisions

### Tafsir data

- Source: `playground/vite-react/public/data/tafseers/quran-words.json` (13.7 MB of text, 83,665 keys).
- Keys: `surah:ayah` → full ayah tafsir (`{tafseer, verse, surah}`); `surah:ayah:position` → word tafsir (`{text, tafseer, verse, surah, position}`).
- Destination: `playground/rn-expo/assets/tafseers/quran-words.tafseer`; `tafseer` appended to `resolver.assetExts`.
- Loaded lazily on first tap: `Asset.fromModule(...).downloadAsync()` then `new File(localUri).text()` then `JSON.parse`; cached for the session. A failed load clears the cache so the next tap retries.
- The word's displayed text comes from the tapped page word (`word.text`), never from the dataset's mark-stripped `text`.
- A pack's `Word.position` restarts on every line, while the dataset keys are ayah-wide. The app therefore resolves the clicked word with `getAyahWordPosition(surah, verse, wordId, layout)`, which counts the verse's words from its start page. (The device run proved this was necessary: a second-line word reported position 8 instead of 16.)

### Routing

- `charType === "end"` → full ayah tafsir.
- `charType === "word"` → word tafsir when per-word mode is on, otherwise the full ayah tafsir.
- A word key that is missing (should not happen; verified full coverage on a sample page) falls back to the ayah entry, then does nothing.

### Toggle

- Persisted under `open-quran-view.rn.wordTafsir`, default on.
- Settings row (native switch) and a switch inside the tafsir sheet.
- Changing it in one place updates the other (single state).

### Shell

- Bottom bar: Mushaf, Settings, More (…). About is no longer a tab.
- More opens a BottomSheet with About and Navigate.
- About is a screen with a back control; More is shown active while About is open.
- Navigate opens a full-height BottomSheet with a Page | Surah segmented control.
- The Page section is removed from Settings; its controls live in Navigate only.

### Page mode rules

- Input accepts Latin and Arabic-Indic digits (٠–٩ and ۰–۹); other characters are rejected.
- Empty, negative, decimal, non-numeric and out-of-range values produce an inline hint and disable Go. Nothing is silently clamped.
- Valid range is `1..getLayoutPageCount(layout)` (604 for every bundled layout today).
- Previous is disabled at 1, Next at the last page. Opening the sheet seeds the field with the current page.
- Go commits exactly the parsed page.

### Surah mode rules

- `listSurahs()` returns the 114 names from `src/data/metadata/surahs.json`.
- Rows show number (in the chosen digit system), the Arabic name in the system face (the calligraphic name font is unreadable at list size), transliteration (English UI), and start page.
- The current surah is marked using the same `getFirstVerseOfPage` result that feeds the top bar.
- Search normalises Arabic (diacritics, tatweel, alef/hamza forms, taa marbuta, alef maqsura) and Latin (case, hyphens, apostrophes); it matches Arabic name, transliteration, or surah number.
- Selecting a row calls `getPageRangeForSurah(id, layout)` and jumps to the start page.

### expo-ui migration mapping

| Surface | Component | Why |
|---|---|---|
| Tafsir, More, Navigate popups | `BottomSheet` | Native presentation, drag and backdrop |
| Page / Surah switch | `SegmentedControl` (community) | Native segmented control, same visual role |
| Per-word toggle | `Switch` (Settings), RN `Switch` in sheet | Both render the platform switch |
| Reading surface, top bar, tab bar | React Native (unchanged) | No native equivalent; carries the app identity |
| Settings/About rows, chips, buttons | React Native (unchanged) | Native stock rows cannot match the current look |
| Surah list | RN `FlatList` in `RNHostView` | `@expo/ui` List is not virtualized |
| Page field | RN `TextInput` | Needs controlled validation and Arabic-digit normalisation |

## Library changes (additive)

- `src/core/lookup.rn.ts`: `listSurahs()`, `SurahSummary`, `getAyahWordPosition()`.
- `src/view/rn/index.tsx`: re-export `listSurahs`, `getPageRangeForSurah`, `getAyahWordPosition`, `getLayoutPageCount`, `getTextFontFamily`, `WordClickedData`.

No rendering behavior changes.

## Failure handling

- Tafsir load error: the sheet shows a retry line, and the next tap retries.
- Nav load of surahs fails: the Surah segment shows an empty-state message; Page mode still works.
- Missing tafsir entry: no sheet, no crash.

## Testing

- Unit (vitest, root): library exports; page-input parsing/normalisation; surah search normalisation and filtering; pure tafsir selection.
- Type check: `npx tsc --noEmit` in `playground/rn-expo`.
- Library: `yarn test`, `npx eslint src`, `yarn build`.
- Device: Pixel_9_Pro / Expo Go — word tap, ayah tap, toggle both places, page bounds, surah jump, dark mode, Arabic UI, long tafsir scroll.
