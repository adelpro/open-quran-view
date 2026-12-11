# Warsh 'an Nafi (al-Azraq) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship `warsh-azraq-unicode` as data only: a text pack, a font pack, Warsh metadata and a Warsh tajweed profile, with no new renderer.

**Architecture:** Warsh is one more descriptor over the pack model from `2026-12-10-pack-model-v2.md`. Text comes from open-tarteel's pinned corpus + printed line layout; the font is KFGQPC's Warsh TTF; tajweed is quranic-phonemizer's per-ayah runs converted to per-word runs. Repository inputs are vendored once, so the pack build is offline and reproducible.

**Tech Stack:** TypeScript, tsx, vitest, `opentype.js` (coverage), KFGQPC DOCX parser (ZIP + WordprocessingML).

**Spec:** `D:/benyahia-dev/open-tarteel/docs/follow-along/warsh-data-blueprint.md` plus `docs/architecture/package-layout.md`. Plan 1 must be merged first; this plan assumes `text`, `fonts.text`, `fonts.ayah`, variants and per-ayah-space metadata exist.

## Decisions

1. **Upstream is a pinned commit, not a branch.** open-tarteel `origin/develop` at `4f4cb7af7dc10be21b6c86e29f6337914f863c19`.
2. **Inputs are vendored** under `src/data/upstream/warsh/` (~3.8 MB) so `build-warsh-pack.ts` needs no network and no second checkout. The fetch step is the only networked task.
3. **Basmala comes from the printed mushaf**, not from 1:1 (Warsh 1:1 has no basmala; `b: 0` on every ayah). Extract the `basmala` rows from the pinned DOCX once, assert all 113 are the same, and commit the four words.
4. **Warsh uses only Warsh-capable faces**: `kfgqpc-warsh` (printed Warsh, default) and `amiri` (reference Naskh). This matches open-tarteel's pickers: Hafs is `amiri | digitalkhatt`, Warsh is `amiri | warsh`. **DigitalKhatt Madina is Hafs-only.** Its glyph set and shaping target Hafs Uthmani text; the Warsh corpus uses a different orthography and vowel structure (`اِ۬لْحَمْدُ`, Warsh-specific marks), so a Hafs-designed face is the wrong font even if it happens to contain the codepoints. Ayah markers reuse the existing marker face: marker words carry Arabic-Indic digits and are drawn with `AyatMarker`, exactly as `hafs-unicode` does.
5. **Warsh juz is not shipped.** There is no authoritative Warsh juz table in the pinned inputs; `loadJuzs("warsh-6214")` returns `[]` with one warning rather than answering with Hafs boundaries.
6. **The pack is not publishable yet.** The corpus has no recorded licence, so every Warsh pack manifest carries `"public": false`.

## Global Constraints

- Adds one layout id: `warsh-azraq-unicode`. Never rename it.
- No renderer fork: Warsh uses the same `Line`/`Page` views as `hafs-unicode`.
- KFGQPC font must ship unmodified: no woff2, no subset, no format conversion.
- Pack totals are asserted, not observed: any drift fails the build.
- Every task ends with `npx vitest run`, `npx eslint src`, `npx tsup` green.
- No changes to `open-tarteel`.

## Review Focus

1. **Ayah space boundaries.** `2:286` must not exist on `warsh-azraq-unicode` (Warsh Al-Baqarah has 285), while `2:285` must resolve. A Hafs answer here is worse than no answer.
2. **Pages that open with non-text lines.** Page 1 opens with `header` + `bismillah`; page 187 (At-Tawbah) opens with `header` only. First/last-verse helpers and verse lookup must skip both.
3. **Lines that open with a marker.** A printed line can start `[ayah, 0]` and then `[ayah+1, 1]`. Line metadata must take the first *word*, not the first token.
4. **Overlapping rules.** Warsh precedence (`taqlil > hamz > lam_raa > qalqalah > iqlab > ikhfa > idgham > ghunnah > madd`) must decide the colour; width must not.
5. **Unmapped rule ids.** `ishmam` (4 occurrences) must render plain, not throw and not invent a colour.

---

### Task 7: Pin and vendor the Warsh inputs

