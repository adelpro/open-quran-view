# Pack model v2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Separate a layout into independently versioned text and font packs, and let a Unicode layout render the same text with more than one typeface.

**Architecture:** A layout descriptor stops owning bytes and becomes three references: `text` (page chunks + index + bismillah), `fonts.text` (a font pack with a strategy and, for single-face packs, variants), and an optional `fonts.ayah`. Loaders resolve through the descriptor; nothing derives a path from a layout id.

**Tech Stack:** TypeScript, tsup, vitest, tsx build scripts, `opentype.js` for font coverage.

**Spec:** `docs/architecture/package-layout.md` (facets, pack contract, delivery). This plan extends it with the text/font split and variants; the decisions it adds are recorded in "Decisions" below.

## Decisions

1. **Text pack ids are content identities, not layout ids.** `hafs-v2` and `hafs-v4` share `hafs-madani-604` because their 604 chunks and index are byte-identical (verified: every chunk SHA-256 matches). `hafs-unicode` has its own text (`hafs-madani-604-unicode`).
2. **Font packs are keyed by font set, not layout.** `hafs-qcf-v2-pages`, `hafs-qcf-v4-pages`, `hafs-unicode-text`, `ayah-quran-2`.
3. **Roles are separate from variants.** `text` may have alternatives; `ayah` (marker digits) and the surah-name face do not. A text variant never replaces the marker face.
4. **Variants are only legal for `encoding: "unicode"`.** QCF layouts encode private-use glyph ids that are font-bound; a variant request on them is ignored with one warning.
5. **The current `hafs-unicode` face is DigitalKhatt Madina.** Its committed bytes are SHA-256 `1df4fbe15aeba013a7ce7fcc89cddba1e5ba3798e451dca7aec7bdd53b442aae`, identical to open-tarteel's `public/fonts/digitalkhatt-madina.otf`. Name the variant `digitalkhatt-madina`; keep the CSS family `DigitalKhatt` so rendering does not change.
6. **Second variant: `amiri` (plain Amiri).** This mirrors open-tarteel's `scripture-font` set, which is `amiri` | `digitalkhatt` | `warsh`; its own test asserts the loaded face is Amiri, never "Amiri Quran". Source `https://raw.githubusercontent.com/google/fonts/main/ofl/amiri/Amiri-Regular.ttf`, 431,116 bytes, SHA-256 `ab391c4147d054c48976e98322ad0eefe1427aa0e0502a12a4c75d80a70cfcd7`; licence `https://raw.githubusercontent.com/google/fonts/main/ofl/amiri/OFL.txt`, 4,389 bytes, SHA-256 `72de68e5954f4fdd24702292ef5a32f003ca960ec9330dc86e5eefb5dffb9b22`.

## Global Constraints

- Layout ids are public API and never renamed; additions are type-checked.
- Hafs output stays visually identical: same page bytes, same default face, same line grouping.
- A path is never built from a layout id. Resolve `layout -> descriptor -> pack id`.
- KFGQPC fonts are never converted, subset or format-shifted (EULA). This plan does not touch them; Plan 2 adds one.
- RN modules must not import `fetch`, `TextDecoder`, `FontFace` or `import.meta.url`.
- Every task ends with `npx vitest run`, `npx eslint src` and `npx tsup` green.
- No changes to `open-tarteel`.

## Review Focus

1. **Shared text pack, divergent bounds.** Two layouts point at one text pack; a page-number request must be bounded by the pack's `pageCount`, and an index/page-count disagreement must fail a test rather than return a wrong page.
2. **`fontVariant` on a glyph layout.** A consumer on `hafs-v2` passes `font-variant="amiri-quran"`. Expected: ignore it, log once, render exactly as before.
3. **A variant that misses Quranic marks.** Amiri or a future face lacking `U+06E5`/`U+06E6` must be caught by `coverage.missing` at build time; silently falling back mid-word is the failure this exists to prevent.
4. **A page whose first line is not text.** Pages start with `header` (and often `bismillah`) lines that have no `metadata.verseKey`. Verse lookup, first/last-verse helpers and bismillah substitution must not read it blindly.
5. **Ayah space.** Asking a Hafs layout for a verse that only exists in Warsh numbering (or the reverse) must return `null`; no shared metadata may answer it.

---

### Task 1: Text packs keyed by content

