# King Fahd Hafs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove the Quran Foundation API from the codebase and build Hafs from King Fahd sources only: DOCX grid, Tanzil text, cpfair ahkam, KFGQPC Hafs font.

**Architecture:** A DOCX parser turns `hafs-3.0.zip` into page/line/word coordinates. Tanzil text and cpfair ranges are merged onto those coordinates into one text pack carrying `word.tajweed`. Fonts live in their own pack. The registry keeps one Hafs layout (`hafs-uthmani`) and one Warsh layout, both text-based; the QCF glyph layouts are deleted with QF.

**Tech Stack:** TypeScript, tsx build scripts, vitest, JSZip-free DOCX reading (unzip via `zlib`/`unzip` on the shell), existing pack chunker.

**Spec:** `docs/superpowers/specs/2026-12-12-king-fahd-hafs-design.md`

## Global Constraints

- No QF endpoint, credential, pack or font may remain in the repository after Task 6.
- Ahkam are codepoint ranges into the exact text stored in the pack; no render-time alignment.
- A font that is not at zero missing on the text it serves must not ship.
- Pack totals are assertions, not observations: 604 pages, 9,046 line records, 114 headers, 113 bismillah, 77,429 words, 6,236 ayat, 70,085 ahkam ranges.
- `warsh-madani-604-unicode` stays `public: false`; the Hafs pack is `public: true`.
- KFGQPC fonts ship unmodified; no WOFF2 conversion.
- Pins: `hafs-3.0.zip` `db6329e4…`, DOCX `6e54d881…`, V30 `c9dd7e71…`, Tanzil `abe6447a…`, cpfair `151d616a…`.

## Review Focus

- **A DOCX row that is neither header, bismillah nor text** (page furniture, an empty paragraph). Expected: the parser counts it, reports it, and refuses to write a pack rather than silently dropping a line.
- **An ayah whose Tanzil word count differs from the grid ordinals** (37:130-style merge). Expected: a named exception list, not a general "close enough" rule.
- **A cpfair range that starts or ends in the middle of a word.** Expected: clipped to the word span, never extended into the neighbour.
- **A consumer pinning `hafs-v2`, `hafs-v4` or `hafs-unicode`.** Expected: `requireLayout` throws with the known ids, and the release note names the replacement.
- **A rebuilt pack whose provenance hash does not match the committed chunks.** Expected: the build fails, not warns.

---

### Task 1: King Fahd DOCX grid parser

**Files:**
- Create: `scripts/kfgqpc-docx.ts`, `scripts/kfgqpc-docx.test.ts`
- Fixture: the DOCX is read from `%TEMP%/opencode/hafszip/extract/hafs-3.0/KFGQPC Hafs V30.docx` when present, and the test skips with a clear message when it is not.

**Interfaces:**
- Produces: `parseKfgqpcDocx(xml: string): KfgqpcDocx` where `KfgqpcDocx = { pages: KfgqpcPage[] }`, `KfgqpcPage = { page: number; lines: KfgqpcLine[] }`, `KfgqpcLine = { kind: "header" | "bismillah" | "text" | "empty"; words: KfgqpcWord[] }`, `KfgqpcWord = { ayah: number; ordinal: number; kind: "word" | "end" }`.

- [ ] **Step 1: Write the failing test**

```ts
it("counts the printed grid", () => {
  const docx = parseKfgqpcDocx(xml);
  expect(docx.pages).toHaveLength(604);
  const lines = docx.pages.flatMap((p) => p.lines);
  expect(lines).toHaveLength(9046);
  expect(lines.filter((l) => l.kind === "header")).toHaveLength(114);
  expect(lines.filter((l) => l.kind === "bismillah")).toHaveLength(113);
  expect(lines.filter((l) => l.kind === "text")).toHaveLength(8819);
});

it("ends every ayah with an end marker", () => {
  const docx = parseKfgqpcDocx(xml);
  const ends = docx.pages.flatMap((p) => p.lines).flatMap((l) => l.words).filter((w) => w.kind === "end");
  expect(ends).toHaveLength(6236);
});

it("starts At-Tawbah's page 187 without a bismillah line", () => {
  const docx = parseKfgqpcDocx(xml);
  const page = docx.pages[186];
  expect(page.lines.some((l) => l.kind === "header")).toBe(true);
  expect(page.lines.some((l) => l.kind === "bismillah")).toBe(false);
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run scripts/kfgqpc-docx.test.ts`
Expected: FAIL — `parseKfgqpcDocx is not a function`.

