# Surah-header faces and Expo UI settings — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add two surah-name faces beside the current one and rebuild the playground Settings tab as native grouped cards with `@expo/ui`.

**Architecture:** A registry module owns the three faces (family, file, code style, missing surahs). Generated statics expose one web URL and one RN require-thunk per face. Loaders and both views take an optional face id; the RN header and the web fallback header resolve family + ligature code through one helper. The playground keeps its state and renders the Settings tab with `Host` / `FieldGroup` / `ListItem` / `Picker`, hosting the two custom controls (header preview and page stepper) through `RNHostView`.

**Tech Stack:** TypeScript (ESM), React 19, React Native 0.88, Expo SDK 58, `@expo/ui` 58.1.2, expo-font, vitest + @testing-library/react.

**Spec:** `docs/superpowers/specs/2026-12-12-surah-header-fonts-settings-design.md`

## Global Constraints

- Work in `C:\Users\adelpro\.local\share\opencode\worktree\99c22c\surah-header-fonts` on the `surah-header-fonts` branch. `37f091f` is the baseline.
- `v4` stays the default; existing callers must behave exactly as today.
- Never hand-edit `src/core/static/data.ts`, `fonts.ts`, `data.rn.ts`, `fonts.rn.ts`: run the generator scripts.
- RN loads `.ttf`; web loads `.woff2` when the face has one, otherwise the ttf.
- No new dependencies. `@expo/ui` is already in `playground/rn-expo/package.json`.
- Playground consumes the built package: run `yarn build` before launching Metro.
- Do not run `npx tsc --noEmit` (it fails on existing `scripts/` and fixtures). Use `npx vitest run <file>` and `npx eslint src`.
- Every user-visible string goes through the existing `STRINGS` table in both languages.
- QUL is CC BY 4.0: attribution is mandatory.

## Review Focus

- **Page 1 with the QUL face:** the font has no Al-Fatiha glyph, so the header must silently fall back to v4, never tofu and never a blank. Test in Task 1 and Task 3.
- **Unknown or stale stored face id:** a value from an older build must resolve to v4, not throw. Test in Task 1.
- **Switching face while a page is open:** the header must repaint in the new face without a reload, and the page must not blank. Test in Task 3 (hook dependency).
- **Generic face for a missing surah vs. a missing asset:** a load failure must surface as an error, not hang the spinner. Existing hook test covers the rejection path; Task 2 keeps it.
- **Web fallback header only:** with an ornament asset present, the Arabic name stays in the text face; the new family must not leak into the ornament path. Test in Task 4.
- **Ligature codes across 1/2/3-digit numbers:** `surah001`, `surah010`, `surah114`, hyphenated for QUL. Test in Task 1.

---

### Task 1: Font assets and the surah-name registry

**Files:**
- Create: `src/data/shared/surah-name-v2.ttf`
- Create: `src/data/shared/header-surah-name.ttf`
- Create: `src/data/shared/header-surah-name.woff2`
- Create: `src/registry/surah-name-fonts.ts`
- Modify: `src/registry/index.ts`
- Test: `src/registry/surah-name-fonts.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces:
  ```ts
  export type SurahNameFontId = "v4" | "v2" | "qul";
  export type SurahNameFontDescriptor = {
    id: SurahNameFontId;
    label: string;
    family: string;
    file: string;
    webFile: string;
    codeStyle: "plain" | "hyphen";
    missingSurahs: readonly number[];
    license: string;
    licenseUrl?: string;
  };
  export const SURAH_NAME_FONTS: Record<SurahNameFontId, SurahNameFontDescriptor>;
  export const DEFAULT_SURAH_NAME_FONT: SurahNameFontId;
  export function listSurahNameFonts(): SurahNameFontDescriptor[];
  export function getSurahNameFont(id?: string | null): SurahNameFontDescriptor;
  export function surahNameCode(fontId: string | undefined, surahNumber: number): string;
  export function resolveSurahName(fontId: string | undefined, surahNumber: number): { family: string; code: string };
  ```

- [ ] **Step 1: Download the three files and record their hashes**

```powershell
curl.exe -sSL -o src/data/shared/surah-name-v2.ttf https://fonts.quran.ws/assets/fonts/surah-name-v2.ttf
curl.exe -sSL -o src/data/shared/header-surah-name.ttf https://static-cdn.tarteel.ai/qul/fonts/header/surah-name/header-surah-name.ttf
curl.exe -sSL -o src/data/shared/header-surah-name.woff2 https://static-cdn.tarteel.ai/qul/fonts/header/surah-name/header-surah-name.woff2
Get-FileHash src/data/shared/surah-name-v2.ttf,src/data/shared/header-surah-name.ttf,src/data/shared/header-surah-name.woff2 -Algorithm SHA256 | Select-Object Hash,Path
```

Expected hashes and sizes: v2 = 580,388 bytes / `2D4678EF53EF76C361C32C13A9AD26317B8F8219089AB5822AAFA6ED5D17502A`; QUL ttf = 239,972 bytes / `BD182B9C1510FBB75502D994ACC23C3DF6EFC5271A893C22F88B845E6CA44220`; QUL woff2 = 62,672 bytes. If a size differs, stop and report; do not commit a different file.

- [ ] **Step 2: Write the failing registry test**

```ts
import { describe, expect, it } from "vitest";
import {
  DEFAULT_SURAH_NAME_FONT,
  getSurahNameFont,
  listSurahNameFonts,
  resolveSurahName,
  surahNameCode,
} from "./surah-name-fonts";

