# RN playground tafsir + navigation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (native execution was chosen). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add word/ayah tafsir, a persisted per-word toggle, More/About/page/surah navigation, and adopt `@expo/ui` sheets/controls in the RN playground.

**Architecture:** The library gains three additive navigation exports. The playground gains two pure helper modules (tested by the root vitest), a lazily read tafsir asset, three `@expo/ui` BottomSheets, and a restructured tab shell. The mushaf views are untouched.

**Tech Stack:** Expo SDK 58, React Native 0.88, `@expo/ui` 58.1.2, expo-asset, expo-file-system, AsyncStorage, vitest.

**Spec:** `docs/superpowers/specs/2026-12-12-rn-expo-tafsir-navigation-design.md`

## Global Constraints

- Reading screen, top bar and tab bar keep their current look.
- No 13.7 MB JSON in the JS bundle.
- Page validation never silently clamps.
- Surah jumps use the current layout's pack index.
- Library changes are additive; `yarn build` after editing `src`.
- No commits unless the user asks.

## Review Focus

- Arabic-Indic digits, negatives, decimals, empty input in the page field.
- Arabic search with diacritics/alef forms, and Latin transliteration.
- Word missing from the tafsir map; `charType === "end"`.
- Layout switch while the Navigate sheet is open (page count and ranges).
- Long tafsir in a half-height sheet (scrolling).

---

### Task 1: Library navigation exports

**Files:**
- Modify: `src/core/lookup.rn.ts`
- Modify: `src/view/rn/index.tsx`
- Test: `src/view/rn/__tests__/surahs.test.ts`

**Interfaces:**
- Produces: `listSurahs(): SurahSummary[]`; `SurahSummary = Pick<Surah, "id" \| "nameSimple" \| "nameComplex" \| "nameArabic" \| "versesCount" \| "revelationPlace">`; `getPageRangeForSurah(surahId: number, layout?: MushafLayout): Promise<[number, number] \| null>`.
- Re-exported from `src/view/rn/index.tsx`: `listSurahs`, `getPageRangeForSurah`, `getLayoutPageCount`, `getTextFontFamily` and `type SurahSummary`.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it, vi } from "vitest";
import { getPackIndexFromJson } from "../../core/data-loader.rn";
import { listSurahs, getPageRangeForSurah } from "../lookup.rn";

vi.mock("../../core/data-loader.rn", () => ({ getPackIndexFromJson: vi.fn() }));

describe("listSurahs", () => {
  it("returns the 114 surahs in order", () => {
    const surahs = listSurahs();
    expect(surahs).toHaveLength(114);
    expect(surahs.map((s) => s.id)).toEqual(Array.from({ length: 114 }, (_, i) => i + 1));
    expect(surahs[0]).toMatchObject({ id: 1, nameSimple: "Al-Fatihah" });
    expect(surahs[113].id).toBe(114);
  });
});