- [ ] **Step 3: Implement the parser**

Read `word/document.xml` linearly (no backtracking regex). `<w:br/>` ends a text line, `<w:br w:type="page"/>` ends a page, `</w:p>` ends a paragraph; a paragraph carrying a running header text is `header`, a paragraph whose letters match the basmala is `bismillah`, a paragraph with no text is `empty`. Words are split on spaces; `U+06DD` followed by Arabic-Indic digits ends the current ayah, and the digits are the ayah number for the next one. `ordinal` counts text words from 1 within the ayah; the end marker gets `ordinal: 0`.

- [ ] **Step 4: Run the tests**

Run: `npx vitest run scripts/kfgqpc-docx.test.ts`
Expected: PASS, 3 tests.

- [ ] **Step 5: Commit**

```bash
git add scripts/kfgqpc-docx.ts scripts/kfgqpc-docx.test.ts
git commit -m "feat(scripts): parse the King Fahd Hafs DOCX grid"
```

---

### Task 2: Rebuild `hafs-uthmani-604` on that grid

**Files:**
- Create: `scripts/build-hafs-pack.ts` (replaces `scripts/build-uthmani-pack.ts`)
- Modify: `scripts/text-pack-totals.ts`, `scripts/pack-sources.ts`
- Test: `src/core/uthmani-pack.test.ts` (extend)

**Interfaces:**
- Consumes: `parseKfgqpcDocx` from Task 1.
- Produces: pack `hafs-uthmani-604` with `word.tajweed`, `provenance.json`; totals pinned in `EXPECTED`.

- [ ] **Step 1: Write the failing test**

```ts
it("carries the King Fahd grid, not the old QF one", () => {
  const pages = pagesOf("hafs-uthmani-604");
  expect(pages).toHaveLength(604);
  expect(pages.flatMap((p) => p.lines)).toHaveLength(9046);
  expect(pages.flatMap((p) => p.lines).filter((l) => l.lineType === "header")).toHaveLength(114);
});

it("keeps 70,085 ahkam ranges inside their words", { timeout: 30_000 }, () => {
  const runs = pagesOf("hafs-uthmani-604").flatMap((p) => p.lines).flatMap((l) => l.words).flatMap((w) => w.tajweed ?? []);
  expect(runs).toHaveLength(70_085);
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run src/core/uthmani-pack.test.ts`
Expected: FAIL — totals still 9,028 lines from the QF grid.

- [ ] **Step 3: Implement the builder**

Grid from Task 1; text from Tanzil (strip the basmala the corpus stores inside ayah 1); map Tanzil word `i` to the grid's `ordinal i`; project cpfair ranges onto word spans by intersection; write `pages.json` and run `scripts/build-page-chunks.ts hafs-uthmani-604`; write `provenance.json` (inputs: zip, DOCX, Tanzil, cpfair with url/bytes/sha/licence). Record any ayah whose word count disagrees in a named `WORD_COUNT_EXCEPTIONS` map and fail on an unlisted one.

- [ ] **Step 4: Run the tests and the build**

Run: `npx tsx scripts/build-hafs-pack.ts && npx vitest run src/core/uthmani-pack.test.ts`
Expected: pack totals 604/9,046/8,819/77,429/6,236; 70,085 ranges; tests PASS.

- [ ] **Step 5: Commit**

```bash
git add scripts/build-hafs-pack.ts scripts/text-pack-totals.ts scripts/pack-sources.ts src/data/packs/text/hafs-uthmani-604 src/core/uthmani-pack.test.ts
git commit -m "feat(data): rebuild hafs-uthmani on the King Fahd grid"
```

---

### Task 3: `hafs-uthmani-text` font pack