**Files:**
- Move: `src/data/pages/hafs-v2` → `src/data/packs/text/hafs-madani-604`
- Move: `src/data/pages/hafs-unicode` → `src/data/packs/text/hafs-madani-604-unicode`
- Delete: `src/data/pages/hafs-v4` (byte-identical to hafs-v2; verified)
- Modify: `src/registry/types.ts`, `src/registry/layouts.ts`
- Modify: `src/core/packs.ts`, `src/core/data-loader.ts`, `src/core/lookup.ts`, `src/core/bismillah.ts`, `src/core/index.ts`
- Modify: `scripts/build-page-chunks.ts`, `scripts/generate-static-data.ts`, `scripts/generate-static-data-rn.ts`, `scripts/fetch-pages.ts`, `scripts/build-tajweed.ts` (see step 4), `scripts/scrape-word-tafseer.ts`, `src/test/setup.ts`, `tsup.config.ts`
- Test: `src/core/pack.test.ts`

**Interfaces:**
- Consumes: phase-1 registry, `PackManifest`/`PackIndex`, `loadPage`.
- Produces:
  - `PackRef = { id: string; version: string }`
  - `LayoutDescriptor.text: PackRef`
  - `getTextPackBaseUrl(packId: string): string` (ends in `/`)
  - `getPackBaseUrl(layout: string): string` — compatibility shim resolving `layout -> text.id`
  - `getTextPackId(layout: string): string`
  - `PackManifest.public: boolean` — publishable only when true and every source licence is declared. Default `true`, sourced from `scripts/pack-sources.ts` (`public` per pack, absent means true).

- [ ] **Step 1: Write the failing test**

Add to `src/core/pack.test.ts`:

```ts
it("points both QCF layouts at one text pack", () => {
  expect(getLayout("hafs-v2")!.text.id).toBe("hafs-madani-604");
  expect(getLayout("hafs-v4")!.text.id).toBe("hafs-madani-604");
  expect(getLayout("hafs-unicode")!.text.id).toBe("hafs-madani-604-unicode");
  expect(getTextPackBaseUrl("hafs-madani-604")).toMatch(
    /\/src\/data\/packs\/text\/hafs-madani-604\/$/,
  );
});

it("bounds pages by the shared pack, not the layout id", async () => {
  serveDisk();
  expect(await loadPage("hafs-v4", 604)).not.toBeNull();
  expect(await loadPage("hafs-v4", 605)).toBeNull();
  expect((await getFirstVerseOfPage(1, "hafs-v2"))!.verse).toBe(1);
});

it("ships one copy of the shared QCF text", () => {
  const root = join(process.cwd(), "src/data");
  expect(existsSync(join(root, "packs/text/hafs-madani-604/pages/001.json"))).toBe(true);
  expect(existsSync(join(root, "pages"))).toBe(false);
  expect(existsSync(join(root, "packs/text/hafs-madani-604-unicode/pages/604.json"))).toBe(true);
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run src/core/pack.test.ts`
Expected: FAIL — `getLayout(...).text` is undefined and `src/data/packs` does not exist.

- [ ] **Step 3: Move the data and change the descriptor**

```bash
mkdir -p src/data/packs/text
git mv src/data/pages/hafs-v2 src/data/packs/text/hafs-madani-604
git mv src/data/pages/hafs-unicode src/data/packs/text/hafs-madani-604-unicode
git rm -r src/data/pages/hafs-v4
```

In `src/registry/types.ts`, replace the old `pack: PackRef` field with:

```ts
text: PackRef;
```

and drop the `path` field from `PackRef` (it is now derived).

In `src/registry/layouts.ts`, set `text: { id: "hafs-madani-604", version: "1.0.0" }` for both QCF layouts and `{ id: "hafs-madani-604-unicode", version: "1.0.0" }` for `hafs-unicode`.

- [ ] **Step 4: Resolve every path through the descriptor**

In `src/core/packs.ts`:

```ts
export function getTextPackBaseUrl(packId: string): string;
export function getTextPackId(layout: string): string; // requireLayout(layout).text.id
export function getPageChunkUrl(layout: string, page: number): string; // uses getTextPackId
export function getPackIndexUrl(layout: string): string;
export function getPackManifestUrl(layout: string): string;
```