**Files:**
- Create: `scripts/warsh-sources.ts`, `scripts/fetch-warsh.ts`
- Create: `src/data/upstream/warsh/quran/1..114.json`
- Create: `src/data/upstream/warsh/lines/1..114.json`
- Create: `src/data/upstream/warsh/manifest.json`
- Create: `src/data/upstream/warsh/bismillah.json`
- Create: `src/data/upstream/warsh/kfgqpc-warsh.ttf`
- Test: `src/core/warsh-sources.test.ts`

**Interfaces:**
- Produces:
  - `WARSH_COMMIT = "4f4cb7af7dc10be21b6c86e29f6337914f863c19"`
  - `WARSH_EXPECTED = { pages: 604, textLines: 8819, lines: 9046, words: 77425, ayahs: 6214, headers: 114, bismillahs: 113, codepoints: 62 }`
  - `WARSH_FONT_SHA256 = "57e48b5ac7bd7c17fb1f727853376dc9fd01e49d7cfad4dc851981991159cca1"` (256,132 bytes)
  - `src/data/upstream/warsh/quran/<s>.json`: `{ surah: number, ayahs: { t: string; w: number; b: number; r: [string, number, number][] }[] }`
  - `src/data/upstream/warsh/lines/<s>.json`: `{ surah: number, lines: { page: number; line: number; words: [ayah: number, ordinal: number][] }[] }`
  - `bismillah.json`: `{ source: "kfgqpc-warsh-2.1", docxSha256: string, words: { text: string; position: number }[] }`

- [ ] **Step 1: Write the failing test**

```ts
it("vendors the pinned Warsh inputs", () => {
  const manifest = readJson("src/data/upstream/warsh/manifest.json");
  expect(manifest.sourceSha256).toBe("ca76db2395456bc70265dff0c4801814548da849e3d2b6a2ac8430146a1a7a02");
  expect(manifest.totals).toMatchObject({ pages: 604, lines: 8819, ayahs: 6214, words: 77425 });
  expect(existsSync("src/data/upstream/warsh/kfgqpc-warsh.ttf")).toBe(true);
  expect(sha256File("src/data/upstream/warsh/kfgqpc-warsh.ttf")).toBe(WARSH_FONT_SHA256);
});

it("has one identical basmala for every surah except 9", () => {
  const b = readJson("src/data/upstream/warsh/bismillah.json");
  expect(b.source).toBe("kfgqpc-warsh-2.1");
  expect(b.words).toHaveLength(4);
  expect(b.words.every((w: { text: string }) => w.text.length > 0)).toBe(true);
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run src/core/warsh-sources.test.ts`
Expected: FAIL — no `src/data/upstream/warsh`.

- [ ] **Step 3: Implement `scripts/fetch-warsh.ts`**

Flags: `--from <checkout>` (default `../open-tarteel`), `--check` (verify vendored files only, no network).

From the checkout, read blobs at `WARSH_COMMIT` with `git -C <dir> show <commit>:<path>`:
- `public/data/quran/warsh/<s>.json` for 1..114
- `public/data/mushaf/warsh/lines/<s>.json` for 1..114
- `public/data/mushaf/warsh/manifest.json`
- `public/fonts/kfgqpc-warsh.ttf`

Verify `manifest.json` `sourceSha256` and `totals`, and the font SHA. Then fetch the pinned DOCX ZIP once:

```
url  https://fonts.qurancomplex.gov.sa/files/fonts/warsh-2.1.zip
sha  45ee1b4f531060aeaca63e426f8ed3fc8bcc991b0a0ea788d29bbb557b2e5f5
member UthmanicWarsh V21.docx
sha  647c7b737fdcde4dff854e6d6b8eebabe4c8c8adb96f3a289f4b0ea2a51c59d8
```

Unzip `word/document.xml`, split into paragraphs, keep rows whose trimmed text starts with `بِسْمِ` and has at most 5 tokens and no Arabic digit (the same rule open-tarteel uses). Expect 113 rows. Assert every row equals the first after removing whitespace; write the four space-separated tokens as `bismillah.json`.

- [ ] **Step 4: Vendor, verify, commit**

```bash
npx tsx scripts/fetch-warsh.ts --from ../open-tarteel
npx tsx scripts/fetch-warsh.ts --check
npx vitest run src/core/warsh-sources.test.ts
git add src/data/upstream scripts/fetch-warsh.ts scripts/warsh-sources.ts
git commit -m "chore: vendor pinned Warsh inputs"
```