**Files:**
- Modify: `scripts/font-sources.ts`, `scripts/build-font-packs.ts`
- Create: `src/data/packs/fonts/hafs-uthmani-text/` (four faces + `licenses/`)
- Test: `src/core/font-packs.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
it("ships only complete faces for the Uthmani pack", () => {
  const manifest = loadManifestSync("hafs-uthmani-text");
  expect(manifest.default).toBe("kfgqpc-hafs-v30");
  for (const variant of manifest.variants) {
    expect(variant.coverage!.missing, variant.id).toEqual([]);
  }
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run src/core/font-packs.test.ts`
Expected: FAIL — no `hafs-uthmani-text` manifest.

- [ ] **Step 3: Declare the faces**

`kfgqpc-hafs-v30` (default, `KFGQPC Hafs V30.ttf`, 301,356 B, `c9dd7e71…`, EULA), `amiri`, `scheherazade-new`, `noto-naskh-arabic` (OFL, hashes from `hafs-unicode-text`). Download only when absent, verify size and SHA, write atomically, commit the three OFL texts.

- [ ] **Step 4: Build and run the tests**

Run: `npx tsx scripts/build-font-packs.ts && npx vitest run src/core/font-packs.test.ts`
Expected: four variants at zero missing on 61 codepoints.

- [ ] **Step 5: Commit**

```bash
git add scripts/font-sources.ts scripts/build-font-packs.ts src/data/packs/fonts/hafs-uthmani-text src/core/font-packs.test.ts
git commit -m "feat(fonts): add the King Fahd Hafs face pack"
```

---

### Task 4: Registry swap

**Files:**
- Modify: `src/registry/ids.ts`, `src/registry/layouts.ts`, `src/core/pack.test.ts`
- Test: `src/core/pack.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
it("ships two layouts, both text based", () => {
  expect(LAYOUT_IDS).toEqual(["hafs-uthmani", "warsh-azraq-unicode"]);
  expect(getLayout("hafs-uthmani")!.fonts.text.id).toBe("hafs-uthmani-text");
  expect(() => requireLayout("hafs-v2")).toThrow(/Unknown mushaf layout/);
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run src/core/pack.test.ts`
Expected: FAIL — five ids.

- [ ] **Step 3: Update the registry**

Remove `hafs-v2`, `hafs-v4`, `hafs-unicode` from `LAYOUT_IDS` and `LAYOUTS`; point `hafs-uthmani` at `hafs-uthmani-text`; drop the `tajweed`/`baked` marker if nothing reads it.

- [ ] **Step 4: Run the tests**

Run: `npx vitest run`
Expected: PASS, adjusting only the tests that named removed ids.

- [ ] **Step 5: Commit**

```bash
git add src/registry/ids.ts src/registry/layouts.ts src/core/pack.test.ts
git commit -m "feat!: ship hafs-uthmani and warsh-azraq-unicode only"
```

---

### Task 5: Delete the QF packs

**Files:**
- Delete: `src/data/packs/text/hafs-madani-604`, `src/data/packs/text/hafs-madani-604-unicode`
- Delete: `src/data/packs/fonts/hafs-qcf-v2-pages`, `src/data/packs/fonts/hafs-qcf-v4-pages`, `src/data/packs/fonts/hafs-unicode-text`
- Modify: `src/core/static/*`, generated data

- [ ] **Step 1: Write the failing test**

```ts
it("keeps no QF pack on disk", () => {
  const root = join(process.cwd(), "src/data/packs");
  for (const id of ["hafs-madani-604", "hafs-madani-604-unicode", "hafs-qcf-v2-pages", "hafs-qcf-v4-pages", "hafs-unicode-text"]) {
    expect(existsSync(join(root, "text", id)), id).toBe(false);
    expect(existsSync(join(root, "fonts", id)), id).toBe(false);
  }
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run src/core/pack.test.ts`
Expected: FAIL — the packs exist.

- [ ] **Step 3: Delete and regenerate**

Delete the five pack directories; run `npx tsx scripts/generate-static-data.ts` and the font generators; fix any import that pointed at a removed id.

- [ ] **Step 4: Run the tests**

