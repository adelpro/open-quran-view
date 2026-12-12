# Multi-riwaya Expansion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship Qalun, Duri, Susi, Shubah and Bazzi as page-exact printed layouts while the npm package keeps only Hafs and Warsh data.

**Architecture:** One layout descriptor + one text pack + one font pack per edition, built from the King Fahd DOCX/TTF pair by a new DOCX-only builder. Packs stay in `src/data/packs` but a derived bundled allowlist keeps them out of `dist/`, both static generators and the publish gate; consumers serve them from a CDN via `setDataBaseUrl`.

**Tech Stack:** TypeScript, tsx, vitest, tsup, opentype.js, Yarn 4, Node 22.

**Spec:** `docs/superpowers/specs/2026-12-12-multi-riwaya-design.md`

## Global Constraints

- King Fahd EULA: fonts are committed unmodified — no WOFF2, no subsetting, no conversion.
- Layout ids are public API: once shipped, never renamed.
- No new runtime dependencies; opentype.js is already a devDependency.
- Every pack total is pinned in `scripts/text-pack-totals.ts` (`EXPECTED`) in the same commit as its data.
- All five editions print 604 pages, 9,046 line records, 114 headers.
- Lint with `npx eslint src` (the `yarn lint` script dies with ENAMETOOLONG).
- Tests: `npx vitest run <path>`.

## Review Focus

- An unbundled layout used without `setDataBaseUrl` must throw a named error, never fetch `undefined/pages/001.json` (Task 10).
- Susi's own verse space (67:31 exists, 6,218 ayat) must not leak into Hafs, nor Hafs' 67:30 into Susi (Task 15).
- Duri's digit-only ayah markers must not treat a non-marker digit token as the end of an ayah (Task 14).
- Shubah and Bazzi print 112 basmala lines; their first ayah must still be numbered 1 and the missing basmala must not shift a page (Tasks 12, 13, 15).
- A KFGQPC face that lacks one codepoint of its edition must fail the build, not ship a pack that draws tofu (Task 8).

---

### Task 1: Bundled-pack derivation

**Files:**
- Modify: `src/registry/types.ts` (LayoutDescriptor)
- Create: `src/registry/bundled.ts`
- Test: `src/registry/bundled.test.ts`

**Interfaces:**
- Produces: `isBundledLayout(id: LayoutId): boolean`, `bundledLayoutIds(): LayoutId[]`, `bundledTextPackIds(): string[]`, `bundledFontPackIds(): string[]`, `isBundledTextPack(id: string): boolean`, `isBundledFontPack(id: string): boolean`.
- Consumes: `LAYOUT_IDS`, `LAYOUTS`.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from "vitest";
import {
  bundledFontPackIds,
  bundledLayoutIds,
  bundledTextPackIds,
  isBundledTextPack,
} from "./bundled";