---

### Task 8: Build the Warsh text pack

**Files:**
- Create: `scripts/build-warsh-pack.ts`
- Create: `src/data/packs/text/warsh-madani-604-unicode/{manifest.json,index.json,pages/,bismillah.json}`
- Modify: `scripts/pack-sources.ts` (Warsh sources), `package.json` (`generate:warsh`)
- Test: `src/core/warsh-pack.test.ts`

**Interfaces:**
- Consumes: Task 7's vendored inputs; `Page`/`Line`/`Word`; `PackManifest`.
- Produces: a text pack whose totals are `{ pages: 604, lines: 9046, textLines: 8819, words: 77425, ayahs: 6214 }`, 114 `header` lines and 113 `bismillah` lines, and a `bismillah.json` with four synthetic words (`surah: 0, verse: 0, id: -position`).

- [ ] **Step 1: Write the failing test**

```ts
it("builds the printed Warsh pages", () => {
  const manifest = manifestOf("warsh-madani-604-unicode");
  expect(manifest.totals).toEqual({
    pages: 604, lines: 9046, textLines: 8819, words: 77425, ayahs: 6214,
  });
  const p1 = readPage("warsh-madani-604-unicode", 1);
  const p3 = readPage("warsh-madani-604-unicode", 3);
  expect(p1.lines).toHaveLength(8);
  expect(p3.lines).toHaveLength(15);
  expect(p1.lines[0].lineType).toBe("header");
  expect(p1.lines[1].lineType).toBe("bismillah");
});

it("takes line metadata from the first word, not a marker", () => {
  const page = readPage("warsh-madani-604-unicode", 187); // At-Tawbah: header, no basmala
  expect(page.lines[0].lineType).toBe("header");
  const markerFirst = page.lines.find((l) => l.words[0]?.charType === "end");
  if (markerFirst) {
    const firstWord = markerFirst.words.find((w) => w.charType === "word")!;
    expect(markerFirst.metadata.verseKey).toBe(
      `${firstWord.surah}:${firstWord.verse}`,
    );
  }
});

it("keeps word identity and marker text", () => {
  const p1 = readPage("warsh-madani-604-unicode", 1);
  const words = p1.lines.flatMap((l) => l.words);
  expect(words.filter((w) => w.charType === "end")).toHaveLength(7); // Al-Fatiha
  expect(words.find((w) => w.charType === "end")!.text).toBe("١");
  expect(words.filter((w) => w.charType === "word")).toHaveLength(25);
});
```

- [ ] **Step 2: Run it and confirm it fails**

Expected: FAIL — no Warsh text pack.

- [ ] **Step 3: Implement the merge**

For each surah:
1. Read `quran/<s>.json`; assert `ayahs.length` matches the expected count and each `t.split(" ").length === w`.
2. Read `lines/<s>.json`; group entries by `page`.
3. For each entry, map `[ayah, ordinal]`:
   - `ordinal === 0` → marker: `charType: "end"`, `text: toArabicIndic(ayah)`, `position: ayahs[ayah-1].w + 1`.
   - else → `charType: "word"`, `text: ayahs[ayah-1].t.split(" ")[ordinal-1]`, `position: ordinal`.
   - `id`: a running counter in page/line/word order, starting at 1.
   - `surah`, `verse: ayah`, `pageNumber: page`.
4. Synthesise the non-text lines: `firstLine` is the minimum printed line for the surah. `hasBismillah = surah !== 9`.
   - `header` at `firstLine - (hasBismillah ? 2 : 1)`, words `[]`.
   - `bismillah` at `firstLine - 1` when present, words `[]`.
   - Both get `metadata: { chapterId: surah, verseId: 0, verseKey: "" }`.
5. A text line's `metadata.verseKey` is the first **non-marker** word's `${surah}:${verse}`; `verseId` is that verse's cumulative index in Warsh space (1..6214). If a line has only markers, use the marker's verse.
6. Sort lines by `line`, pages by number, assert `lines.length` is 8 for pages 1–2 and 15 otherwise.