describe("getPageRangeForSurah", () => {
  it("reads the layout's pack index", async () => {
    vi.mocked(getPackIndexFromJson).mockReturnValue({
      surahs: [{ surah: 2, startPage: 2, endPage: 49 }],
    } as never);
    await expect(getPageRangeForSurah(2, "hafs-tanzil-unicode")).resolves.toEqual([2, 49]);
    await expect(getPageRangeForSurah(999, "hafs-tanzil-unicode")).resolves.toBeNull();
  });
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run src/view/rn/__tests__/surahs.test.ts`
Expected: FAIL — `listSurahs` is not exported.

- [ ] **Step 3: Implement**

In `src/core/lookup.rn.ts`, import `surahs from "../data/metadata/surahs.json"`, export the `SurahSummary` type, and return the 114 entries from `listSurahs()`. In `src/view/rn/index.tsx`, add the four re-exports.

- [ ] **Step 4: Run the test**

Run: `npx vitest run src/view/rn/__tests__/surahs.test.ts`
Expected: PASS (2 files' worth of assertions).

- [ ] **Step 5: Build the library**

Run: `yarn build`
Expected: `✓ Data and fonts copied to dist successfully`, `dist/view/rn/index.js` exists.

---

### Task 2: Pure helpers + tests

**Files:**
- Modify: `vitest.config.ts` (include `playground/rn-expo/src/**/*.test.ts`)
- Create: `playground/rn-expo/src/lib/page-input.ts`
- Create: `playground/rn-expo/src/lib/surah-search.ts`
- Create: `playground/rn-expo/src/lib/tafseer.ts`
- Test: `playground/rn-expo/src/lib/__tests__/page-input.test.ts`
- Test: `playground/rn-expo/src/lib/__tests__/surah-search.test.ts`
- Test: `playground/rn-expo/src/lib/__tests__/tafseer.test.ts`

**Interfaces:**
- Produces: `normalizeDigits(input: string): string`; `parsePageInput(input: string, pageCount: number): { page: number \| null; error: "empty" \| "invalid" \| "outOfRange" \| null }`.
- Produces: `normalizeSearchText(input: string): string`; `filterSurahs(surahs: SurahListItem[], query: string): SurahListItem[]`; `type SurahListItem = { id: number; nameArabic: string; nameSimple: string; versesCount: number; startPage: number }`.
- Produces: `selectTafsir(map: TafseerMap, word: TafsirWord, perWord: boolean): SelectedTafseer \| null`; `loadTafseer(): Promise<TafseerMap>`.

- [ ] **Step 1: Write failing tests**

`page-input.test.ts`:
```ts
expect(parsePageInput("42", 604)).toEqual({ page: 42, error: null });
expect(parsePageInput(" ٠٤٢ ", 604)).toEqual({ page: 42, error: null });
expect(parsePageInput("۰۴۲", 604)).toEqual({ page: 42, error: null });
expect(parsePageInput("", 604)).toEqual({ page: null, error: "empty" });
expect(parsePageInput("-5", 604).page).toBeNull();
expect(parsePageInput("0", 604)).toEqual({ page: null, error: "outOfRange" });
expect(parsePageInput("605", 604)).toEqual({ page: null, error: "outOfRange" });
expect(parsePageInput("4.2", 604).page).toBeNull();
expect(parsePageInput("abc", 604).page).toBeNull();
```

`surah-search.test.ts`:
```ts
const list = [
  { id: 1, nameArabic: "الفَاتِحَة", nameSimple: "Al-Fatihah", versesCount: 7, startPage: 1 },
  { id: 18, nameArabic: "الكَهْف", nameSimple: "Al-Kahf", versesCount: 110, startPage: 293 },
];
expect(filterSurahs(list, "فاتحة").map((s) => s.id)).toEqual([1]);
expect(filterSurahs(list, "الكهف").map((s) => s.id)).toEqual([18]);
expect(filterSurahs(list, "kahf").map((s) => s.id)).toEqual([18]);
expect(filterSurahs(list, "18").map((s) => s.id)).toEqual([18]);
expect(filterSurahs(list, "")).toHaveLength(2);
```

`tafseer.test.ts`:
```ts
const map = {
  "2:255": { tafseer: "ayah", verse: 255, surah: 2 },
  "2:255:1": { text: "الله", tafseer: "word", verse: 255, surah: 2, position: 1 },
};
expect(selectTafsir(map, word({ charType: "end" }), true)?.kind).toBe("verse");
expect(selectTafsir(map, word({ charType: "word", position: 1 }), true)?.kind).toBe("word");
expect(selectTafsir(map, word({ charType: "word", position: 1 }), false)?.kind).toBe("verse");
expect(selectTafsir(map, word({ charType: "word", position: 9 }), true)?.kind).toBe("verse");
expect(selectTafsir(map, word({ charType: "end", surahNumber: 9 }), true)).toBeNull();
```
(where `word()` is a local factory returning `{surahNumber:2, ayahNumber:255, position:1, text:"x", charType:"word", ...overrides}`.)

- [ ] **Step 2: Run and confirm failures**

Run: `npx vitest run playground/rn-expo/src/lib`
Expected: FAIL — modules not found.

- [ ] **Step 3: Implement the helpers**

- `normalizeDigits`: map `\u0660-\u0669` and `\u06F0-\u06F9` to ASCII.
- `parsePageInput`: trim, remove whitespace, normalise digits, require `/^\d+$/`, reject `0`/above `pageCount` as `outOfRange`, everything non-numeric as `invalid`.
- `normalizeSearchText`: lowercase, strip Arabic diacritics/tatweel (\u0610-\u061A, \u064B-\u065F, \u0670, \u06D6-\u06ED, \u0640), map أإآٱ→ا, ة→ه, ى→ي, ؤ→و, ئ→ي, remove everything that is not a letter or digit.
- `filterSurahs`: empty query returns all; digits match `String(id)`; otherwise compare normalized Arabic (also with a leading `ال` removed on both sides) and normalized `nameSimple`.
- `selectTafsir`: `charType === "end"` → verse key `surah:ayah`; word + perWord → word key, falling back to the verse key; word without perWord → verse key; missing → null. `kind` is `"word"` or `"verse"`; the displayed word text is `word.text` when `kind === "word"`.
- `loadTafseer`: memoised promise; `Asset.fromModule(require("../../assets/tafseers/quran-words.tafseer"))`, `downloadAsync()`, `new File(asset.localUri ?? asset.uri).text()`, `JSON.parse`; on rejection clear the memo and rethrow.

- [ ] **Step 4: Run the tests**

Run: `npx vitest run playground/rn-expo/src/lib`
Expected: PASS.

---

### Task 3: Tafsir asset + dependencies

**Files:**
- Create: `playground/rn-expo/assets/tafseers/quran-words.tafseer` (copied)
- Modify: `playground/rn-expo/metro.config.js` (`assetExts.push("tafseer")`)
- Modify: `playground/rn-expo/package.json` (expo-asset, expo-file-system)

**Interfaces:** none new; `loadTafseer` from Task 2 consumes the asset.

- [ ] **Step 1: Copy the dataset**

```powershell
Copy-Item playground/vite-react/public/data/tafseers/quran-words.json playground/rn-expo/assets/tafseers/quran-words.tafseer
```

- [ ] **Step 2: Register the asset extension**

In `metro.config.js`, after the sourceExts block: `config.resolver.assetExts.push("tafseer");` with a comment explaining that Metro treats `.json` as source.

- [ ] **Step 3: Declare the runtime deps**

Run: `npx expo install expo-asset expo-file-system` in `playground/rn-expo`.

- [ ] **Step 4: Verify Metro sees the asset**

Run: `npx expo export --platform android --output-dir C:\\Users\\adelpro\\AppData\\Local\\Temp\\opencode\\rn-export --clear`
Expected: export succeeds and lists the `quran-words.tafseer` asset. (If export is too slow, defer to the device run.)

---

### Task 4: Tafsir sheet + per-word toggle

**Files:**
- Create: `playground/rn-expo/src/components/TafseerSheet.tsx`
- Modify: `playground/rn-expo/App.tsx`
- Modify: `playground/rn-expo/src/lib/tafseer.ts` (types only, if needed)

**Interfaces:**
- `TafseerSheet` props: `{ open: boolean; selection: SelectedTafseer | null; loading: boolean; error: string | null; theme: "light" | "dark"; surahName: string | null; wordFontFamily?: string; perWord: boolean; onTogglePerWord: (value: boolean) => void; onClose: () => void }`.

- [ ] **Step 1: Build the sheet**

`<BottomSheet isPresented={open} onDismiss={onClose} snapPoints={["half","full"]} contentPadding={0}>` containing one `<RNHostView style={{flex:1}}>` with:
header (surah name, ayah number, word position), a per-word `Switch` row, a `ScrollView` with the word (mushaf face) and the tafsir (RTL, right-aligned, line height ~30), and a close button. Loading shows an ActivityIndicator; error shows a retry line.

- [ ] **Step 2: Wire App.tsx**

- State: `selectedTafsir`, `tafsirLoading`, `tafsirError`, `perWord` (persisted `open-quran-view.rn.wordTafsir`, default true).
- `onWordPress`: build the word object from `WordClickedData`; call `loadTafseer()`; set the selection from `selectTafsir`; ignore taps whose `charType` is neither word nor end.
- Pass `onWordPress` to `OpenQuranViewRN`.
- Add `wordTafsir` strings (en/ar) and the tafsir sheet.

- [ ] **Step 3: Type check**

Run: `npx tsc --noEmit` in `playground/rn-expo`.
Expected: no new errors.

- [ ] **Step 4: Device check**

Word tap opens the word tafsir; ayah marker opens the ayah tafsir; with per-word off, a word opens the ayah tafsir; the toggle inside the sheet and in Settings stay in sync.

---

### Task 5: More button + About screen

**Files:**
- Create: `playground/rn-expo/src/components/MoreSheet.tsx`
- Modify: `playground/rn-expo/App.tsx`

**Interfaces:**
- `MoreSheet` props: `{ open: boolean; theme; onClose: () => void; onAbout: () => void; onNavigate: () => void }` → a BottomSheet with two rows.

- [ ] **Step 1: Implement the sheet**

Two pressable rows (About, Navigate) using the existing palette and `Info`/`Compass` icons.

- [ ] **Step 2: Restructure the shell**

- `tab: "mushaf" | "settings"`; `aboutOpen` boolean; More opens the sheet and never sets a tab.
- Third bar slot becomes the More button (DotsThree icon). It reads active while `aboutOpen`.
- About screen reuses the current About content and gains a back row; back returns to the previous tab (stored when About opens).
- Remove `about` from the tab type and the bar.

- [ ] **Step 3: Type check + device check**

Bar shows Mushaf/Settings/More; About opens and backs out; More is highlighted while in About.

---

### Task 6: Navigate sheet — Page mode

**Files:**
- Create: `playground/rn-expo/src/components/NavigateSheet.tsx`
- Modify: `playground/rn-expo/App.tsx`

**Interfaces:**
- `NavigateSheet` props: `{ open: boolean; page: number; pageCount: number; surahs: SurahListItem[]; currentSurah: number | null; numberingSystem: NumberingSystem; theme; language: "en" | "ar"; onGoToPage: (page: number) => void; onGoToSurah: (surahId: number) => void; onClose: () => void }`.

- [ ] **Step 1: Build the Page segment**

`SegmentedControl` (values Page/Surah) + RN `TextInput` seeded from `page` on open, ± buttons (disabled at bounds), Go (disabled while `error` non-null), and the inline hint (`1–{pageCount}`, empty, invalid, out of range). `onGoodPage` calls `onGoToPage(page)` and closes.

- [ ] **Step 2: Wire App.tsx**

Remove the Page section from Settings; the Navigate sheet owns paging. Keep `step()` for the ± buttons. Use `getLayoutPageCount(layout)` for the bound.

- [ ] **Step 3: Device check**

`+1/-1` at 1 and 604; typing `٤٢` goes to 42; `0`, `-3`, `4.2`, `abc` show the hint and keep the sheet open; `999` shows out of range.

---

### Task 7: Navigate sheet — Surah mode

**Files:**
- Modify: `playground/rn-expo/src/components/NavigateSheet.tsx`
- Modify: `playground/rn-expo/App.tsx`

- [ ] **Step 1: Load the surah list**

`useEffect` on mount: build `SurahListItem[]` from `listSurahs()` and `getPageRangeForSurah(id, layout)` (skip entries with no range). Reload when `layout` changes.

- [ ] **Step 2: Build the list**

`FlatList` inside the sheet: search `TextInput`, `filterSurahs`, row = number (digits via `formatVerseNumber`), Arabic name (calligraphic face when ready), transliteration in English mode, start page; current surah marked; empty state. `nestedScrollEnabled`.

- [ ] **Step 3: Jump**

Row press → `onGoToSurah(id)` → `getPageRangeForSurah(id, layout)` → `setPage(startPage)` → close. No ayah selection.

- [ ] **Step 4: Device check**

Search `الكهف`, `kahf`, `18` all find al-Kahf; tapping jumps to page 293 for Hafs; switching to Warsh and repeating still uses Warsh ranges; current surah is marked.

---

### Task 8: Verification

- [ ] `yarn test` — all suites green.
- [ ] `npx eslint src` — no new errors.
- [ ] `npx tsc --noEmit` in `playground/rn-expo`.
- [ ] `yarn build` in the repo root.
- [ ] Expo Go on Pixel_9_Pro: the Task 4/6/7 device checks plus dark mode, Arabic UI, and a long tafsir scrolling in the half sheet.
