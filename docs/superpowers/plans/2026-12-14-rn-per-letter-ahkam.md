# RN Per-Letter Ahkam Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Render per-letter ahkam colours in `OpenQuranViewRN` with intact Arabic joins and ligatures.

**Architecture:** Add `rnWordSegments` in core using the existing owner/rank resolution, cluster combining marks, merge lam-alif ligatures, and insert U+200D at joining run boundaries. The RN `WordRun` renders the resulting runs as nested coloured `Text` spans while `wordSegments` remains unchanged for React/web.

**Tech Stack:** TypeScript 5, React 19, React Native 0.88 (stubbed in jsdom tests), Vitest 4, yarn 4.

**Spec:** `docs/superpowers/specs/2026-12-14-rn-per-letter-ahkam-design.md`

## Global Constraints

- `wordSegments` output must stay unchanged for React and web.
- Keep `wordAhkamColor` exported from `core`.
- Only colours, rules, and ZWJ may differ in RN segments; stripping U+200D must equal the original word text.
- No new runtime dependencies, no React/web edits, no version bump or publish.

## Review Focus

- A word starting with a combining mark must not crash or lose the mark.
- A lam-alif ligature with mixed rules chooses one non-null or higher-precedence rule and stays one run.
- Right-joining letters must not receive ZWJ on their left boundary.
- `ahkam={false}` and ayah-end markers must remain plain ink.
- Component tests must strip U+200D when asserting the word's visible text.

---

### Task 1: Core RN-safe segmenter

**Files:**
- Modify: `src/core/word-tajweed.ts`
- Test: `src/core/word-tajweed.test.ts`

**Interfaces:**
- Produces: `export function rnWordSegments(word: Word, precedence?: readonly string[]): WordSegment[]`
- Consumes: existing `Word`, `WordSegment`, `TAJWEED_COLORS`, precedence ranks.

- [ ] **Step 1: Write failing core tests**

Create `src/core/word-tajweed.test.ts` covering plain word, marks staying attached, lam-alif winner, ZWJ insertion, no ZWJ after right-joining, and ZWJ stripping back to original text.

- [ ] **Step 2: Run test to verify it fails**

Run: `yarn vitest run src/core/word-tajweed.test.ts`
Expected: FAIL because `rnWordSegments` is not exported.

- [ ] **Step 3: Implement `rnWordSegments` and update `wordAhkamColor` comment**

Refactor shared owner/rank resolution in `src/core/word-tajweed.ts`; add Arabic joining sets, mark check, clustering, lam-alif merge, and ZWJ boundary insertion.

- [ ] **Step 4: Run core tests**

Run: `yarn vitest run src/core/word-tajweed.test.ts src/core/word-ahkam-color.test.ts src/core/edition-smoke.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/core/word-tajweed.ts src/core/word-tajweed.test.ts
git commit -m "feat(view-rn): add shape-safe rnWordSegments"
```

### Task 2: RN WordRun per-letter rendering

**Files:**
- Modify: `src/view/rn/line-content.tsx`
- Test: `src/view/rn/__tests__/ahkam-and-positions.test.tsx`
- Test: `src/view/rn/__tests__/page.test.tsx` (only if assertions need updating)

**Interfaces:**
- Consumes: `rnWordSegments(word, mushafLayout precedence?)` from Task 1.
- Produces: `WordRun` nested `<Text style={{ color }}>` spans for coloured runs, plain strings for uncoloured runs, `numberOfLines={1}`, parent ink colour.

- [ ] **Step 1: Update component tests**

Change the ahkam test to assert the coloured run has the ikhfa colour, the word content with U+200D stripped matches the original word, and `ahkam={false}` stays plain. Add a multi-run assertion covering two colours.

- [ ] **Step 2: Run test to verify it fails**

Run: `yarn vitest run src/view/rn/__tests__/ahkam-and-positions.test.tsx`
Expected: FAIL because `WordRun` still colours the whole word with `wordAhkamColor`.

- [ ] **Step 3: Update `WordRun`**

Import `rnWordSegments`; remove `wordAhkamColor` usage; compute `hasPerLetterAhkam`; render nested coloured spans or original text; add `numberOfLines={1}`; update comments.

- [ ] **Step 4: Run RN tests**

Run: `yarn vitest run src/view/rn`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/view/rn/line-content.tsx src/view/rn/__tests__/ahkam-and-positions.test.tsx src/view/rn/__tests__/page.test.tsx
git commit -m "feat(view-rn): render per-letter ahkam colours"
```

### Task 3: Changelog, full verification, merge and push

**Files:**
- Modify: `CHANGELOG.md`

- [ ] **Step 1: Update changelog**

Replace the old React Native "draws ahkam editions in ink" bullet with the new per-letter behaviour and note `wordAhkamColor` stays exported.

- [ ] **Step 2: Run full verification**

Run: `yarn vitest run`, `yarn lint`, `yarn build`.
Expected: all pass; `dist/view/rn/index.js` contains `rnWordSegments`.

- [ ] **Step 3: Commit changelog**

```bash
git add CHANGELOG.md
git commit -m "docs(view-rn): update changelog for per-letter ahkam"
```

- [ ] **Step 4: Merge into `develop` and push**

Fast-forward/merge `fix/rn-per-letter-ahkam` into `develop` (already at `origin/develop` rc.3), confirm no behind commits, then `git push origin develop`.