`build-warsh-pack.ts` writes two inputs into the pack directory: `pages.json`
(the 604 `Page` objects from steps 1–6) and `bismillah.json` (Task 5 shape:
`source: "kfgqpc-warsh-2.1"`, four words with `id: -position`,
`pageNumber: 0`, `surah: 0`, `verse: 0`, `charType: "word"`). It does not write
the manifest — reuse the validated chunker.

Add `warsh-madani-604-unicode` to `EXPECTED` in
`scripts/build-page-chunks.ts` (`{ pages: 604, lines: 9046, textLines: 8819,
words: 77425, ayahs: 6214 }`) and add the Warsh sources to
`scripts/pack-sources.ts` with `public: false`. The chunker leaves an existing
`bismillah.json` untouched, then splits, indexes, hashes and deletes
`pages.json`.

- [ ] **Step 4: Build, test, commit**

```bash
npx tsx scripts/build-warsh-pack.ts
npx tsx scripts/build-page-chunks.ts warsh-madani-604-unicode
npx vitest run src/core/warsh-pack.test.ts
npx eslint src
git add -A
git commit -m "feat: build the Warsh text pack"
```

---

### Task 9: Warsh font pack with two Warsh-capable faces

**Files:**
- Create: `src/data/packs/fonts/warsh-text/{manifest.json,kfgqpc-warsh.ttf,Amiri-Regular.ttf,OFL.txt}`
- Modify: `scripts/font-sources.ts`, `scripts/build-font-packs.ts`, `scripts/generate-static-fonts*.ts`
- Test: `src/core/font-packs.test.ts`

**Interfaces:**
- Consumes: Task 7's font bytes; `FontPackManifest` (`strategy: "single"`, `role: "text"`).
- Produces: pack `warsh-text` with exactly two variants, in this order:
  - `kfgqpc-warsh` (default) — family `KFGQPCWarsh`, `ttf`, SHA-256 `WARSH_FONT_SHA256`, KFGQPC EULA, `public: false`.
  - `amiri` — family `Amiri`, `ttf`, SHA-256 `ab391c4147d054c48976e98322ad0eefe1427aa0e0502a12a4c75d80a70cfcd7`, OFL-1.1.
  - Every variant's `coverage.required` is the Warsh text pack's codepoint count (62) and `missing` is `[]`.
  - **Do not add `digitalkhatt-madina`.** It is Hafs-only by design, not by coverage.

- [ ] **Step 1: Write the failing test**

```ts
it("offers only Warsh-capable faces", () => {
  const manifest = loadManifestSync("warsh-text");
  expect(manifest.default).toBe("kfgqpc-warsh");
  expect(manifest.variants.map((v) => v.id)).toEqual(["kfgqpc-warsh", "amiri"]);
  const warsh = manifest.variants[0];
  expect(warsh).toMatchObject({ family: "KFGQPCWarsh", format: "ttf" });
  expect(warsh.sha256).toBe(WARSH_FONT_SHA256);
  for (const variant of manifest.variants) {
    expect(variant.coverage).toEqual({ required: 62, present: 62, missing: [] });
    expect(existsSync(packFile("warsh-text", variant.file))).toBe(true);
  }
});

it("refuses the Hafs face on Warsh", () => {
  const manifest = loadManifestSync("warsh-text");
  expect(pickFontVariant(manifest, "digitalkhatt-madina").id).toBe("kfgqpc-warsh");
});
```

- [ ] **Step 2: Run it and confirm it fails**

Expected: FAIL — no `warsh-text` pack.

- [ ] **Step 3: Declare the pack and let the builder hash it**

Add two source entries under pack `warsh-text`, role `text`, `public: false`:
- `kfgqpc-warsh`: copy from `src/data/upstream/warsh/`; never convert it. Write the EULA text next to it if the ZIP ships one; otherwise the manifest links `https://fonts.qurancomplex.gov.sa` and `THIRD-PARTY-NOTICES.md` carries the terms.
- `amiri`: download `https://raw.githubusercontent.com/google/fonts/main/ofl/amiri/Amiri-Regular.ttf` (431,116 bytes) and `OFL.txt`; verify both pinned SHAs.

DigitalKhatt Madina stays out of this pack. Its glyph set is built for Hafs Uthmani text; the Warsh corpus has a different orthography and mark set, so it is not a Warsh face regardless of its cmap.

Coverage is computed against the Warsh text pack's `charType === "word"` codepoints. If a face is missing a codepoint it is marked `selectable: false` and the build fails only if it is the default.