describe("surah-name font registry", () => {
  it("defaults to v4 under the legacy family", () => {
    expect(DEFAULT_SURAH_NAME_FONT).toBe("v4");
    expect(getSurahNameFont().id).toBe("v4");
    expect(getSurahNameFont().family).toBe("SurahNameFont");
  });

  it("falls back to v4 for an unknown or empty id", () => {
    expect(getSurahNameFont("nope").id).toBe("v4");
    expect(getSurahNameFont(null).id).toBe("v4");
  });

  it("lists the three faces in v4, v2, qul order", () => {
    expect(listSurahNameFonts().map((font) => font.id)).toEqual(["v4", "v2", "qul"]);
  });

  it("pads plain codes to three digits", () => {
    expect(surahNameCode("v4", 1)).toBe("surah001");
    expect(surahNameCode("v2", 10)).toBe("surah010");
    expect(surahNameCode("v4", 114)).toBe("surah114");
  });

  it("hyphenates QUL codes", () => {
    expect(surahNameCode("qul", 2)).toBe("surah-002");
    expect(surahNameCode("qul", 114)).toBe("surah-114");
  });

  it("falls back to v4 for QUL surah 1", () => {
    expect(resolveSurahName("qul", 1)).toEqual({
      family: "SurahNameFont",
      code: "surah001",
    });
  });

  it("keeps QUL for surahs it has", () => {
    expect(resolveSurahName("qul", 2)).toEqual({
      family: "SurahNameQul",
      code: "surah-002",
    });
  });

  it("resolves v2 normally", () => {
    expect(resolveSurahName("v2", 3)).toEqual({
      family: "SurahNameV2",
      code: "surah003",
    });
  });
});
```

- [ ] **Step 3: Run the test and watch it fail**

Run: `npx vitest run src/registry/surah-name-fonts.test.ts`
Expected: FAIL, cannot resolve `./surah-name-fonts`.

- [ ] **Step 4: Implement the registry and re-export it**

Descriptor values:

| id | label | family | file | webFile | codeStyle | missingSurahs | license |
|----|-------|--------|------|---------|-----------|---------------|---------|
| `v4` | `Mushaf V4` | `SurahNameFont` | `surah-name-v4.ttf` | `surah-name-v4.woff2` | `plain` | `[]` | `unrecorded` |
| `v2` | `KFGQPC V2` | `SurahNameV2` | `surah-name-v2.ttf` | `surah-name-v2.ttf` | `plain` | `[]` | `KFGQPC` |
| `qul` | `QUL header` | `SurahNameQul` | `header-surah-name.ttf` | `header-surah-name.woff2` | `hyphen` | `[1]` | `CC BY 4.0` |

`surahNameCode` pads with `String(n).padStart(3, "0")` and prefixes `surah` or `surah-` by `codeStyle`. `resolveSurahName` substitutes `SURAH_NAME_FONTS[DEFAULT_SURAH_NAME_FONT]` when `missingSurahs.includes(surahNumber)`.

Re-export from `src/registry/index.ts`: the two types, the constant, and all five functions.

- [ ] **Step 5: Run the test to verify it passes**

Run: `npx vitest run src/registry/surah-name-fonts.test.ts`
Expected: 8 passed.

- [ ] **Step 6: Commit**

```bash
git add src/data/shared src/registry
git commit -m "feat(registry): add surah-name face registry with v2 and QUL faces"
```

---

### Task 2: Generated statics and variant-aware loaders

**Files:**
- Modify: `scripts/generate-static-data.ts`
- Modify: `scripts/generate-static-fonts-rn.ts`
- Regenerate: `src/core/static/data.ts`, `src/core/static/fonts.rn.ts`
- Modify: `src/core/font-loader.ts`
- Modify: `src/core/font-loader.rn.ts`
- Modify: `src/core/index.ts`, `src/core/index.rn.ts`
- Test: `src/core/surah-name-loader.test.ts`

**Interfaces:**
- Consumes: Task 1's `SurahNameFontId`, `getSurahNameFont`, `DEFAULT_SURAH_NAME_FONT`.
- Produces:
  - `getSurahNameFontUrl(id?: SurahNameFontId): string` in `src/core/static/data.ts`
  - `surahNameAssets: Record<SurahNameFontId, () => number>` in `src/core/static/fonts.rn.ts`
  - `loadSurahNameFont(id?: SurahNameFontId): Promise<void>` in both loaders
  - `surahNumberToFontCode(surahNumber: number, id?: SurahNameFontId): string` (kept, now delegates to `surahNameCode`)

- [ ] **Step 1: Write the failing RN loader test**

Mock `expo-font` so `loadAsync` is observable, and mock the generated statics to avoid pulling `require(ttf)`.

```ts
import { describe, expect, it, vi, beforeEach } from "vitest";

