# Warsh V30 Migration — Completion Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish the replacement of the V21 Warsh edition with V30 so the package builds, tests pass, and the two Warsh layouts list their faces and render.

**Architecture:** The registry already names the pair (`warsh-azraq-qud-unicode` → `warsh-v30-604`, `warsh-azraq-madani-unicode` → `warsh-v30-print-604`, both on font pack `warsh-text`). What is missing is the generated layer: the printed twin has pages but no manifest/index, the `warsh-text` pack has a TTF but no manifest or sibling faces, and every generated static file still describes the retired single-face pack. Nothing is committed.

**Tech Stack:** TypeScript, tsx, tsup, vitest, Vite playground.

**Spec:** `docs/architecture/warsh-v30.md` (source, encoding table, alignment fix, migration notes).

## Global Constraints

- Layout ids are unchanged and must stay unchanged: `warsh-azraq-qud-unicode` (ahkam) and `warsh-azraq-madani-unicode` (no ahkam). `warsh-azraq-v30-unicode` no longer exists.
- Text packs: `warsh-v30-604` (50,083 ahkam ranges) and `warsh-v30-print-604` (0 ranges). Both 604 pages, 9,046 line records, 8,819 text lines, 77,427 words, 6,214 ayat.
- Font pack `warsh-text` version `2.0.0`, default face `kfgqpc-warsh-v30`, three faces, each 73/73 codepoints. Amiri and Amiri Quran stay out (62/73, 60/73).
- The KFGQPC TTF is committed unmodified: no WOFF2, no subsetting (EULA).
- `yarn lint` is broken on this machine (ENAMETOOLONG); use `npx eslint src`.
- Generated files are never hand-edited: `src/core/static/*` and every pack `manifest.json`.

## Review Focus

- A consumer on `warsh-azraq-qud-unicode` now gets different characters under the same id; copy/search output changes and saved word keys shift by one after 27:20 word 4 and 36:21 word 1. The migration note must stay discoverable from the README/index.
- An empty font picker, not an error, is what a stale `font-defaults.ts` produces. Task 4 pins it with a browser check.
- The builder now depends on a pack that is no longer shipped. Task 5 pins the documented anchor restore so a future maintainer does not discover it by failing.

---

### Task 1: Clean the tree

**Files:**
- Delete: `src/data/packs/text/warsh-v30-print-604/pages/src/` (stray nested copy)
- Delete: `src/data/packs/fonts/warsh-text-v30/` (superseded single-face pack)
- Verify: no V21 identifiers remain outside docs history

**Interfaces:**
- Produces: a tree with exactly three text packs and three font packs.

- [ ] **Step 1: Remove the stray trees**

```powershell
Remove-Item -Recurse -Force src/data/packs/text/warsh-v30-print-604/pages/src, src/data/packs/fonts/warsh-text-v30
```

- [ ] **Step 2: Verify the pack directories**

Run: `Get-ChildItem src/data/packs/text, src/data/packs/fonts -Directory | Select-Object -ExpandProperty Name`
Expected: text = `hafs-madani-print-604, hafs-tanzil-604, warsh-v30-604, warsh-v30-print-604`; fonts = `ayah-quran-2, hafs-text, warsh-text`.

- [ ] **Step 3: Verify no live reference to a retired id**

Run: `git grep -n -e 'warsh-qud-604' -e 'warsh-madani-print-604' -e 'warsh-text-v30' -e 'warsh-azraq-v30-unicode' -- src scripts playground`
Expected: no output (docs history may still mention V21 in `docs/architecture/open-quran-view-journey.md` and `docs/superpowers/*`, which is fine).

### Task 2: Build the printed twin

**Files:**
- Modify (generated): `src/data/packs/text/warsh-v30-print-604/{manifest.json,index.json,pages/*.json}`

**Interfaces:**
- Consumes: 604 stripped pages already written by the builder's print pass.
- Produces: `manifest.json` with `totals = {pages: 604, lines: 9046, textLines: 8819, words: 77427, ayahs: 6214}`.

- [ ] **Step 1: Run the chunker for the pack**

Run: `npx tsx scripts/build-page-chunks.ts warsh-v30-print-604`
Expected: `warsh-v30-print-604: 604 chunks, 77427 words, 6214 ayahs, source sha256 …`

- [ ] **Step 2: Verify the manifest**

Run: `node -e "const m=require('./src/data/packs/text/warsh-v30-print-604/manifest.json');console.log(m.totals, m.sources.length)"`
Expected: the totals above and `2` sources (text, layout).

- [ ] **Step 3: Commit**

```bash
git add src/data/packs/text/warsh-v30-print-604
git commit -m "feat(warsh): add the printed V30 twin"
```

### Task 3: Build the multi-face font pack

**Files:**
- Create (generated): `src/data/packs/fonts/warsh-text/manifest.json`
- Create (downloaded): `ScheherazadeNew-Regular.ttf`, `NotoNaskhArabic.ttf`, `licenses/*-OFL.txt`

**Interfaces:**
- Consumes: `FONT_SOURCES["warsh-text"]` with variants `kfgqpc-warsh-v30, scheherazade-new, noto-naskh-arabic`.
- Produces: `default: "kfgqpc-warsh-v30"`, three variants each `coverage: {required 73, present 73, missing: []}`.

- [ ] **Step 1: Run the font builder**

Run: `npx tsx scripts/build-font-packs.ts`
Expected: `Generated font pack warsh-text`; the run fails loudly if any face misses a codepoint.