- [ ] **Step 4: Test, build, commit**

```bash
npx tsx scripts/build-font-packs.ts
npx vitest run src/core/font-packs.test.ts && npx eslint src && npx tsup
git add -A
git commit -m "feat: two Warsh text faces (KFGQPC, Amiri)"
```

---

### Task 10: Layout descriptor and Warsh metadata

**Files:**
- Modify: `src/registry/ids.ts`, `src/registry/layouts.ts`
- Create: `scripts/build-warsh-metadata.ts`, `src/data/metadata/surahs-warsh-6214.json`
- Modify: `src/core/data-loader.ts`, `src/core/lookup.ts`, `src/core/bismillah.ts`
- Test: `src/core/warsh-pack.test.ts`, `src/core/pack.test.ts`

**Interfaces:**
- Consumes: Task 8 text pack, Task 9 font pack, `loadSurahs(ayahSpace)`.
- Produces:

```ts
"warsh-azraq-unicode": {
  id: "warsh-azraq-unicode", riwaya: "warsh", tariq: "azraq", encoding: "unicode",
  print: "madani-604", ayahSpace: "warsh-6214", pageCount: 604, ayahCount: 6214,
  text: { id: "warsh-madani-604-unicode", version: "1.0.0" },
  fonts: {
    text: { id: "warsh-text", version: "1.0.0", strategy: "single" },
    ayah: { id: "ayah-quran-2", version: "1.0.0" },
  },
  tajweed: { kind: "data", profile: "warsh-phonemizer-3.0.5" },
  platforms: { web: true, rn: true },
}
```

- [ ] **Step 1: Write the failing test**

```ts
it("exposes the Warsh layout", () => {
  expect(getLayout("warsh-azraq-unicode")).toMatchObject({
    riwaya: "warsh", tariq: "azraq", encoding: "unicode",
    ayahSpace: "warsh-6214", pageCount: 604, ayahCount: 6214,
  });
});

it("uses Warsh verse boundaries", async () => {
  serveDisk();
  expect(await getPageForVerse("2:285", "warsh-azraq-unicode")).not.toBeNull();
  expect(await getPageForVerse("2:286", "warsh-azraq-unicode")).toEqual({
    page: null, verseLocation: null,
  });
  const surah = await getSurah(2, "warsh-6214");
  expect(surah!.versesCount).toBe(285);
  expect(surah!.pages).toEqual([
    (await loadPackIndex("warsh-azraq-unicode"))!.surahs[1].startPage,
    (await loadPackIndex("warsh-azraq-unicode"))!.surahs[1].endPage,
  ]);
});

it("does not invent Warsh juz boundaries", async () => {
  expect(await loadJuzs("warsh-6214")).toEqual([]);
});

it("reads the first verse under a header and bismillah", async () => {
  serveDisk();
  expect((await getFirstVerseOfPage(1, "warsh-azraq-unicode"))!.verse).toBe(1);
});
```

- [ ] **Step 2: Run it and confirm it fails**

Expected: FAIL — unknown layout id.

- [ ] **Step 3: Add the id, descriptor, metadata and statics**

`LAYOUT_IDS` gains `"warsh-azraq-unicode"`; `MushafLayout` follows automatically. `scripts/build-warsh-metadata.ts` copies the Hafs surah objects (names, revelation place/order), replaces `versesCount` from `quran/<s>.json` (`ayahs.length`) and `pages` from the Warsh pack index, and writes `surahs-warsh-6214.json` sorted by id. `generate-static-data.ts` emits it under `metadata["warsh-6214"].surahs`.

`loadJuzs("warsh-6214")` returns `[]` after one warning, because no file is emitted.

- [ ] **Step 4: Test, build, commit**

```bash
npx tsx scripts/build-warsh-metadata.ts
npx tsx scripts/generate-static-data.ts && npx tsx scripts/generate-static-data-rn.ts
npx vitest run && npx eslint src && npx tsup
git add -A
git commit -m "feat: add the warsh-azraq-unicode layout"
```

---

### Task 11: Warsh tajweed profile