Keep `getPageChunkUrl`/`getPackIndexUrl`/`getPackManifestUrl` taking a **layout id** (their public signature), resolving the pack id internally. `setDataBaseUrl` still prefixes `<base>/<packId>/`.

In `scripts/build-page-chunks.ts`, read/write `src/data/packs/text/<packId>/`; keep `EXPECTED` keyed by text pack id (`hafs-madani-604`, `hafs-madani-604-unicode`). When `hafs-madani-604` is rebuilt, it is one pack, not two.

In `scripts/generate-static-data.ts`, emit:

```ts
export const staticData = {
  textPacks: {
    "hafs-madani-604": new URL("../../data/packs/text/hafs-madani-604/manifest.json", import.meta.url)
      .href.replace(/manifest\.json$/, ""),
    "hafs-madani-604-unicode": "…",
  },
  // metadata, shared, assets, tajweed unchanged
} as const;
export function getTextPackBaseUrl(packId: string): string;
export function getPackBaseUrl(layout: string): string; // resolves layout -> text id
export function getPagesUrl(layout: string): string; // alias of getPackBaseUrl
```

`scripts/generate-static-data-rn.ts` iterates `LAYOUT_IDS`, resolves each layout's `text.id`, and emits one `index` thunk plus one page thunk per **pack**, emitting a shared pack block the layouts reference:

```ts
export const staticData = {
  textPacks: {
    "hafs-madani-604": { index: () => require(…), pages: { "001": () => require(…), … } },
  },
  layouts: {
    "hafs-v2": () => staticData.textPacks["hafs-madani-604"],
    "hafs-v4": () => staticData.textPacks["hafs-madani-604"],
  },
} as const;
```

In `src/core/data-loader.rn.ts`, resolve `staticData.layouts[layout]()`.

In `tsup.config.ts`, copy `src/data/packs` to `dist/data/packs` and stop copying `src/data/pages`.

Phase 1 left four readers pointing at the deleted monolith. Fix them here, in the same commit:

- `scripts/fetch-pages.ts` writes to `src/data/packs/text/<packId>/pages.json`: `hafs-madani-604` for both QCF layouts (mushaf 1 is fetched once) and `hafs-madani-604-unicode` for mushaf 5.
- `scripts/build-tajweed.ts` reads the 604 files in `src/data/packs/text/hafs-madani-604-unicode/pages/` and concatenates them (same order), instead of `pages.json`.
- `scripts/scrape-word-tafseer.ts` reads the same chunks for its validation step.
- `src/test/setup.ts` matches `/pages/` chunk URLs instead of `/pages.json`; keep the fixture shape it returns.

- [ ] **Step 5: Regenerate, test, build**

```bash
npx tsx scripts/build-page-chunks.ts --check
npx tsx scripts/generate-static-data.ts
npx tsx scripts/generate-static-data-rn.ts
npx vitest run
npx eslint src
npx tsup
```

Expected: all green; `hafs-madani-604` has 604 chunks; no `src/data/pages`.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "refactor: key text packs by content, share the QCF pack"
```

---

### Task 2: Font packs with manifests

**Files:**
- Move: `src/data/fonts/hafs-v2` → `src/data/packs/fonts/hafs-qcf-v2-pages/web`
- Move: `src/data/fonts/hafs-v2-ttf` → `src/data/packs/fonts/hafs-qcf-v2-pages/rn`
- Move: `src/data/fonts/hafs-v4` → `src/data/packs/fonts/hafs-qcf-v4-pages/web`
- Move: `src/data/fonts/hafs-v4-ttf` → `src/data/packs/fonts/hafs-qcf-v4-pages/rn`
- Move: `src/data/fonts/hafs-unicode/digitalkhatt.otf` → `src/data/packs/fonts/hafs-unicode-text/digitalkhatt-madina.otf`
- Move: `src/data/fonts/hafs-unicode/AyatQuran2-PVKGm.ttf` → `src/data/packs/fonts/ayah-quran-2/ayat-quran-2.ttf`
- Create: `scripts/build-font-packs.ts`, `scripts/font-sources.ts`, `src/core/font-packs.ts`
- Modify: `src/registry/types.ts`, `src/registry/layouts.ts`, `src/core/font-loader.ts`, `src/core/font-loader.rn.ts`, `src/core/index.ts`, `src/core/index.rn.ts`
- Modify: `scripts/generate-static-fonts.ts`, `scripts/generate-static-fonts-rn.ts`, `tsup.config.ts`
- Test: `src/core/font-packs.test.ts`

**Interfaces:**
- Consumes: `PackRef`, `getTextPackBaseUrl`, `EXPECTED` totals.
- Produces:

```ts
export type FontVariant = {
  id: string;
  label: string;
  family: string;
  file: string;
  format: "otf" | "ttf" | "woff2";
  sha256: string;
  bytes: number;
  license: string;
  coverage?: { required: number; present: number; missing: string[] };
  selectable?: boolean;
};