Run: `npx vitest run`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore!: delete the QF text and font packs"
```

---

### Task 6: Remove the QF code and credentials

**Files:**
- Delete: `scripts/qf-api.ts`, `scripts/page-transform.ts`, `scripts/fetch-pages.ts`, `scripts/fetch-metadata.ts`
- Modify: `scripts/font-sources.ts`, `scripts/pack-sources.ts`, `package.json`, `.gitignore`

- [ ] **Step 1: Write the failing test**

```ts
it("names no QF endpoint anywhere in src or scripts", () => {
  const hits = grepTree(["src", "scripts"], /quran\.foundation|QF_CLIENT|text_qpc_hafs/);
  expect(hits).toEqual([]);
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run src/core/qf-free.test.ts`
Expected: FAIL with the remaining files.

- [ ] **Step 3: Delete and re-point**

Delete the four scripts, remove QF source entries, remove the `data:fetch` scripts from `package.json`, delete `.env` and `.env.example`.

- [ ] **Step 4: Run the tests**

Run: `npx vitest run && npx eslint src && npx tsup`
Expected: PASS, clean, builds.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore!: remove the Quran Foundation API client and credentials"
```

---

### Task 7: Metadata without QF

**Files:**
- Create: `src/data/metadata/surahs.json` (committed, with `provenance.json`)
- Modify: `src/core/lookup.ts`, wherever surah metadata is read

- [ ] **Step 1: Write the failing test**

```ts
it("serves 114 surahs with names taken from the King Fahd headers", () => {
  const surahs = JSON.parse(readFileSync("src/data/metadata/surahs.json", "utf8"));
  expect(surahs).toHaveLength(114);
  expect(surahs[0].nameArabic).toBe("الفاتحة");
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run src/core/surahs.test.ts`
Expected: FAIL — file missing.

- [ ] **Step 3: Generate the file**

Names from the 114 DOCX header lines (strip the `سُورَةُ` prefix); ayah counts from the pack index; revelation place and order from a static table committed with a provenance note. No network.

- [ ] **Step 4: Run the tests**

Run: `npx vitest run`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/data/metadata src/core/surahs.test.ts
git commit -m "feat(data): commit surah metadata without an API"
```

---

### Task 8: Documentation and release note

**Files:**
- Modify: `THIRD-PARTY-NOTICES.md`, `docs/index.md`, `docs/architecture/package-layout.md`, `docs/guides/font-loading.md`, `docs/guides/font-compatibility.md`, `docs/guides/mushaf-comparison.md`, `docs/guides/data-generation.md`, `docs/guides/data-provenance.md`
- Delete: `docs/guides/api-integration.md`
- Regenerate: `docs/data-sources.md`

- [ ] **Step 1: Write the failing test**

```ts
it("documents no QF dependency", () => {
  const hits = grepTree(["docs", "README.md"], /quran\.foundation|Quran Foundation Content API/);
  expect(hits).toEqual([]);
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run src/core/qf-free.test.ts`
Expected: FAIL with the remaining docs.

- [ ] **Step 3: Rewrite the docs**

State the two layouts, the King Fahd source family, the pins, the breaking change from four ids to two, the acceptance that QCF glyph rendering is gone, and the licence status of cpfair and the QUD corpus.

- [ ] **Step 4: Run the tests and regenerate**

Run: `npx tsx scripts/build-page-chunks.ts --sources && npx vitest run`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "docs: document the King Fahd-only source chain"
```

---

### Task 9: Whole-branch verification

- [ ] **Step 1: Run the full gate**

Run: `npx vitest run && npx eslint src && npx tsup`
Expected: all pass, no warnings about removed ids.

- [ ] **Step 2: Re-verify the grid from the pinned archive**

Run: `npx tsx scripts/build-hafs-pack.ts --check`
Expected: 604 / 9,046 / 114 / 113 / 77,429 / 6,236 / 70,085, and the provenance hashes match the committed chunks.

- [ ] **Step 3: Render one page per riwaya**

Run the React smoke test for `hafs-uthmani` page 1 and `warsh-azraq-unicode` page 1; confirm coloured segments and no font fallback in the browser report.

- [ ] **Step 4: Commit any fixes**

```bash
git add -A
git commit -m "chore: verify the King Fahd-only branch"
```