**Files:**
- Create: `src/core/tajweed/profiles.ts`, `src/core/tajweed/index.ts` (moves `src/core/tajweed.ts`)
- Create: `scripts/build-warsh-tajweed.ts`
- Create: `src/data/packs/tajweed/warsh-phonemizer-3.0.5/{manifest.json,data.json}`
- Move: `src/data/tajweed/tajweed.json` → `src/data/packs/tajweed/hafs-cpfair/{manifest.json,data.json}`
- Modify: `src/core/tajweed.test.ts` (imports), `src/view/react/line.tsx`, `src/view/react/index.tsx`, `src/core/index.ts`
- Modify: `scripts/build-tajweed.ts` (write to `src/data/packs/tajweed/hafs-cpfair/data.json`, update its log line)
- Test: `src/core/tajweed.test.ts`, `src/core/warsh-tajweed.test.ts`

**Interfaces:**
- Consumes: Warsh `quran/<s>.json` runs; `TajweedWord`, `TajweedRun`.
- Produces:

```ts
export type TajweedGroup = {
  id: string;
  label: { ar: string; en: string };
  colors: { light: string; dark: string };
};

export type TajweedProfile = {
  id: string;
  riwaya: Riwaya;
  rules: readonly string[];
  groups: readonly TajweedGroup[];
  ruleToGroup: Readonly<Record<string, string | null>>;
  /** Group order for overlap resolution; null keeps the Hafs narrowest-wins rule. */
  precedence: readonly string[] | null;
  dataset: PackRef;
};

export function getTajweedProfile(id: string): TajweedProfile | undefined;
export function resolveTajweedProfile(layout: string): TajweedProfile | null;
export function buildWordRuns(
  text: string, runs: readonly TajweedRun[], profile?: TajweedProfile,
): TajweedSegment[];

// TajweedRun becomes [start: number, end: number, rule: string]; the 18-id
// union cannot hold 30 Warsh ids. `TAJWEED_RULES` stays as the Hafs list.
export type TajweedRun = [start: number, end: number, rule: string];
```

- [ ] **Step 1: Write the failing test**

```ts
it("ships 50,083 Warsh spans over 6,136 ayahs, word-relative", () => {
  const data = readJson("src/data/packs/tajweed/warsh-phonemizer-3.0.5/data.json");
  const ayahs = Object.keys(data);
  expect(ayahs).toHaveLength(6136);
  let spans = 0;
  for (const [key, words] of Object.entries(data)) {
    const [surah, verse] = key.split(":").map(Number);
    const text = warshAyahText(surah, verse);
    const flat = words.flatMap(([, runs]) => runs);
    spans += flat.length;
    for (const [start, end] of flat) {
      expect(start).toBeGreaterThanOrEqual(0);
      expect(end).toBeLessThanOrEqual(Array.from(text.split(" ").join(" ")).length);
    }
  }
  expect(spans).toBe(50083);
});

it("resolves overlaps by Warsh precedence, not width", () => {
  const profile = getTajweedProfile("warsh-phonemizer-3.0.5")!;
  const segments = buildWordRuns("بِسْمِ", [[0, 4, "madd_lazim"], [1, 2, "taqlil"]], profile);
  expect(segments.map((s) => s.rule)).toEqual(["madd_lazim", "taqlil", "madd_lazim"]);
});

it("leaves ishmam uncoloured", () => {
  const profile = getTajweedProfile("warsh-phonemizer-3.0.5")!;
  expect(profile.ruleToGroup.ishmam).toBeNull();
  const segments = buildWordRuns("بِسْمِ", [[0, 1, "ishmam"]], profile);
  expect(segments[0].rule).toBe("ishmam");
  expect(profile.groups.some((g) => g.id === "ishmam")).toBe(false);
});
```

- [ ] **Step 2: Run it and confirm it fails**

Expected: FAIL — no profiles module and no Warsh tajweed pack.

- [ ] **Step 3: Convert the dataset**

For each `quran/<s>.json` ayah with `r.length > 0`, split `t` on spaces, compute each word's absolute start, clip every run to the word, and emit `[position, [[localStart, localEnd, rule]]]` under `${surah}:${verse}`. Runs that cross a space contribute a clipped piece to each side. Drop nothing: `ishmam` stays in the data.