export type FontPackManifest =
  | {
      pack: string; version: string; format: 1; strategy: "per-page";
      files: { page: number; platform: "web" | "rn"; file: string; sha256: string; bytes: number }[];
      sources: PackSource[];
    }
  | {
      pack: string; version: string; format: 1; strategy: "single"; role: "text" | "ayah";
      default: string; variants: FontVariant[]; sources: PackSource[];
    };

export function getFontPackBaseUrl(packId: string): string;
export function loadFontPack(ref: PackRef): Promise<FontPackManifest | null>;
export function pickFontVariant(manifest: FontPackManifest, requested?: string): FontVariant;
```

- [ ] **Step 1: Write the failing test**

```ts
it("ships a manifest for every referenced font pack", async () => {
  for (const layout of LAYOUT_IDS) {
    const d = getLayout(layout)!;
    for (const ref of [d.fonts.text, d.fonts.ayah].filter(Boolean)) {
      const manifest = JSON.parse(
        readFileSync(packFile(ref!.id, "manifest.json"), "utf8"),
      ) as FontPackManifest;
      expect(manifest.pack).toBe(ref!.id);
      expect(manifest.version).toBe(ref!.version);
      if (manifest.strategy === "single") {
        expect(manifest.variants.some((v) => v.id === manifest.default)).toBe(true);
      }
    }
  }
});

