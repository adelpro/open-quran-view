# Surah-header faces and a card settings page

2026-12-12 · status: awaiting approval

## Intent

Add the two requested surah-name faces beside the current one, and rebuild the
playground's Settings tab as native grouped cards using `@expo/ui`.

The reader today draws every surah header from one bundled ligature font
(`surah-name-v4`). The request adds:

- `https://fonts.quran.ws/fonts/surah-name-v2` — KFGQPC v2 mushaf style.
- `https://qul.tarteel.ai/resources/font/surah-name-header-font` — QUL,
  CC BY 4.0.

Keep v4 as the default and offer a select. Reorganise Settings either as cards,
an accordion, or sub-tabs. Cards were chosen.

## Goals

- v4 stays the default and every existing caller keeps working unchanged.
- `surahNameFont` prop on `OpenQuranViewRN` and the React view; list and load
  helpers on the public entry points.
- The playground remembers the choice, like its other settings.
- Settings reads as native grouped rows on Android and iOS, with a real preview
  of each header face.
- Settings follows the light/dark choice instead of staying light-only.

## Non-goals

- Changing how the web ornament draws the Arabic surah name in the layout's text
  face. The new faces apply to RN headers and to the web fallback header.
- Per-layout header-face defaults.
- A reset-to-defaults action.
- Any publish, version bump or release.

## What the fonts actually are

All three are IcoMoon ligature fonts: the renderer prints a code, the font
substitutes the calligraphy.

| id | File | Size | Codes | Licence |
|----|------|------|-------|---------|
| `v4` (default) | `surah-name-v4.ttf` / `.woff2` | 216 / 98 KB | `surah001`-`surah114` | not recorded (unverified) |
| `v2` | `surah-name-v2.ttf` | 580 KB | `surah001`-`surah114` | KFGQPC, per its source page |
| `qul` | `header-surah-name.ttf` / `.woff2` | 240 / 62 KB | `surah002`-`surah114` (plain and hyphenated) | CC BY 4.0, attribution required |

Two consequences the build must handle:

1. **No Al-Fatiha glyph in the QUL face.** Surah 1 falls back to the default
   face automatically, so page 1 never shows tofu.
2. **v2 has no woff2.** The web build serves its 580 KB ttf. Acceptable; the
   file is cached and the face is opt-in.

## Approaches

**A. Native grouped cards with `@expo/ui` (chosen).** `Host` wraps a
`FieldGroup` of `FieldGroup.Section`s; rows are `ListItem`s with a `Picker`
in the trailing slot. The header preview and the page stepper are React Native
views hosted through `RNHostView`, because they need custom fonts and existing
logic. Native look on both platforms, no hand-built styling to maintain.

**B. Rebuild the cards in plain React Native.** No new dependency, full control,
but we would hand-build what `@expo/ui` already renders natively, and the user
asked for `@expo/ui`.

**C. Sub-tabs or accordion inside Settings.** Rejected: a second navigation
level hides settings that fit on one screen, and the group count is seven.

## Decided details

### Font registry

New `src/registry/surah-name-fonts.ts`:

```ts
type SurahNameFontId = "v4" | "v2" | "qul";
type SurahNameFontDescriptor = {
  id: SurahNameFontId;
  label: string;
  family: string;          // "SurahNameFont" for v4, distinct names for the others
  file: string;            // ttf in src/data/shared
  webFile: string;         // woff2 where one exists, else the ttf
  codeStyle: "plain" | "hyphen";
  missingSurahs: readonly number[]; // [1] for qul
  license: string;
};
```

Helpers: `listSurahNameFonts()`, `getSurahNameFont(id?)`,
`surahNameCode(fontId, surahNumber)`, and `resolveSurahName(fontId, surahNumber)`
which returns the family and code to draw, applying the missing-surah fallback.
`surahNumberToFontCode` keeps its current signature and output for v4.

### Loaders

`loadSurahNameFont(fontId?)` in both `font-loader.ts` and `font-loader.rn.ts`,
defaulting to v4, cached per family. The generated statics gain one entry per
face: `shared.surahNames` (web URLs) and `surahNameAssets` (RN require thunks).
`scripts/generate-static-data.ts` and `scripts/generate-static-fonts-rn.ts` are
extended so the files stay generated, never hand-edited.

### Views

`OpenQuranViewRN` and the React view take `surahNameFont?: SurahNameFontId`.
RN threads it through `Page` to `Line` to `SurahHeader`, which takes the family
and code instead of hard-coding them. `useFonts` loads the selected face and
re-runs when it changes.

### Settings page

Bottom tabs stay. The Settings tab becomes:

```
Preview            live header strip (RNHostView)
Header face        three tappable preview rows, one per face (RNHostView)
Edition            ListItem + Picker  (4 bundled editions)
Text face          ListItem + Picker, or the printed-page note
Ornaments          ListItem + Picker  (match edition / none)
Theme              ListItem + Picker  (light / dark / system)
Language           ListItem + Picker  (English / العربية)
Numbers            ListItem + Picker  (system / 123 / ١٢٣)
Page               ListItem + RNHostView stepper
```

Every string stays in the existing `STRINGS` table, both languages. The page
stepper keeps its input and arrows inside one React Native view; it is the only
control that does not map to a native settings row.

### Theme

`Host colorScheme={resolvedTheme}` so the native rows follow the chosen theme.
The top bar and bottom tabs keep their current React Native colours; matching
them to the native rows is not part of this change.

### Licensing and provenance

`THIRD-PARTY-NOTICES.md` gains the two faces, their origin URLs, sha256 and
licence. QUL is CC BY 4.0 and needs visible attribution; the About tab gains one
line naming QUL and Naveed Ahmad / Muath Ahmed Ibn-Hassan.

## Verification

- Unit tests: registry codes and fallback, loader selection, RN header family.
- `npx vitest run` and `npx eslint src` green.
- `yarn build` then the app on the Pixel emulator: rows render as native cards,
  the picker opens, the preview paints the right calligraphy, switching faces
  repaints the header, page 1 under QUL shows the fallback, dark mode follows.
- A first composition check on the emulator before the rest of the page is
  written, because `RNHostView` inside a `FieldGroup.Section` is the one layout
  assumption that could fail.

## Left to the builder

Exact English/Arabic copy, paddings, whether to keep the "About" facts as they
are, and whether the preview strip also shows the ornament frame.