describe("bundled packs", () => {
  it("bundles the four default layouts", () => {
    expect(bundledLayoutIds()).toEqual([
      "hafs-tanzil-unicode",
      "hafs-madani-unicode",
      "warsh-azraq-qud-unicode",
      "warsh-azraq-madani-unicode",
    ]);
  });

  it("derives text packs from bundled layouts", () => {
    const text = bundledTextPackIds();
    expect(text).toHaveLength(4);
    expect(text).toContain("hafs-tanzil-604");
    expect(text).toContain("warsh-v30-604");
  });

  it("derives deduplicated font packs", () => {
    expect(bundledFontPackIds().sort()).toEqual([
      "ayah-quran-2",
      "hafs-text",
      "warsh-text",
    ]);
  });

  it("treats an unregistered pack as not bundled", () => {
    expect(isBundledTextPack("qalun-v30-604")).toBe(false);
  });
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `npx vitest run src/registry/bundled.test.ts`
Expected: FAIL — cannot resolve `./bundled`.

- [ ] **Step 3: Implement**

Add to `LayoutDescriptor`:

```ts
/**
 * Whether the data ships inside the npm package. Default true. A layout that
 * sets false must be served from a CDN via setDataBaseUrl().
 */
bundled?: boolean;
```

`src/registry/bundled.ts` derives every set from the descriptors (`bundled !== false`), deduplicating with a `Set`, preserving `LAYOUT_IDS` order for layouts.

- [ ] **Step 4: Run the test**

Run: `npx vitest run src/registry/bundled.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/registry/bundled.ts src/registry/bundled.test.ts src/registry/types.ts
git commit -m "feat(registry): derive bundled pack sets from layout descriptors"
```

---

### Task 2: tsup copies only bundled packs

**Files:**
- Modify: `tsup.config.ts` (`copyData`)

**Interfaces:**
- Consumes: `bundledTextPackIds()`, `bundledFontPackIds()`.

- [ ] **Step 1: Change `copyData``**

Replace the recursive copy of `PACKS_SRC` with two loops over `text` and `fonts` that copy only ids from the bundled sets (skip a missing directory).

- [ ] **Step 2: Verify the dist tree**

Run: `yarn build`
Then: `Get-ChildItem dist/data/packs/text | Select-Object Name` → exactly the 4 Hafs/Warsh packs.
Then: `Get-ChildItem dist/data/packs/fonts | Select-Object Name` → `ayah-quran-2`, `hafs-text`, `warsh-text`.

- [ ] **Step 3: Commit**

```bash
git add tsup.config.ts
git commit -m "build: copy only bundled data packs into dist"
```

---

### Task 3: Static generators follow the bundled set

**Files:**
- Modify: `scripts/generate-static-data.ts`
- Modify: `scripts/generate-static-data-rn.ts`

**Interfaces:**
- Consumes: `isBundledTextPack`, `bundledLayoutIds`, `isBundledFontPack`.

- [ ] **Step 1: Filter the web generator**

Filter `packIds` with `isBundledTextPack` before emitting `textPacks`/`textPackPageCounts`; filter `readFontPackManifests()` with `isBundledFontPack` before emitting `fontPackManifests`.

- [ ] **Step 2: Filter the RN generator**

Iterate `bundledLayoutIds()` instead of `LAYOUT_IDS` for both the pack set and `layouts` thunks, so an external layout never needs a bundled `require`.

- [ ] **Step 3: Regenerate and check**

Run: `yarn generate:static`
Then: `Select-String -Path src/core/static/data.ts,src/core/static/data.rn.ts -Pattern 'qalun'` → no matches until Task 9.

- [ ] **Step 4: Commit**

```bash
git add scripts/generate-static-data.ts scripts/generate-static-data-rn.ts src/core/static
git commit -m "build: emit static data only for bundled packs"
```

---

### Task 4: Publish gate rejects unbundled packs in dist

**Files:**
- Modify: `scripts/check-publish-gate.ts`
- Modify: `src/core/publish-gate.test.ts`

**Interfaces:**
- Produces: `checkPublishGate(packsDir: string): number` (existing signature, stricter).
- Consumes: `isBundledTextPack`, `isBundledFontPack`.

- [ ] **Step 1: Write the failing test**

`src/core/publish-gate.test.ts` already drives `checkPublishGate` with a `"synthetic"` pack. Change its `withManifest` helper to take an id and use a bundled id (`"hafs-tanzil-604"`) for the existing cases, then add:

```ts
it("rejects a text pack that is not bundled", () => {
  withManifest({ public: true, sources: [source] }, (packsDir) => {
    const dir = join(packsDir, "text", "qalun-v30-604");
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "manifest.json"), JSON.stringify({
      public: true, sources: [source],
    }));
    expect(() => checkPublishGate(packsDir)).toThrow(/qalun-v30-604/);
  }, "hafs-tanzil-604");
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `npx vitest run src/core/publish-gate.test.ts`
Expected: FAIL — no error thrown for the unbundled pack.

- [ ] **Step 3: Implement**

After the per-pack manifest checks, assert `isBundledTextPack(name)` for `text/*` and `isBundledFontPack(name)` for `fonts/*`; throw with the offending id and the instruction to mark the layout `bundled: false` or remove the pack.

- [ ] **Step 4: Run the test**

Run: `npx vitest run src/core/publish-gate.test.ts`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add scripts/check-publish-gate.ts src/core/publish-gate.test.ts
git commit -m "build: fail the publish gate on unbundled packs"
```

---

### Task 5: DOCX → print pages

**Files:**
- Create: `scripts/kfgqpc-print-pages.ts`
- Test: `scripts/kfgqpc-print-pages.test.ts`

**Interfaces:**
- Produces: `toPrintPages(docx: KfgqpcDocx): { pages: Page[]; totals: PrintPagesTotals }` where `PrintPagesTotals = { pages: number; lines: number; textLines: number; headers: number; bismillah: number; words: number; ayahs: number }`.
- Consumes: `KfgqpcDocx`, `Page`, `Word`.

- [ ] **Step 1: Write the failing test**

Build a fixture with `xml` containing one header line, one basmala line, two text runs separated by `<w:br/>` and an end marker `\u06DD\u0661`, then:

```ts
import { expect, it } from "vitest";
import { parseKfgqpcDocx } from "./kfgqpc-docx";
import { toPrintPages } from "./kfgqpc-print-pages";

it("turns parsed lines into page records", () => {
  const docx = parseKfgqpcDocx(XML);
  const { pages, totals } = toPrintPages(docx);
  expect(totals).toEqual({
    pages: 1, lines: 3, textLines: 1, headers: 1, bismillah: 1, words: 2, ayahs: 1,
  });
  const line = pages[0].lines.find((l) => l.lineType === "text")!;
  expect(line.words.map((w) => w.charType)).toEqual(["word", "end"]);
  expect(line.words[0]).toMatchObject({ surah: 1, verse: 1, position: 1 });
  expect(line.metadata).toMatchObject({ chapterId: 1, verseKey: "1:1" });
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `npx vitest run scripts/kfgqpc-print-pages.test.ts`
Expected: FAIL — `toPrintPages` is not a function.

- [ ] **Step 3: Implement**

Mirror the DOCX branch of `scripts/build-hafs-pack.ts`: skip `empty` lines; header → `lineType: "header"`, `isCentered`, `surahNumber: line.surah`, `metadata.chapterId = line.surah`; bismillah → `lineType: "bismillah"`; text → words in printed order, sequential `id` across the book, `position` 1-based among the same verse's words on that line, `charType` from `kind`, `verseId` incremented on each `end`. Line `metadata` comes from the last word's `surah:verse`.

- [ ] **Step 4: Run the test**

Run: `npx vitest run scripts/kfgqpc-print-pages.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add scripts/kfgqpc-print-pages.ts scripts/kfgqpc-print-pages.test.ts
git commit -m "feat(packs): convert a King Fahd DOCX into print pages"
```

---

### Task 6: Font coverage helper

**Files:**
- Create: `scripts/font-coverage.ts`
- Test: `scripts/font-coverage.test.ts`

**Interfaces:**
- Produces: `cmapCodepoints(font: Buffer): Set<number>`.
- Consumes: `opentype.js/src/tables/cmap.js` (same import dance as `scripts/build-font-packs.ts`).

- [ ] **Step 1: Write the failing test**

```ts
import { readFileSync } from "fs";
import { expect, it } from "vitest";
import { cmapCodepoints } from "./font-coverage";

it("reads the cmap of a committed face", () => {
  const codes = cmapCodepoints(
    readFileSync("src/data/packs/fonts/warsh-text/KFGQPC-Warsh-V30.ttf"),
  );
  expect(codes.has(0x0643)).toBe(true);
  expect(codes.size).toBeGreaterThan(500);
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `npx vitest run scripts/font-coverage.test.ts`
Expected: FAIL — cannot resolve `./font-coverage`.

- [ ] **Step 3: Implement**

Parse the cmap table and union every `codePoints` map.

- [ ] **Step 4: Run the test**

Run: `npx vitest run scripts/font-coverage.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add scripts/font-coverage.ts scripts/font-coverage.test.ts
git commit -m "feat(packs): read font cmap coverage"
```

---

### Task 7: Edition table with pinned inputs

**Files:**
- Create: `scripts/riwaya-editions.ts`
- Test: `scripts/riwaya-editions.test.ts`

**Interfaces:**
- Produces: `type RiwayaEditionId`, `interface RiwayaEdition`, `RIWAYA_EDITIONS: Record<RiwayaEditionId, RiwayaEdition>`.
- `RiwayaEdition` fields: `id`, `packId`, `layoutId` (string until Task 9), `textEdition`, `url`, `sha256`, `bytes`, `docx { path, sha256, bytes }`, `font { path, sha256, bytes, family }`, `markers: "06dd" | "digits"`, `expected { pages, lines, textLines, headers, bismillah, words, ayahs, codepoints }`, `license`.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from "vitest";
import { RIWAYA_EDITIONS } from "./riwaya-editions";

describe("riwaya editions", () => {
  it("pins five editions", () => {
    expect(Object.keys(RIWAYA_EDITIONS)).toEqual([
      "qalun", "duri", "susi", "shubah", "bazzi",
    ]);
  });
  it("pins every hash and page count", () => {
    for (const edition of Object.values(RIWAYA_EDITIONS)) {
      expect(edition.sha256).toMatch(/^[0-9a-f]{64}$/);
      expect(edition.docx.sha256).toMatch(/^[0-9a-f]{64}$/);
      expect(edition.font.sha256).toMatch(/^[0-9a-f]{64}$/);
      expect(edition.expected.pages).toBe(604);
      expect(edition.expected.lines).toBe(9046);
    }
  });
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `npx vitest run scripts/riwaya-editions.test.ts`
Expected: FAIL — cannot resolve `./riwaya-editions`.

- [ ] **Step 3: Implement the table with these exact values**

| edition | zip sha256 | zip bytes | docx path / sha256 / bytes | ttf path / sha256 / bytes | markers | ayat | words | textLines | basmala | cps |
|---|---|---|---|---|---|---|---|---|---|---|
| qalun | `db8b4aa65797431af98fed3cfb5ed9b402c2f6adef3dbf631dc277f9e7884bae` | 1021190 | `qalun-3.0/KFGQPC Qalun V30.docx` / `5ac38df2ca9ec1d2e9b33d79284cb2ac3bc861b5dd8a6c9be2559c1ef8130a07` / 902603 | `qalun-3.0/KFGQPC Qalun V30.ttf` / `8a9e3d5e098d861991022b80c4980f6ecacb540a7218aae0052ba82935238d36` / 261328 | 06dd | 6214 | 77427 | 8819 | 113 | 81 |
| duri | `89fe6773ada1a8c153d24005453fa8c183bc33919887664c102e5a9c9c2c5e67` | 850666 | `UthmanicDouri V20.docx` / `da8b19eaa9a5da6816696c5e8a9a71dd92e78902967b32972265706608fca41a` / 723272 | `UthmanicDouri V20.ttf` / `3a862f8e4ba9b7fd024e2b74981026eb5a901cb292e2b43766795112a35a6b45` / 262344 | digits | 6217 | 77425 | 8819 | 113 | 83 |
| susi | `18adbe3965b2836b88802e50f385cad244e3327fbc860d2e3a2cb4b29126acfb` | 1087033 | `susi-3.0/KFGQPC Susi V30.docx` / `1a2e230d9d755c4da4509a374de0e3a80e7c2a3823a77bcd5b82d46fe727415f` / 963805 | `susi-3.0/KFGQPC Susi V30.ttf` / `307d92fed0c658e4361a522e2907529463831cebfd6c26b805060ab6b28938d1` / 265320 | 06dd | 6218 | 77427 | 8819 | 113 | 91 |
| shubah | `cc65fec3a9f5cd3f16d1369686183b19cfa7dd2d46f551e9933c5aa6d00f3e59` | 825959 | `shubah-3.0/KFGQPC Shubah V30.docx` / `bbf84f673d6248028f0a189f7b09b66d5dbe59871a179c75bb27c7c55f5a7f79` / 704244 | `shubah-3.0/KFGQPC Shubah V30.ttf` / `33d18146ea1a7f6bb61acf580697bb10f816a1273acbd72f2b069ab76c9d7b9b` / 247100 | 06dd | 6236 | 77432 | 8820 | 112 | 81 |
| bazzi | `2fba9493fc4d199a6de44566a7e9cea009a421df48d48499daefa10596be5340` | 849749 | `bazzi-3.0/KFGQPC Bazzi V30.docx` / `6315cc2c82f20d7c9288da9dc72605476f39de7865f25b47c1090925bbded9c1` / 725603 | `bazzi-3.0/KFGQPC Bazzi V30.ttf` / `af5c64eb81cef698f308312ade9a4d3de98a6e3d810aab33b54c7ac51289edf1` / 251392 | 06dd | 6220 | 77429 | 8820 | 112 | 86 |

`expected.headers` is 114 for all; `expected.lines` is 9046 for all; licence string: `"King Fahd Complex EULA - use and unmodified distribution"`; url: `https://fonts.qurancomplex.gov.sa/files/fonts/<zip>`.

- [ ] **Step 4: Run the test**

Run: `npx vitest run scripts/riwaya-editions.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add scripts/riwaya-editions.ts scripts/riwaya-editions.test.ts
git commit -m "feat(packs): pin the five King Fahd riwaya editions"
```

---

### Task 8: The riwaya pack builder

**Files:**
- Create: `scripts/build-riwaya-pack.ts`
- Test: `scripts/build-riwaya-pack.test.ts`

**Interfaces:**
- Produces: `assertEdition(edition: RiwayaEdition, totals: PrintPagesTotals, codepoints: Set<number>, coverage: Set<number>): void` (exported for tests) and a CLI: `--edition=<id>`, `--all`, `--check`.
- Consumes: `RIWAYA_EDITIONS`, `unzipEntry`, `parseKfgqpcDocx`, `toPrintPages`, `cmapCodepoints`, `build-page-chunks.ts`.

- [ ] **Step 1: Write the failing test**

```ts
import { expect, it } from "vitest";
import { assertEdition } from "./build-riwaya-pack";
import { RIWAYA_EDITIONS } from "./riwaya-editions";

it("rejects a missing codepoint", () => {
  const edition = RIWAYA_EDITIONS.qalun;
  const totals = { pages: 604, lines: 9046, textLines: 8819, headers: 114, bismillah: 113, words: 77427, ayahs: 6214 };
  const codepoints = new Set([0x0643, 0x0870]);
  const coverage = new Set([0x0643]);
  expect(() => assertEdition(edition, totals, codepoints, coverage)).toThrow(/U\+0870/);
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `npx vitest run scripts/build-riwaya-pack.test.ts`
Expected: FAIL — cannot resolve `./build-riwaya-pack`.

- [ ] **Step 3: Implement**

Flow: read the archive from `%TEMP%/opencode/riwaya` or download it; verify zip sha256/bytes; extract the DOCX and TTF; verify their sha256/bytes; parse with `edition.markers`; `toPrintPages`; compute the text codepoint set (every character > U+02FF in the DOCX XML); `assertEdition`; in `--check` print the totals JSON and stop. Otherwise write `pages.json` and the printed `bismillah.json` (4-word basmala, negative ids), run `npx tsx scripts/build-page-chunks.ts <packId>`, then write `provenance.json` with the zip/DOCX pins and `generatedBy`.

`assertEdition` compares `pages`, `lines`, `textLines`, `headers`, `bismillah`, `words`, `ayahs`, `codepoints.size`, and lists every codepoint missing from `coverage`.

- [ ] **Step 4: Run the test**

Run: `npx vitest run scripts/build-riwaya-pack.test.ts`
Expected: PASS.

- [ ] **Step 5: Verify against the real archive**

Run: `npx tsx scripts/build-riwaya-pack.ts --edition=qalun --check`
Expected: the printed totals equal `RIWAYA_EDITIONS.qalun.expected`.

- [ ] **Step 6: Commit**

```bash
git add scripts/build-riwaya-pack.ts scripts/build-riwaya-pack.test.ts
git commit -m "feat(packs): build a riwaya pack from its King Fahd archive"
```

---

### Task 9: Qalun, end to end

**Files:**
- Modify: `src/registry/ids.ts`, `src/registry/layouts.ts`, `src/registry/types.ts`, `scripts/font-sources.ts`, `scripts/text-pack-totals.ts`, `scripts/pack-sources.ts`
- Create: `src/registry/multi-riwaya.test.ts`
- Generated: `src/data/packs/text/qalun-v30-604/`, `src/data/packs/fonts/qalun-text/`, `src/core/static/*`

**Interfaces:**
- Produces: layout `qalun-madani-unicode`, text pack `qalun-v30-604`, font pack `qalun-text`.
- Consumes: Tasks 1, 7, 8.

- [ ] **Step 1: Write the failing registry test**

```ts
import { readFileSync } from "fs";
import { expect, it } from "vitest";
import { getLayout } from "./layouts";
import type { PackIndex } from "../core/packs";

it("describes the Qalun print", () => {
  const layout = getLayout("qalun-madani-unicode")!;
  expect(layout).toMatchObject({
    riwaya: "qalun", tariq: "default", encoding: "unicode",
    textEdition: "kfgqpc-qalun-v30", ayahSpace: "qalun-6214",
    pageCount: 604, ayahCount: 6214, bundled: false,
    platforms: { web: true, rn: false },
  });
  expect(layout.tajweed).toBeUndefined();
});

it("indexes 6,214 ayat across 114 surahs", () => {
  const index = JSON.parse(
    readFileSync("src/data/packs/text/qalun-v30-604/index.json", "utf8"),
  ) as PackIndex;
  expect(index.ayahCount).toBe(6214);
  expect(index.surahs).toHaveLength(114);
  expect(index.surahs.reduce((n, s) => n + s.ayahCount, 0)).toBe(6214);
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `npx vitest run src/registry/multi-riwaya.test.ts`
Expected: FAIL — `qalun-madani-unicode` is not a layout id.

- [ ] **Step 3: Register the layout and font pack**

- `ids.ts`: append `"qalun-madani-unicode"`.
- `types.ts`: add `"qalun"` to `Riwaya`, `"qalun-6214"` to `AyahSpace`.
- `layouts.ts`: descriptor with `print: "madani-604"`, `ornamentStyle: "mushaf-qalon"`, `text: { id: "qalun-v30-604", version: "1.0.0" }`, `fonts.text: { id: "qalun-text", version: "1.0.0", strategy: "single" }`, `fonts.ayah: { id: "ayah-quran-2", version: "1.0.0" }`, `bundled: false`.
- `font-sources.ts`: `qalun-text` with the KFGQPC pin from Task 7 plus `SCHEHERAZADE` and `NOTO_NASKH`; no `AMIRI`.
- `text-pack-totals.ts`: `"qalun-v30-604": { pages: 604, lines: 9046, textLines: 8819, words: 77427, ayahs: 6214 }`.
- `pack-sources.ts`: a `text` source (zip url, sha256, "qalun-3.0.zip, member KFGQPC Qalun V30.docx", licence, notes with the counts) and `public: true`.

- [ ] **Step 4: Build the data**

Run: `npx tsx scripts/build-riwaya-pack.ts --edition=qalun` (the text pack must exist first; the font pack validates coverage against it)
Run: `npx tsx scripts/build-font-packs.ts` (builds `qalun-text`; it asserts 81/81 coverage)
Run: `yarn generate:static`

- [ ] **Step 5: Align the suites that enumerate layouts**

`src/core/pack.test.ts` pins `LAYOUT_IDS` to the four defaults. Replace that literal with a stable assertion so each new id does not rewrite it:

```ts
expect(LAYOUT_IDS).toEqual(expect.arrayContaining([
  "hafs-tanzil-unicode",
  "hafs-madani-unicode",
  "warsh-azraq-qud-unicode",
  "warsh-azraq-madani-unicode",
]));
```

`src/core/edition-smoke.test.ts` decides "colours where the pack has ahkam" with `descriptor.text.id.includes("-print-")`. Replace it with `if (!descriptor.tajweed)`, which covers the printed twins and every new edition.

- [ ] **Step 6: Run the suites**

Run: `npx vitest run src/registry/multi-riwaya.test.ts src/core/pack.test.ts src/core/edition-smoke.test.ts`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/registry scripts src/data/packs/text/qalun-v30-604 src/data/packs/fonts/qalun-text src/core/static
git commit -m "feat(riwayat): add the Qalun printed layout"
```

---

### Task 10: External packs require a base URL

**Files:**
- Modify: `src/core/packs.ts` (`getTextPackRoot`)
- Test: `src/core/packs.test.ts`

**Interfaces:**
- Consumes: `isBundledTextPack`.

- [ ] **Step 1: Write the failing test**

```ts
import { afterEach, expect, it } from "vitest";
import { getPageChunkUrl, setDataBaseUrl } from "./packs";

afterEach(() => setDataBaseUrl(null));

it("names the missing base URL for an external layout", () => {
  expect(() => getPageChunkUrl("qalun-madani-unicode", 1)).toThrow(
    /setDataBaseUrl/,
  );
});

it("composes a CDN URL for an external layout", () => {
  setDataBaseUrl("https://cdn.example.test/riwayat");
  expect(getPageChunkUrl("qalun-madani-unicode", 1)).toBe(
    "https://cdn.example.test/riwayat/qalun-v30-604/pages/001.json",
  );
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `npx vitest run src/core/packs.test.ts`
Expected: FAIL — the first call returns `undefined/pages/001.json`.

- [ ] **Step 3: Implement**

In `getTextPackRoot`, when `baseUrlOverride` is null and `!isBundledTextPack(packId)`, throw `Error(\`Text pack ${packId} is not bundled. Call setDataBaseUrl() with its pack root before using ${layout}.\`)`.

- [ ] **Step 4: Run the test**

Run: `npx vitest run src/core/packs.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/core/packs.ts src/core/packs.test.ts
git commit -m "fix(core): require a base URL for unbundled packs"
```

---

### Task 11: Susi

**Files:** same six registries as Task 9.

- [ ] **Step 1: Register** — id `susi-madani-unicode`; add `"susi"` to `Riwaya` and `"susi-6218"` to `AyahSpace`; descriptor `print: "madani-604"`, `textEdition: "kfgqpc-susi-v30"`, `ayahCount: 6218`, `ornamentStyle: "mushaf-sousi"`, `text.id: "susi-v30-604"`, `fonts.text.id: "susi-text"`; font pack with Scheherazade + Noto (no Amiri, 91 cps); `EXPECTED` `{ 604, 9046, 8819, 77427, 6218 }`; source entry.
- [ ] **Step 2: Build** — `npx tsx scripts/build-riwaya-pack.ts --edition=susi`; `npx tsx scripts/build-font-packs.ts`; `yarn generate:static`.
- [ ] **Step 3: Test** — extend `multi-riwaya.test.ts`: `ayahCount` 6218; index total equals the descriptor; surah 67 has 31 ayat in the index.
- [ ] **Step 4: Run** — `npx vitest run src/registry/multi-riwaya.test.ts`, then commit `feat(riwayat): add the Susi printed layout`.

---

### Task 12: Shubah

- [ ] **Step 1: Register** — id `shubah-madani-unicode`; add `"shubah"` to `Riwaya` and `"shubah-6236"` to `AyahSpace`; descriptor `print: "madani-604"`, `textEdition: "kfgqpc-shubah-v30"`, `ayahCount: 6236`, `ornamentStyle: "mushaf-shubah"`, `text.id: "shubah-v30-604"`, `fonts.text.id: "shubah-text"`; font pack with KFGQPC + Scheherazade + Noto + `AMIRI` (81/81); `EXPECTED` `{ 604, 9046, 8820, 77432, 6236 }`; source entry.
- [ ] **Step 2: Build** — `build-riwaya-pack --edition=shubah`, `build-font-packs`, `generate:static`.
- [ ] **Step 3: Test** — total 6236; 112 basmala lines; surah 1 ayah 1 exists and the basmala is not counted as ayah text.
- [ ] **Step 4: Run and commit** `feat(riwayat): add the Shubah printed layout`.

---

### Task 13: Bazzi

- [ ] **Step 1: Register** — id `bazzi-madani-unicode`; add `"bazzi"` to `Riwaya` and `"bazzi-6220"` to `AyahSpace`; descriptor `print: "madani-604"`, `textEdition: "kfgqpc-bazzi-v30"`, `ayahCount: 6220`, `ornamentStyle: "none"`, `text.id: "bazzi-v30-604"`, `fonts.text.id: "bazzi-text"`; font pack with KFGQPC + Scheherazade + Noto (86 cps, no Amiri); `EXPECTED` `{ 604, 9046, 8820, 77429, 6220 }`; source entry.
- [ ] **Step 2: Build** — `build-riwaya-pack --edition=bazzi`, `build-font-packs`, `generate:static`.
- [ ] **Step 3: Test** — total 6220; 112 basmala lines; `getOrnamentStyle("bazzi-madani-unicode")` is `undefined` (no frame yet).
- [ ] **Step 4: Run and commit** `feat(riwayat): add the Bazzi printed layout`.

---

### Task 14: Duri (digit markers)

- [ ] **Step 1: Write the failing marker test**

```ts
import { readFileSync } from "fs";
import { expect, it } from "vitest";
import type { PackIndex } from "../core/packs";

it("numbers Duri ayat from its printed digits", () => {
  const index = JSON.parse(
    readFileSync("src/data/packs/text/duri-v20-604/index.json", "utf8"),
  ) as PackIndex;
  expect(index.ayahCount).toBe(6217);
  expect(index.versePages["1:7"]).toBe(1);
});
```

- [ ] **Step 2: Register** — id `duri-madani-unicode`; add `"duri"` to `Riwaya` and `"duri-6217"` to `AyahSpace`; descriptor `print: "madani-604"`, `textEdition: "kfgqpc-duri-v20"`, `ayahCount: 6217`, `ornamentStyle: "mushaf-douri"`, `text.id: "duri-v20-604"`, `fonts.text.id: "duri-text"`; font pack with KFGQPC Douri + Scheherazade + Noto + `AMIRI` (83/83); `EXPECTED` `{ 604, 9046, 8819, 77425, 6217 }`; source entry.
- [ ] **Step 3: Build** — `build-riwaya-pack --edition=duri`, `build-font-packs`, `generate:static`.
- [ ] **Step 4: Run the test** — `npx vitest run src/registry/multi-riwaya.test.ts` (the Duri case lives there).
- [ ] **Step 5: Commit** `feat(riwayat): add the Duri printed layout`.

---

### Task 15: Verse-space isolation

**Files:**
- Create: `src/core/riwaya-spaces.test.ts`

**Interfaces:**
- Consumes: `getLayout`, the five `index.json` files.

- [ ] **Step 1: Write the test**

```ts
import { readFileSync } from "fs";
import { expect, it } from "vitest";
import { LAYOUT_IDS } from "../registry/ids";
import { LAYOUTS } from "../registry/layouts";
import type { PackIndex } from "./packs";

const index = (layout: string): PackIndex =>
  JSON.parse(readFileSync(
    `src/data/packs/text/${LAYOUTS[layout as keyof typeof LAYOUTS].text.id}/index.json`,
    "utf8",
  )) as PackIndex;

it("keeps Susi's split verse out of Hafs", () => {
  expect(index("susi-madani-unicode").versePages["67:31"]).toBeDefined();
  expect(index("hafs-madani-unicode").versePages["67:31"]).toBeUndefined();
  expect(index("hafs-madani-unicode").versePages["67:30"]).toBeDefined();
});

it("every index total matches its descriptor", () => {
  for (const id of LAYOUT_IDS) {
    const layout = LAYOUTS[id];
    const data = index(id);
    expect(data.ayahCount).toBe(layout.ayahCount);
    expect(data.pageCount).toBe(layout.pageCount);
    expect(data.surahs).toHaveLength(114);
    expect(data.surahs.reduce((n, s) => n + s.ayahCount, 0)).toBe(layout.ayahCount);
  }
});
```

- [ ] **Step 2: Run it** — `npx vitest run src/core/riwaya-spaces.test.ts`. Expected: PASS.
- [ ] **Step 3: Commit** `test(core): pin per-riwaya verse spaces`.

---

### Task 16: Docs and release surface

**Files:**
- Create: `docs/architecture/multi-riwaya.md`
- Modify: `README.md`, `THIRD-PARTY-NOTICES.md`, `docs/data-sources.md`

- [ ] **Step 1: Write the architecture note** — the five editions table, the bundled allowlist, `setDataBaseUrl` usage, RN limitation, the missing Bazzi ornament, Qumbul out of scope.
- [ ] **Step 2: Update the licence audit** — five font entries under the King Fahd EULA, five text entries, "committed unmodified; no WOFF2".
- [ ] **Step 3: Regenerate docs** — if `docs/data-sources.md` has a generator, run it; otherwise add the five rows by hand from `pack-sources.ts`.
- [ ] **Step 4: Verify the tarball** — `yarn build`, `npx tsx scripts/check-publish-gate.ts`, then `npm pack --dry-run` and confirm no `qalun|duri|susi|shubah|bazzi` paths appear.
- [ ] **Step 5: Commit** `docs: document the multi-riwaya layouts`.

---

## Self-review checklist

- Spec coverage: packaging C (Tasks 1–4), builder (5–8), five editions (9–14), verse spaces (15), docs (16), fonts/ahkam decisions (9–14), RN off (9).
- Types: `bundled` on `LayoutDescriptor`; `PrintPagesTotals` used by Tasks 5 and 8; `RiwayaEdition` used by 7, 8, 9–14; `cmapCodepoints` used by 8.
- No step names a file or function another task does not define.