- [ ] **Step 2: Verify coverage and order**

Run: `node -e "const m=require('./src/data/packs/fonts/warsh-text/manifest.json');console.log(m.default, m.variants.map(v=>v.id+':'+v.coverage.present+'/'+v.coverage.required))"`
Expected: `kfgqpc-warsh-v30 kfgqpc-warsh-v30:73/73 scheherazade-new:73/73 noto-naskh-arabic:73/73`

- [ ] **Step 3: Commit**

```bash
git add src/data/packs/fonts/warsh-text
git commit -m "feat(warsh): ship three faces for the V30 text"
```

### Task 4: Regenerate statics, build, verify the picker

**Files:**
- Modify (generated): `src/core/static/{fonts,fonts.rn,data,data.rn,font-defaults}.ts`
- Modify (build output): `dist/`

**Interfaces:**
- Consumes: the two manifests from Tasks 2 and 3.
- Produces: `font-defaults.ts` mapping `"warsh-text"` to three faces, and a `dist` whose registry has four layouts.

- [ ] **Step 1: Regenerate the four static files**

Run in order: `npx tsx scripts/generate-static-fonts.ts`, `generate-static-data.ts`, `generate-static-fonts-rn.ts`, `generate-static-data-rn.ts`
Expected: each prints its `Generated …` line.

- [ ] **Step 2: Assert the generated map**

Run: `Select-String -Path src/core/static/font-defaults.ts -Pattern 'warsh-text' -SimpleMatch`
Expected: a `"warsh-text": [ … ]` entry with the three face ids, and no `warsh-text-v30`.

- [ ] **Step 3: Build**

Run: `yarn build`
Expected: tsup exits 0 and copies data and fonts.

- [ ] **Step 4: Verify in the browser**

Run: the Vite dev server (`yarn workspace vite-react dev`), open `http://localhost:5173/?page=1`, select "Warsh (ahkam)".
Expected: the font dropdown lists three faces, the page renders V30 characters with ahkam colours, and the footer reads 1 / 604. Repeat for "Warsh (printed page)": same faces, no colours.

- [ ] **Step 5: Commit**

```bash
git add src/core/static dist playground
git commit -m "chore(warsh): regenerate statics for the V30 pair"
```

### Task 5: Prove the whole suite green

**Files:**
- Test: `src/core/warsh-v30-pack.test.ts`, `src/core/pack.test.ts`

**Interfaces:**
- Consumes: everything above.
- Produces: a green `npx vitest run` and a documented anchor restore for the builder.

- [ ] **Step 1: Run the suite**

Run: `npx vitest run`
Expected: all files pass. The new test asserts both twins' totals, the two splits, 50,083 ranges on the ahkam twin and none on the printed one, and the three faces at 73/73.

- [ ] **Step 2: Fix what fails, in the failing test's terms**

The likely failures are expectation strings that still name a retired id. Change them to the ids in Global Constraints; do not weaken an assertion to make it pass.

- [ ] **Step 3: Verify the builder's anchor path fails clearly**

Run: `npx tsx scripts/build-warsh-v30-pack.ts`
Expected: it fails on the missing anchor pack and prints the restore recipe, rather than a stack trace. If it does not, add that guard to the builder.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "test(warsh): cover the V30 pair and its faces"
```

### Task 6: Close the documentation loop

**Files:**
- Modify: `README.md`, `docs/api/views.md`, `docs/guides/{simple-guide,font-loading,font-compatibility,data-provenance,data-generation}.md`, `THIRD-PARTY-NOTICES.md`

**Interfaces:**
- Consumes: the final ids and pack names.
- Produces: no current-state doc names a retired id or pack.

- [ ] **Step 1: Sweep the current-state docs**

Run: `git grep -n -e 'warsh-qud-604' -e 'warsh-madani-print-604' -e 'warsh-text-v30' -e 'warsh-azraq-v30-unicode' -- README.md docs/api docs/guides THIRD-PARTY-NOTICES.md`
Expected: only historical narratives (journey, plans). Rewrite the rest to the pair; in `font-compatibility.md`, record that Amiri is excluded from `warsh-text` at 62/73 and Amiri Quran at 60/73.

- [ ] **Step 2: Verify the changelog entry**

Read `CHANGELOG.md` under `[Unreleased] → Changed`.
Expected: the breaking note names the ids, the new edition, the shifted word keys, and links `docs/architecture/warsh-v30.md`.

- [ ] **Step 3: Run the style gate on the changed prose**

Run: `node C:\Users\adelpro\.agents\skills\avoid-ai-writing\scripts\check-style.js docs/architecture/warsh-v30.md --config C:\Users\adelpro\.config\opencode\house-style.json`
Expected: exit 0.

- [ ] **Step 4: Commit**

```bash
git add README.md docs THIRD-PARTY-NOTICES.md CHANGELOG.md
git commit -m "docs(warsh): record the V30 migration"
```

## Rollback

The migration is one branch. `git revert` on the migration commits restores the V21 packs, face and ids; the V30 pack and alignment module can stay, unreferenced, or be dropped in the same revert.

## Open decisions

1. **Word keys.** Keeping the ids means a consumer's saved per-word keys silently shift in two ayat. If that is unacceptable, the alternative is new ids (`warsh-azraq-v30-unicode`) and a deprecation of the old ones. The current plan keeps the ids because that is what the package owner asked for.
2. **README ordering.** Whether the Warsh pair should be presented before the Hafs pair in the README's edition list. Current docs list Hafs first; no functional impact.