const loadAsync = vi.fn().mockResolvedValue(undefined);
vi.mock("expo-font", () => ({ loadAsync: (...args: unknown[]) => loadAsync(...args) }));
vi.mock("./static/fonts.rn", () => ({
  staticFonts: {},
  surahNameAssets: {
    v4: () => 1,
    v2: () => 2,
    qul: () => 3,
  },
}));

import { loadSurahNameFont, __resetFontCacheForTests } from "./font-loader.rn";

describe("loadSurahNameFont", () => {
  beforeEach(() => {
    loadAsync.mockClear();
    __resetFontCacheForTests();
  });

  it("loads the default face under the legacy family", async () => {
    await loadSurahNameFont();
    expect(loadAsync).toHaveBeenCalledWith({ SurahNameFont: 1 });
  });

  it("loads QUL under its own family", async () => {
    await loadSurahNameFont("qul");
    expect(loadAsync).toHaveBeenCalledWith({ SurahNameQul: 3 });
  });

  it("loads v2 under its own family", async () => {
    await loadSurahNameFont("v2");
    expect(loadAsync).toHaveBeenCalledWith({ SurahNameV2: 2 });
  });

  it("loads each face once", async () => {
    await loadSurahNameFont("qul");
    await loadSurahNameFont("qul");
    expect(loadAsync).toHaveBeenCalledTimes(1);
  });

  it("treats an unknown id as v4", async () => {
    await loadSurahNameFont("bogus" as never);
    expect(loadAsync).toHaveBeenCalledWith({ SurahNameFont: 1 });
  });
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `npx vitest run src/core/surah-name-loader.test.ts`
Expected: FAIL, `surahNameAssets` is undefined / wrong arity.

- [ ] **Step 3: Extend the generators**

`generate-static-fonts-rn.ts`: read the `file` field of every `SURAH_NAME_FONTS` entry, assert each exists in `src/data/shared`, and emit

```ts
export const surahNameAssets = {
  v4: () => require("../../data/shared/surah-name-v4.ttf"),
  v2: () => require("../../data/shared/surah-name-v2.ttf"),
  qul: () => require("../../data/shared/header-surah-name.ttf"),
} as const;
```

Keep `loadSurahNameAsset` out (delete it and update its one caller).

`generate-static-data.ts`: replace the single `shared.surahname` key with

```ts
shared: {
  surahNames: {
    v4: new URL("../../data/shared/surah-name-v4.woff2", import.meta.url).href,
    v2: new URL("../../data/shared/surah-name-v2.ttf", import.meta.url).href,
    qul: new URL("../../data/shared/header-surah-name.woff2", import.meta.url).href,
  },
},
```

and emit

```ts
export function getSurahNameFontUrl(id: SurahNameFontId = DEFAULT_SURAH_NAME_FONT): string {
  const url = (staticData.shared?.surahNames as Record<string, string | undefined> | undefined)?.[id];
  if (!url) throw new Error(`Surah name font not found: ${id}`);
  return url;
}
```

with `import { DEFAULT_SURAH_NAME_FONT, type SurahNameFontId } from "../../registry/surah-name-fonts";` at the top of the generated file.

- [ ] **Step 4: Implement the loaders**

`font-loader.rn.ts`:
```ts
export async function loadSurahNameFont(id?: SurahNameFontId): Promise<void> {
  const font = getSurahNameFont(id);
  const asset = surahNameAssets[font.id];
  if (!asset) throw new Error(`No surah-name asset for ${font.id}`);
  return loadOnce(font.family, asset);
}
```
Keep `loadOnce` unchanged (it already keys the cache by family).

`font-loader.ts`: same signature, but `loadOnce(font.family, async () => registerFont(font.family, \`url(${getSurahNameFontUrl(font.id)})\`))`. Keep `getSurahNameFontBuffer()` working against the default face.

Both `surahNumberToFontCode` implementations become `(n, id = DEFAULT_SURAH_NAME_FONT) => surahNameCode(id, n)`.

Export `loadSurahNameFont`, `surahNumberToFontCode`, plus `surahNameCode`, `listSurahNameFonts`, `resolveSurahName`, and the `SurahNameFontId` type from `src/core/index.ts` and `src/core/index.rn.ts`.

- [ ] **Step 5: Regenerate the statics**

Run: `npx tsx scripts/generate-static-fonts-rn.ts` then `npx tsx scripts/generate-static-data.ts`
Expected: both print their output path; `git diff` shows only the two generated files with the new keys.

- [ ] **Step 6: Run the tests**

`npx vitest run src/core/surah-name-loader.test.ts src/core/ornaments.test.ts src/core/pack.test.ts`
Expected: all pass, 5 new loader tests included.

- [ ] **Step 7: Commit**

```bash
git add scripts src/core
git commit -m "feat(core): generate and load the three surah-name faces"
```

---

### Task 3: React Native views take a face

**Files:**
- Modify: `src/view/rn/surah-header.tsx`
- Modify: `src/view/rn/line.tsx`
- Modify: `src/view/rn/page.tsx`
- Modify: `src/view/rn/index.tsx`
- Modify: `src/view/rn/hooks/use-fonts.ts`
- Test: `src/view/rn/__tests__/surah-header.test.tsx` (create)
- Test: `src/view/rn/hooks/__tests__/use-fonts.test.ts` (extend)

**Interfaces:**
- Consumes: `resolveSurahName`, `SurahNameFontId` (Task 1); `loadSurahNameFont(id)` (Task 2).
- Produces:
  - `OpenQuranViewRNProps.surahNameFont?: SurahNameFontId`
  - `SurahHeader` props add `fontFamily?: string` and `code?: string` (defaults `"SurahNameFont"` and the existing padStart code)
  - `useFonts(layout, page, variant?, surahNameFont?)`

- [ ] **Step 1: Write the failing header test**

```tsx
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { SurahHeader } from "../surah-header";

describe("SurahHeader", () => {
  it("draws the given family and code when there is no ornament asset", () => {
    const { getByText } = render(
      <SurahHeader styleId="no-such-style" surahNumber={2} height={40} fontFamily="SurahNameQul" code="surah-002" />,
    );
    const label = getByText("surah-002");
    expect(label.props.style).toMatchObject({ fontFamily: "SurahNameQul" });
  });

  it("defaults to the legacy family and plain code", () => {
    const { getByText } = render(<SurahHeader styleId="no-such-style" surahNumber={1} height={40} />);
    expect(getByText("surah001").props.style).toMatchObject({ fontFamily: "SurahNameFont" });
  });
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `npx vitest run src/view/rn/__tests__/surah-header.test.tsx`
Expected: FAIL, unknown props ignored / family stays `SurahNameFont`.

- [ ] **Step 3: Thread the face through RN**

`SurahHeader` uses the `fontFamily` and `code` props in both the asset-less branch and the ornament slot instead of the hard-coded family and `surah${padStart}` expression.

`Line` gains `surahNameFont?: SurahNameFontId`; for a header line it computes
`const name = resolveSurahName(surahNameFont, line.surahNumber ?? 0)` and passes `fontFamily={name.family} code={name.code}`.

`Page` and `index.tsx` forward `surahNameFont`. `useFonts` takes it as a fourth argument, passes it to `loadSurahNameFont(surahNameFont)`, and lists it in the effect dependencies so a face change reloads and repaints.

Re-export from `src/view/rn/index.tsx`: `listSurahNameFonts`, `surahNameCode`, `resolveSurahName`, and `type SurahNameFontId` next to the existing surah-name exports.

- [ ] **Step 4: Extend the hook test**

Add:
```ts
it("loads the selected surah-name face", async () => {
  const { result } = renderHook(() => useFonts("hafs-tanzil-unicode", 2, undefined, "qul"));
  await waitFor(() => expect(result.current.ready).toBe(true));
  expect(loadSurahNameFont).toHaveBeenCalledWith("qul");
});

it("reloads when the face changes", async () => {
  const { result, rerender } = renderHook(
    ({ face }: { face: "v4" | "qul" }) => useFonts("hafs-tanzil-unicode", 2, undefined, face),
    { initialProps: { face: "v4" as const } },
  );
  await waitFor(() => expect(result.current.ready).toBe(true));
  rerender({ face: "qul" });
  await waitFor(() => expect(loadSurahNameFont).toHaveBeenCalledWith("qul"));
});
```
Update the mock to forward its argument: `loadSurahNameFont: (id?: string) => loadSurahNameFont(id)`.

- [ ] **Step 5: Run the RN tests**

Run: `npx vitest run src/view/rn`
Expected: all pass, including the two new header tests and two new hook tests.

- [ ] **Step 6: Commit**

```bash
git add src/view/rn
git commit -m "feat(view-rn): draw surah headers in the selected face"
```

---

### Task 4: Web view takes a face (fallback header only)

**Files:**
- Modify: `src/view/react/index.tsx`
- Modify: `src/view/react/line.tsx`
- Test: `src/view/react/__tests__/line.test.tsx`

**Interfaces:**
- Consumes: `resolveSurahName`, `SurahNameFontId`.
- Produces: `OpenQuranViewProps.surahNameFont?: SurahNameFontId`.

- [ ] **Step 1: Write the failing test**

The file has a `renderLine(fontVariant?)` helper and a `line` fixture. Widen the helper to accept an options object (`{ fontVariant?, line?, surahNameFont?, ornamentStyle? }`) without changing the existing call sites' behaviour, then add:

```tsx
const headerLine: LineLayout = {
  ...line,
  lineType: "header",
  surahNumber: 2,
  words: [],
};

it("draws the fallback header in the selected face and code", () => {
  const { container } = renderLine({ line: headerLine, ornamentStyle: "none", surahNameFont: "qul" });
  const label = container.querySelector('[dir="rtl"] span, span');
  expect(container.textContent).toContain("surah-002");
  const styled = Array.from(container.querySelectorAll("span")).find((el) =>
    (el as HTMLElement).style.fontFamily.includes("SurahNameQul"),
  );
  expect(styled).toBeTruthy();
});
```

`ornamentStyle="none"` forces `resolvedOrnamentStyle` undefined, which is the fallback branch.

- [ ] **Step 2: Run it and watch it fail**

Run: `npx vitest run src/view/react/__tests__/line.test.tsx`
Expected: FAIL, renders `surah002` in the old family.

- [ ] **Step 3: Implement**

`Line` takes `surahNameFont?: SurahNameFontId`. In the asset-less header branch:

```tsx
const name = resolveSurahName(surahNameFont, line.surahNumber ?? 0);
const family = surahNameFont ? \`"${name.family}", system-ui, -apple-system, sans-serif\` : '"SurahNameFont", system-ui, -apple-system, sans-serif';
```
Render `name.code` (or the existing prop) with that family. Leave the ornament branch untouched.

`index.tsx` adds the prop, calls `loadSurahNameFont(surahNameFont)` in the existing mount effect, re-runs that effect when the prop changes, and passes it to `Line`.

- [ ] **Step 4: Run the web tests**

Run: `npx vitest run src/view/react`
Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add src/view/react
git commit -m "feat(view-web): fallback surah header follows the selected face"
```

---

### Task 5: Playground settings on @expo/ui

**Files:**
- Create: `playground/rn-expo/settings-screen.tsx`
- Create: `playground/rn-expo/header-preview.tsx`
- Modify: `playground/rn-expo/App.tsx`
- Modify: `playground/rn-expo/package.json` only if `@expo/ui` needs moving (it is already listed)

**Interfaces:**
- Consumes: `surahNameFont`, `listSurahNameFonts`, `resolveSurahName`, `loadSurahNameFont` from `open-quran-view/view/rn`.
- Produces: a self-contained Settings tab component:
  ```tsx
  type SettingsScreenProps = {
    language: Language; theme: ThemeChoice; numbers: NumberingSystem;
    layout: MushafLayout; fontVariant?: string; ornament: OrnamentChoice;
    page: number; surahNameFont: SurahNameFontId;
    resolvedTheme: "light" | "dark";
    strings: Copy;                    // existing STRINGS[language]
    onLanguage: (v: Language) => void;
    onTheme: (v: ThemeChoice) => void;
    onNumbers: (v: NumberingSystem) => void;
    onLayout: (v: MushafLayout) => void;
    onFontVariant: (v: string) => void;
    onOrnament: (v: OrnamentChoice) => void;
    onPage: (v: number) => void;
    onSurahNameFont: (v: SurahNameFontId) => void;
  };
  ```

- [ ] **Step 1: First composition check (do this before the full page)**

Add a throwaway `Host` + `FieldGroup` + `FieldGroup.Section` + one `ListItem` whose trailing is a `Switch`, and one section whose only child is `<RNHostView style={{ height: 72 }}>` containing a React Native `Text` in `SurahNameFont` (`surah002`).

Build and run on the Pixel emulator:

```bash
yarn build
yarn workspace rn-expo start --android
```

Success: the grouped card renders, the switch toggles, and the calligraphic text is visible inside the section. If the `RNHostView` paints at zero height, give it an explicit `height` and re-check once; if it still fails, put the preview in its own `Host` above the `FieldGroup` and record that in the spec. Do not build the rest of the page until this passes.

- [ ] **Step 2: Add the state, storage and prop**

In `App.tsx`: `const [surahNameFont, setSurahNameFont] = useState<SurahNameFontId>("v4")`, storage key `open-quran-view.rn.headerFont`, restore with validation against `listSurahNameFonts()`, write in the existing `multiSet`. Pass `surahNameFont` to `OpenQuranViewRN` and use `resolveSurahName(surahNameFont, surahNumber)` for the top-bar family and code.

Load all three faces once on app start so the preview has them:
```ts
useEffect(() => { void Promise.all(listSurahNameFonts().map((font) => loadSurahNameFont(font.id))).catch(() => {}); }, []);
```

- [ ] **Step 3: Build the preview component**

`header-preview.tsx` exports a React Native view: a bordered strip with `surah002` drawn three times, one per face, each row pressable, the active row marked with the app's ink colour and a check. Props: `value: SurahNameFontId`, `onChange`, `theme`. It renders entirely in React Native so the calligraphic fonts work.

- [ ] **Step 4: Build the settings screen**

Structure:

```tsx
<Host style={{ flex: 1 }} colorScheme={resolvedTheme} seedColor="#25313d" layoutDirection={language === "ar" ? "rightToLeft" : "leftToRight"}>
  <FieldGroup>
    <FieldGroup.Section title={strings.preview}>
      <RNHostView style={{ height: 96 }}><HeaderStrip .../></RNHostView>
    </FieldGroup.Section>
    <FieldGroup.Section title={strings.headerFace}>
      <RNHostView style={{ height: 168 }}><FacePicker .../></RNHostView>
    </FieldGroup.Section>
    <FieldGroup.Section title={strings.edition}>
      {/* ListItem + Picker per setting */}
    </FieldGroup.Section>
    ...
  </FieldGroup>
</Host>
```

Each setting row:
```tsx
<ListItem supportingText={hint}>
  {label}
  <ListItem.Trailing>
    <Picker selectedValue={value} onValueChange={onChange} accessibilityLabel={label}>
      {options.map((o) => <Picker.Item key={o.id} label={o.label} value={o.id} />)}
    </Picker>
  </ListItem.Trailing>
</ListItem>
```

Rows: Edition, Text face (or the printed-page supporting text when `listFontVariants` is empty), Ornaments, Theme, Language, Numbers, Page. The Page row is the one exception: a `ListItem` whose trailing `RNHostView` holds the existing arrows + `TextInput` + "of 604" control, factored out of `App.tsx` unchanged.

Add the new strings to `Copy` and both `STRINGS` entries: `preview`, `headerFace`, `headerFaceHint` (mentions the Al-Fatiha fallback), `qulAttribution`.

- [ ] **Step 5: Run the screen on the emulator**

```bash
yarn build
yarn workspace rn-expo start --android
```

Check, in both light and dark:
- rows render as native grouped cards with rounded ends;
- each picker opens and selects;
- the preview repaints the header in the chosen face;
- choosing QUL then opening page 1 shows the v4 Fatiha header, not tofu;
- the top bar follows the chosen face;
- the page stepper still works;
- rotating language to العربية mirrors the rows and the labels.

- [ ] **Step 6: Lint**

Run: `npx eslint src playground/rn-expo`
Expected: no new errors.

- [ ] **Step 7: Commit**

```bash
git add playground/rn-expo
git commit -m "feat(playground): native settings cards and a surah-name face picker"
```

---

### Task 6: Licensing and attribution

**Files:**
- Modify: `THIRD-PARTY-NOTICES.md`
- Modify: `playground/rn-expo/settings-screen.tsx` (about line inside Settings, or the About tab)

**Interfaces:**
- Consumes: the descriptor table from Task 1.
- Produces: nothing code-facing.

- [ ] **Step 1: Update the notices**

Replace the single unverified surah-name row with three rows:

| Face | File | Origin | Licence |
|------|------|--------|---------|
| `surah-name-v4` | `surah-name-v4.ttf/.woff2` | not recorded | unverified |
| `surah-name-v2` | `surah-name-v2.ttf` | `https://fonts.quran.ws/fonts/surah-name-v2` | KFGQPC |
| `header-surah-name` | `header-surah-name.ttf/.woff2` | `https://qul.tarteel.ai/resources/font/surah-name-header-font` | CC BY 4.0 — QUL, designed by Naveed Ahmad and Muath Ahmed Ibn-Hassan |

Record the sha256 values captured in Task 1 next to each file.

- [ ] **Step 2: Add visible attribution**

One line at the bottom of the Settings tab (inside a final `FieldGroup.Section`): "Surah header faces: QUL, CC BY 4.0 · Naveed Ahmad, Muath Ahmed Ibn-Hassan." Arabic counterpart in `STRINGS.ar`.

- [ ] **Step 3: Commit**

```bash
git add THIRD-PARTY-NOTICES.md playground/rn-expo
git commit -m "docs: record the surah-name faces and QUL attribution"
```

---

## Self-review notes

- Spec coverage: registry (T1), statics + loaders (T2), RN (T3), web (T4), settings + preview + theme + stepper (T5), licensing (T6).
- The spec's "verify RNHostView inside a section first" is Task 5 step 1.
- No task edits generated statics by hand; T2 regenerates.
- Type names used in later tasks match T1 exactly (`SurahNameFontId`, `resolveSurahName`, `listSurahNameFonts`).
