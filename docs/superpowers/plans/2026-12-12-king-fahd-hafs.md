# King Fahd Sources Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove the Quran Foundation API and build both riwayat from King Fahd sources: printed DOCX grid and font, text from Tanzil (Hafs) and QUD (Warsh), ahkam exact on the text each annotates.

**Architecture:** One DOCX parser serves both riwayat. Each riwaya gets two text packs — one with the corpus text and exact ahkam, one with the printed DOCX text and no ahkam — rendered by the same King Fahd face pack on the same printed grid.

**Tech Stack:** TypeScript, tsx build scripts, vitest, the existing pack chunker and provenance gate.

**Spec:** `docs/superpowers/specs/2026-12-12-king-fahd-hafs-design.md`

## Status (2026-12-12)

| Task | State |
| --- | --- |
| 1. DOCX parser | **done** — `bdf4b39` |
| 2. `hafs-tanzil-604` | **done** — `0f49c08` |
| 3. `hafs-madani-print-604` | **done** — `e807aee` (id is `hafs-madani-print-604`, not `hafs-madani-604`: that id is the QCF glyph pack) |
| 4. Warsh rename + printed pack | **done** — `afad0fd` (the printed pack takes its ayah boundaries from the existing Warsh coordinates) |
| 5. `hafs-text` font pack | **done** — `19bec65` |
| 6. Registry (four layouts, `textEdition`) | **done** — `1e12cd6`; stale defaults and tests finished in `1c67934` (6b) |
| 7. Delete the QF packs | **done** — `6297604` |
| 8. Delete the QF code, credentials, metadata | **done** — `9ceb967` |
| 9. Docs and release note | **done** — `e0ebc86` |
| 10. Whole-branch verification | **done** — `1b04577` |
| 11. Final branch review | **done** — see the ledger's review lines |

Known measurements to reuse: Hafs grid 604 / 9,046 / 114 / 112 / 8,820; Warsh grid 604 / 9,046 / 114 / 113 / 8,819; Hafs totals 77,429 words / 6,236 ayat / 70,085 ranges; Warsh totals 77,425 / 6,214 / 50,083.

## Global Constraints

- No QF endpoint, credential, pack or font may remain after Task 8.
- Ahkam are codepoint ranges into the exact text stored in the pack; no render-time alignment.
- A font that is not at zero missing on the text it serves must not ship.
- Hafs totals: 604 pages, 9,046 line records, 114 headers, 112 bismillah, 8,820 text lines, 77,432 printed words, 6,236 ayat, 70,085 ahkam ranges. (Surah 1's basmala is ayah 1, so Hafs prints 112 basmala lines, not Warsh's 113.)
- Warsh totals: 604 pages, 9,046 line records, 8,819 text lines, 77,425 words, 6,214 ayat, 50,083 ahkam ranges.
- `public: false` for the QUD and cpfair packs until licensing is written down; `public: true` for the printed-text packs.
- KFGQPC fonts ship unmodified; no WOFF2 conversion.
- Pins: hafs zip `db6329e4…`, Hafs DOCX `6e54d881…`, V30 `c9dd7e71…`, warsh zip `45ee1b4f…`, Warsh DOCX `647c7b73…`, Warsh TTF `57e48b5a…`, Tanzil `abe6447a…`, cpfair `151d616a…`, QUD text `c6526730…`, QUD ahkam `52af8dd1…` (LF form).

## Naming (locked)

| Layout id | Text pack | Font pack | Ahkam |
| --- | --- | --- | --- |
| `hafs-tanzil-unicode` | `hafs-tanzil-604` | `hafs-text` | cpfair, exact |
| `hafs-madani-unicode` | `hafs-madani-print-604` | `hafs-text` | none |
| `warsh-azraq-qud-unicode` | `warsh-qud-604` | `warsh-text` | QUD, exact |
| `warsh-azraq-madani-unicode` | `warsh-madani-604` | `warsh-text` | none |

`Encoding` keeps only `qcf-v2 | qcf-v4 | unicode`; a new `textEdition` field names the text source. `hafs-uthmani`, `warsh-azraq-unicode`, `hafs-uthmani-604`, `warsh-madani-604-unicode` and `hafs-unicode-text` are renamed by this plan; none is published.

## Review Focus