it("hashes every font file it lists", () => {
  // walk files[] / variants[] and compare sha256 + bytes on disk
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run src/core/font-packs.test.ts`
Expected: FAIL — no `src/data/packs/fonts`.

- [ ] **Step 3: Move the fonts and declare the packs**

```ts
// src/registry/layouts.ts
"hafs-v2":       fonts: { text: { id: "hafs-qcf-v2-pages", version: "1.0.0", strategy: "per-page" } },
"hafs-v4":       fonts: { text: { id: "hafs-qcf-v4-pages", version: "1.0.0", strategy: "per-page" } },
"hafs-unicode":  fonts: {
  text: { id: "hafs-unicode-text", version: "1.0.0", strategy: "single" },
  ayah: { id: "ayah-quran-2", version: "1.0.0" },
},
```

`FontRef = PackRef & { strategy: "per-page" | "single" }`.

- [ ] **Step 4: Generate and verify the manifests**

`scripts/build-font-packs.ts` reads `scripts/font-sources.ts` (pack id → files, role, platform, licence, upstream URL), computes `sha256`/`bytes`, writes `manifest.json` per pack, and exits non-zero if a file is missing or a pack id has no source entry. Add `yarn generate:font-packs`.

`src/core/font-packs.ts` implements the three exports above. `scripts/generate-static-data.ts` also emits the pack roots so `getFontPackBaseUrl` and `getTajweedPackBaseUrl` live next to `getTextPackBaseUrl`:

```ts
export const staticData = {
  textPacks: { … },
  fontPacks: { "hafs-qcf-v2-pages": "…/data/packs/fonts/hafs-qcf-v2-pages/", … },
  tajweedPacks: {},
} as const;
```

- [ ] **Step 5: Wire loaders and static generators**

`font-loader.ts`: `loadFont(layout, page)` resolves `fonts.text`; per-page => URL `<base>/web/p{page}.woff2`; single => the default variant file URL. Keep the public signature.

`generate-static-fonts.ts` emits, per pack:
- per-page: `{ [page]: new URL("…/web/p{page}.woff2", import.meta.url).href }`
- single: `{ [variantId]: new URL("…/<file>", import.meta.url).href }`

`generate-static-fonts-rn.ts` mirrors it with `.rn` thunks into `…/rn/p{page}.ttf`.

`tsup.config.ts`: copy `src/data/packs/fonts` to `dist/data/packs/fonts`; drop `copyTtfFonts` and the old font dirs.

- [ ] **Step 6: Test, build, commit**

```bash
npx vitest run && npx eslint src && npx tsup
git add -A
git commit -m "refactor: ship fonts as manifest-backed packs"
```

---

### Task 3: Variants, coverage and the second face

**Files:**
- Modify: `scripts/build-font-packs.ts`, `scripts/font-sources.ts`
- Create: `src/data/packs/fonts/hafs-unicode-text/Amiri-Regular.ttf` and `OFL.txt` (downloaded and verified by the builder)
- Modify: `src/registry/layouts.ts` (only if a default variant id changes)
- Test: `src/core/font-packs.test.ts`

**Interfaces:**
- Consumes: `FontPackManifest`, `FontVariant`, `pickFontVariant`.
- Produces: `FontVariant.coverage` and `selectable`; `pickFontVariant(manifest, requested)` returns `manifest.default` for an unknown id **or an unselectable variant**, and records the warning once.

- [ ] **Step 1: Write the failing test**

```ts
it("covers every codepoint the text pack uses", () => {
  const required = textCodepoints("hafs-madani-604-unicode"); // excludes charType "end"
  for (const variant of singleVariants("hafs-unicode-text")) {
    const coverage = variant.coverage!;
    expect(coverage.required).toBe(required.size);
    expect(coverage.present).toBe(coverage.required - coverage.missing.length);
    // The default face is known-incomplete (see Step 3), so completeness is
    // asserted for every *selectable* variant rather than for every variant.
    if (variant.selectable !== false) {
      expect(coverage.missing, variant.id).toEqual([]);
    }
  }
});

it("marks an incomplete face unselectable and records its missing marks", () => {
  const variants = singleVariants("hafs-unicode-text");
  const digitalKhatt = variants.find((v) => v.id === "digitalkhatt-madina")!;
  const amiri = variants.find((v) => v.id === "amiri")!;
  expect(digitalKhatt.coverage!.missing).toEqual([
    "U+0656", "U+0657", "U+065E", "U+06E4", "U+06EA",
  ]);
  expect(digitalKhatt.selectable).toBe(false);
  expect(amiri.coverage!.missing).toEqual([]);
  expect(amiri.selectable).toBe(true);
});

it("falls back to the default for an unknown variant", () => {
  const manifest = loadManifestSync("hafs-unicode-text");
  expect(pickFontVariant(manifest, "does-not-exist").id).toBe("digitalkhatt-madina");
  expect(pickFontVariant(manifest, "amiri").id).toBe("amiri");
});

it("never selects an unselectable variant", () => {
  const manifest = loadManifestSync("hafs-unicode-text");
  const broken = {
    ...manifest,
    variants: manifest.variants.map((v) => ({ ...v, selectable: false })),
  };
  expect(pickFontVariant(broken, "amiri").id).toBe("digitalkhatt-madina");
});
```

- [ ] **Step 2: Run it and confirm it fails**

Expected: FAIL — no `coverage`, no `amiri` variant.

- [ ] **Step 3: Add the Amiri source and the coverage pass**

`scripts/font-sources.ts` gains:

```ts
{
  pack: "hafs-unicode-text", role: "text", id: "amiri", label: "Amiri",
  family: "Amiri", format: "ttf",
  url: "https://raw.githubusercontent.com/google/fonts/main/ofl/amiri/Amiri-Regular.ttf",
  sha256: "ab391c4147d054c48976e98322ad0eefe1427aa0e0502a12a4c75d80a70cfcd7",
  bytes: 431116, license: "OFL-1.1",
  licenseUrl: "https://raw.githubusercontent.com/google/fonts/main/ofl/amiri/OFL.txt",
}
```

`build-font-packs.ts` downloads a variant only when the file is absent, verifies the pinned SHA, then computes coverage from the font's `cmap`: check every codepoint in the text pack's `charType === "word"` text. Write `coverage` and set `selectable: false` when `missing.length > 0`.

**Known data fact (verified, cause identified):** the committed `digitalkhatt-madina.otf` has no glyphs for `U+0656`, `U+0657`, `U+065E`, `U+06E4`, `U+06EA`, which the Unicode pack uses 6,670 times. The cause is an encoding mismatch, not a broken binary: the pack is **QPC Hafs** text (`word.text_qpc_hafs`), DigitalKhatt is built for the **Tanzil Uthmani** encoding, and every DigitalKhatt variant on upstream `master` (including the 2.4 MB HarfBuzz `madina.otf`) lacks the same five codepoints. Chrome's own per-node font report confirms it: Tanzil-encoded words render 100% in DigitalKhatt, QPC-encoded words split into DigitalKhatt + system font. Full measurements: `docs/` evaluation in the personal workspace (`hafs-text-fonts-evaluation.md`).

The face is therefore recorded as incomplete and unselectable, yet it stays the default so rendering does not change: the web stack falls back to `"Scheherazade New", "Amiri"` for those marks, and `pickFontVariant` still returns the default for the default id. The build fails only when **no** variant is complete, and warns when the incomplete face is the default. OpenType.js 1.3.4 cannot parse DigitalKhatt's CFF2 outlines, so read the `cmap` from the SFNT table directory instead of `opentype.parse`.

Variant ids for `hafs-unicode-text`: `digitalkhatt-madina` (default, family `DigitalKhatt`, file `digitalkhatt-madina.otf`) and `amiri` (family `Amiri`).

- [ ] **Step 4: Test, build, commit**

```bash
npx tsx scripts/build-font-packs.ts
npx vitest run && npx eslint src && npx tsup
git add -A
git commit -m "feat: add font variants with codepoint coverage"
```

---

### Task 4: `fontVariant` across the three views

**Files:**
- Modify: `src/core/font-packs.ts`, `src/core/font-loader.ts`, `src/core/font-loader.rn.ts`, `src/core/index.ts`, `src/core/index.rn.ts`
- Modify: `src/view/react/index.tsx`, `src/view/react/line.tsx`, `src/view/web/index.ts` (attribute `font-variant`), `src/view/rn/index.tsx`, `src/view/rn/hooks/use-fonts.ts`
- Test: `src/view/rn/hooks/__tests__/use-fonts.test.ts`, `src/core/font-packs.test.ts`

**Interfaces:**
- Consumes: `pickFontVariant`, `loadFontPack`.
- Produces:
  - `loadFont(layout: MushafLayout, page: number, variant?: string): Promise<string>` — returns the resolved family name (was `void`).
  - `getFontFamily(layout: MushafLayout, variant?: string): Promise<string>`.
  - React/RN prop `fontVariant?: string`; web attribute `font-variant`.
  - `Line` prop `textFontFamily: string` replaces the `mushafLayout === "hafs-unicode"` branch.

- [ ] **Step 1: Write the failing test**

```ts
it("ignores a variant on a glyph layout", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  expect(await getFontFamily("hafs-v2", "amiri")).toBe("QuranFont");
  await getFontFamily("hafs-v2", "amiri");
  expect(warn).toHaveBeenCalledTimes(1);
  warn.mockRestore();
});

it("uses the requested variant on a Unicode layout", async () => {
  expect(await getFontFamily("hafs-unicode", "amiri")).toBe("Amiri");
  expect(await getFontFamily("hafs-unicode")).toBe("DigitalKhatt");
});
```

- [ ] **Step 2: Run it and confirm it fails**

Expected: FAIL — `getFontFamily` is not exported.

- [ ] **Step 3: Implement resolution and thread the family**

`getFontFamily` resolves the descriptor: `strategy === "per-page"` => `"QuranFont"` (warn once if a variant was requested); `"single"` => `pickFontVariant(manifest, variant).family`. Cache the manifest per pack id.

Two rules that follow from Task 3's incomplete default:

- A variant picker lists the **default plus every selectable variant**, never selectable variants alone. Otherwise the list shows only `Amiri` while the page renders `DigitalKhatt`. An unselectable variant that is not the default is either hidden or shown disabled with its `coverage.missing` count.
- `selectable: false` means "do not offer this as a choice"; it does not mean "unrenderable". `pickFontVariant` still returns the default, so `fontVariant="digitalkhatt-madina"` must behave exactly like no variant at all.

RN has no CSS fallback stack, so the web mitigation (falling back to `"Scheherazade New", "Amiri"` per missing mark) does not exist there. RN's `useFonts` must therefore be the place that decides what an incomplete default means on device, and the decision belongs in the report, not in silent behaviour.

In `line.tsx`, replace the layout comparison with `fontFamily: textFontFamily` for non-marker words; keep `"AyatMarker"` first in the marker stack. In `react/index.tsx`, `fontVariant` is a prop, `loadFont`'s returned family is stored in state and passed down. The web component reflects `font-variant` to the React prop. RN's `useFonts` takes the variant, loads the matching asset, and exposes the family.

- [ ] **Step 4: Test, build, commit**

```bash
npx vitest run && npx eslint src && npx tsup
git add -A
git commit -m "feat: fontVariant prop for Unicode layouts"
```

---

### Task 5: Bismillah as pack data

**Files:**
- Modify: `scripts/build-page-chunks.ts` (write `bismillah.json` per text pack)
- Modify: `src/core/bismillah.ts`
- Test: `src/core/pack.test.ts`

**Interfaces:**
- Produces: `BismillahFile = { source: string; words: Word[] }` in each text pack; `getBismillahWords(layout)` reads it and caches per layout.

- [ ] **Step 1: Write the failing test**

```ts
it("stores the basmala in the pack and serves it per layout", async () => {
  const file = JSON.parse(readFileSync(packFile("hafs-madani-604", "bismillah.json"), "utf8"));
  expect(file.words).toHaveLength(4);
  expect(file.words[0]).toMatchObject({ surah: 1, verse: 1, position: 1 });
  serveDisk();
  expect(await getBismillahWords("hafs-v2")).toEqual(file.words);
});
```

- [ ] **Step 2: Run it and confirm it fails**

Expected: FAIL — `bismillah.json` missing.

- [ ] **Step 3: Generate and read it**

`build-page-chunks.ts` writes, from page 1's 1:1 words, and only when the pack has no `bismillah.json` yet (the Warsh builder supplies its own):

```json
{ "source": "1:1", "words": [ /* the first four charType "word" Word objects */ ] }
```

`getBismillahWords(layout)` fetches `<pack>/bismillah.json`; on failure it logs once and returns `[]`. Keep the per-layout cache and `clearBismillahCache`.

- [ ] **Step 4: Test, build, commit**

```bash
npx tsx scripts/build-page-chunks.ts --keep && rm src/data/packs/text/*/pages.json
npx vitest run && npx eslint src && npx tsup
git add -A
git commit -m "feat: read the basmala from the text pack"
```

---

### Task 6: Metadata per ayah space

**Files:**
- Move: `src/data/metadata/surahs.json` → `src/data/metadata/surahs-hafs-6236.json`
- Move: `src/data/metadata/juz.json` → `src/data/metadata/juz-hafs-6236.json`
- Modify: `scripts/fetch-metadata.ts`, `scripts/generate-static-data.ts`
- Modify: `src/core/data-loader.ts`, `src/core/lookup.ts`, `src/core/index.ts`
- Test: `src/core/pack.test.ts`

**Interfaces:**
- Produces:
  - `loadSurahs(ayahSpace?: AyahSpace): Promise<Surah[]>`
  - `loadJuzs(ayahSpace?: AyahSpace): Promise<Juz[]>`
  - `getSurah(id: number, ayahSpace?: AyahSpace): Promise<Surah | null>`
  - `getMetadataUrl(kind: "surahs" | "juz", ayahSpace: AyahSpace): string`
  - `loadJuzs` for a space with no juz file returns `[]` and logs once.

- [ ] **Step 1: Write the failing test**

```ts
it("does not answer a Warsh verse from Hafs metadata", async () => {
  serveDisk();
  expect(await getSurah(2, "hafs-6236")).toMatchObject({ versesCount: 286 });
  expect(await loadJuzs("warsh-6214")).toEqual([]);
});
```

- [ ] **Step 2: Run it and confirm it fails**

Expected: FAIL — `getSurah` takes one argument; metadata URLs are untyped.

- [ ] **Step 3: Rename, route and guard**

Static data emits:

```ts
metadata: {
  "hafs-6236": { surahs: "…/surahs-hafs-6236.json", juz: "…/juz-hafs-6236.json" },
}
```

Defaults stay `"hafs-6236"` so existing callers are unchanged. `getNavigation` passes `requireLayout(layout).ayahSpace`. A missing space logs once and returns `[]` for juz.

- [ ] **Step 4: Test, build, commit**

```bash
npx vitest run && npx eslint src && npx tsup
git add -A
git commit -m "refactor: key metadata by ayah space"
```