The manifest records `textSha256` (open-tarteel's `c6526730…`), `canonDigest` (`cfd0519a…`), phonemizer version `3.0.5`, `tariq: "azraq"`, totals (50,083 spans, 6,136 ayahs, 0 blocked) and `"public": false`.

`loadTajweed(profileId)` fetches `<tajweed pack>/data.json` through the generated `staticData.tajweedPacks` root and caches per profile id; `clearTajweedCache(profileId?)` clears one or all. `profiles.ts` registers `hafs-cpfair` (18 rules, each its own group with today's colours, `precedence: null`) and `warsh-phonemizer-3.0.5` (30 mapped ids + `ishmam: null`; groups `madd, ghunnah, qalqalah, idgham, ikhfa, iqlab, hamz, taqlil, lam_raa`; precedence `taqlil, hamz, lam_raa, qalqalah, iqlab, ikhfa, idgham, ghunnah, madd`).

`buildWordRuns` keeps the current algorithm when `profile` is absent or `precedence` is null, so the 14 existing Hafs tests pass unchanged. When precedence is present, a codepoint takes the rule whose group ranks first; ties go to the later run.

- [ ] **Step 4: Wire the renderer**

`resolveTajweedProfile(layout)` picks `hafs-unicode` → `hafs-cpfair`, `warsh-azraq-unicode` → `warsh-phonemizer-3.0.5`, and `null` for `hafs-v2`/`hafs-v4`. The React view resolves it once when `tajweed` is true and passes it to `Line`; `Line` colours by `group.colors`, not the global map. The existing "no effect on hafs-v2" warning is generalised to "this layout renders single glyphs".

- [ ] **Step 5: Test, build, commit**

```bash
npx tsx scripts/build-warsh-tajweed.ts
npx vitest run && npx eslint src && npx tsup
git add -A
git commit -m "feat: Warsh tajweed profile with group precedence"
```

---

### Task 12: Delivery, docs and the publication gate

**Files:**
- Modify: `docs/architecture/package-layout.md`, `docs/data-sources.md`, `THIRD-PARTY-NOTICES.md`, `CHANGELOG.md`, `docs/guides/mushaf-comparison.md`
- Modify: `scripts/pack-sources.ts`, `scripts/build-page-chunks.ts` (emit `public`)
- Test: `src/core/pack.test.ts`

**Interfaces:**
- Consumes: every pack from Tasks 1–11.
- Produces: `public: boolean` on every manifest; a doc table of layouts and variants; a Warsh section in the notices.

- [ ] **Step 1: Write the failing test**

```ts
it("keeps unlicensed Warsh packs out of publication", () => {
  for (const id of ["warsh-madani-604-unicode", "warsh-text", "warsh-phonemizer-3.0.5"]) {
    expect(readManifest(id).public).toBe(false);
  }
  for (const id of ["hafs-madani-604", "hafs-qcf-v2-pages", "hafs-cpfair"]) {
    expect(readManifest(id).public).toBe(true);
  }
});
```

- [ ] **Step 2: Run it and confirm it fails**

Expected: FAIL — `public` is undefined.

- [ ] **Step 3: Emit the flag and document the surface**

Set `public: false` on every Warsh manifest (the field and its default land in Plan 1, Task 1). The docs state: a pack is publishable only when `public && every source licence is declared`.

Update `docs/architecture/package-layout.md` with the text/font split, roles vs variants, `fontVariant`, and the Warsh entry. Document both delivery paths with a runnable example: `setDataBaseUrl("https://cdn.jsdelivr.net/gh/adelpro/open-quran-view@<commit>/data/packs")` plus `setDataIntegrity("strict")` verifying each chunk against its manifest. Add to `THIRD-PARTY-NOTICES.md`: open-tarteel commit, the QUD corpus (unverified), quranic-phonemizer 3.0.5 (MIT), KFGQPC Warsh (restricted, no conversion), and the fact that Warsh ships locally only. `CHANGELOG.md` gets the new layout, `fontVariant`, and the packaging changes. `docs/data-sources.md` is regenerated from the manifests.

- [ ] **Step 4: Final verification**

```bash
npx tsx scripts/build-page-chunks.ts --check
npx tsx scripts/build-font-packs.ts --check
npx vitest run
npx eslint src
npx tsup
```

Expected: 604 chunks for three text packs, four font packs, two tajweed packs; all tests green.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "docs: Warsh layout, font variants and publication gate"
```