- **A DOCX row that is neither header, bismillah nor text.** Expected: counted, reported, and the build refuses to write a pack.
- **An ayah whose corpus word count differs from the grid ordinals.** Expected: a named exception list, not "close enough".
- **A range that starts or ends inside a word.** Expected: clipped to the span, never extended into the neighbour.
- **A consumer pinning a removed or renamed id.** Expected: `requireLayout` throws with the known ids, release note names the replacements.
- **A rebuilt pack whose provenance hash disagrees with the committed chunks.** Expected: the build fails.

---

### Task 1: King Fahd DOCX grid parser

**Files:** Create `scripts/kfgqpc-docx.ts`, `scripts/kfgqpc-docx.test.ts`.

**Interfaces:**
- Produces: `parseKfgqpcDocx(xml: string): { pages: { page: number; lines: Line[] }[] }` with `Line = { kind: "header" | "bismillah" | "text" | "empty"; words: { ayah: number; ordinal: number; kind: "word" | "end" }[] }`.

- [ ] **Step 1: failing test** — assert 604 pages, 9,046 lines, 114 headers, 113 bismillah, 6,236 end markers, and no bismillah on page 187.
- [ ] **Step 2: run it** — `npx vitest run scripts/kfgqpc-docx.test.ts` → FAIL (`parseKfgqpcDocx is not a function`).
- [ ] **Step 3: implement** — linear scan of `document.xml`: `<w:br/>` line, `<w:br w:type="page"/>` page, `</w:p>` paragraph; `U+06DD` + digits ends an ayah; ordinals restart per ayah; end marker gets 0.
- [ ] **Step 4: run** — PASS, 3 tests.
- [ ] **Step 5: commit** — `feat(scripts): parse the King Fahd DOCX grid`.

### Task 2: `hafs-tanzil-604` (Tanzil + cpfair on the King Fahd grid)

**Files:** Create `scripts/build-hafs-pack.ts`; modify `scripts/text-pack-totals.ts`, `scripts/pack-sources.ts`; extend `src/core/uthmani-pack.test.ts`.

**Interfaces:** Consumes Task 1. Produces pack `hafs-tanzil-604` with `word.tajweed` and `provenance.json`.

- [ ] **Step 1: failing test** — 604 pages / 9,046 lines / 114 headers; 70,085 ranges all in bounds.
- [ ] **Step 2: run it** — FAIL (old QF grid totals).
- [ ] **Step 3: implement** — grid from Task 1; Tanzil words mapped by ordinal; cpfair ranges intersected with word spans; `WORD_COUNT_EXCEPTIONS` names any mismatch (37:130) and fails otherwise; write via `build-page-chunks.ts`; provenance with zip/DOCX/Tanzil/cpfair hashes.
- [ ] **Step 4: run** — `npx tsx scripts/build-hafs-pack.ts` → 77,429 / 6,236 / 70,085; tests PASS.
- [ ] **Step 5: commit** — `feat(data): build hafs-tanzil-604 on the King Fahd grid`.

### Task 3: `hafs-madani-print-604` (printed text, no ahkam)

**Files:** Extend `scripts/build-hafs-pack.ts` with a `--text=docx` mode; same tests file.

- [ ] **Step 1: failing test** — pack exists, 604 pages, no `word.tajweed` anywhere, first ayah reads the DOCX spelling.
- [ ] **Step 2: run it** — FAIL (no pack).
- [ ] **Step 3: implement** — take the DOCX words as text instead of Tanzil; strip `U+06DD` markers; keep the grid; provenance records the DOCX as the text input.
- [ ] **Step 4: run** — totals 77,4xx / 6,236; tests PASS.
- [ ] **Step 5: commit** — `feat(data): build hafs-madani-604 from the printed page`.

### Task 4: Warsh rename and `warsh-madani-604`

**Files:** Rename `src/data/packs/text/warsh-madani-604-unicode` → `warsh-qud-604`; extend `scripts/build-warsh-pack.ts` with a printed mode; update `src/core/warsh-pack.test.ts`.

- [ ] **Step 1: failing test** — both packs exist with their totals; only the QUD pack has ahkam.
- [ ] **Step 2: run it** — FAIL (rename missing).
- [ ] **Step 3: implement** — rename directory and manifest id; add printed mode reading the Warsh DOCX text; update sources and `EXPECTED`.
- [ ] **Step 4: run** — both packs at 604 / 77,425 / 6,214; tests PASS.
- [ ] **Step 5: commit** — `feat(data): name the Warsh packs by edition and add the printed one`.

### Task 5: `hafs-text` font pack

**Files:** Modify `scripts/font-sources.ts`, `scripts/build-font-packs.ts`; rename `hafs-unicode-text` → `hafs-text`; create the pack.

- [ ] **Step 1: failing test** — `hafs-text` defaults to `kfgqpc-hafs-v30`, four variants, every one at zero missing on both Hafs packs.
- [ ] **Step 2: run it** — FAIL (pack missing).
- [ ] **Step 3: implement** — V30 (301,356 B, `c9dd7e71…`, EULA) + Amiri/Scheherazade/Noto (OFL, committed licence texts); coverage gate per pack; regenerate static maps.
- [ ] **Step 4: run** — `npx tsx scripts/build-font-packs.ts` → four variants, zero missing; tests PASS.
- [ ] **Step 5: commit** — `feat(fonts): add the King Fahd Hafs face pack`.

### Task 6: Registry — four layouts, `textEdition`, no `uthmani` encoding

**Files:** `src/registry/ids.ts`, `types.ts`, `layouts.ts`, `src/core/pack.test.ts`.

- [ ] **Step 1: failing test** — `LAYOUT_IDS` equals the four locked ids; `Encoding` no longer includes `uthmani`; each descriptor carries `textEdition`; `requireLayout("hafs-v2")` throws.
- [ ] **Step 2: run it** — FAIL.
- [ ] **Step 3: implement** the table in the Naming section verbatim.
- [ ] **Step 4: run** — PASS.
- [ ] **Step 5: commit** — `feat!: four King Fahd layouts with explicit text editions`.

### Task 7: Delete the QF packs

- [ ] **Step 1: failing test** — no directory named `hafs-madani-604-unicode`, `hafs-qcf-v2-pages`, `hafs-qcf-v4-pages`, or the old `hafs-madani-604` glyph pack remains.
- [ ] **Step 2: run it** — FAIL.
- [ ] **Step 3: delete** the packs, regenerate static data, fix references.
- [ ] **Step 4: run** — PASS.
- [ ] **Step 5: commit** — `chore!: delete the QF text and font packs`.

### Task 8: Remove QF code, credentials and metadata dependency

**Files:** delete `scripts/qf-api.ts`, `page-transform.ts`, `fetch-pages.ts`, `fetch-metadata.ts`, `.env`, `.env.example`; create `src/data/metadata/surahs.json` + `provenance.json`; modify `package.json`, `pack-sources.ts`, `font-sources.ts`.

- [ ] **Step 1: failing test** — no `quran.foundation` / `QF_CLIENT` / `text_qpc_hafs` in `src`, `scripts` or `docs`; `surahs.json` has 114 names from the DOCX headers.
- [ ] **Step 2: run it** — FAIL.
- [ ] **Step 3: delete and regenerate**; metadata from headers + pack index, no network.
- [ ] **Step 4: run** — PASS, `npx eslint src`, `npx tsup`.
- [ ] **Step 5: commit** — `chore!: remove the Quran Foundation API and credentials`.

### Task 9: Docs and release note

- [ ] **Step 1: failing test** — the QF-free test from Task 8 covers docs too.
- [ ] **Step 2: run it** — FAIL with remaining docs.
- [ ] **Step 3: rewrite** notices, index, package-layout, font-loading, font-compatibility, mushaf-comparison, data-generation, data-provenance; delete `api-integration.md`; regenerate `data-sources.md`; state the four ids, the breaking change, and the two licence positions.
- [ ] **Step 4: run** — PASS.
- [ ] **Step 5: commit** — `docs: document the King Fahd-only source chain`.

### Task 10: Whole-branch verification

- [ ] **Step 1:** `npx vitest run && npx eslint src && npx tsup` → all pass.
- [ ] **Step 2:** `npx tsx scripts/build-hafs-pack.ts --check` → 604 / 9,046 / 114 / 113 / 77,429 / 6,236 / 70,085 and matching provenance.
- [ ] **Step 3:** render one page per layout (four) and confirm coloured segments where expected and no font fallback.
- [ ] **Step 4:** commit any fixes — `chore: verify the King Fahd-only branch`.
