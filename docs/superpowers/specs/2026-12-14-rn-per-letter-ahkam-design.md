# RN per-letter ahkam colours — design

Date: 2026-12-14
Status: approved approach (A), awaiting design approval

## Intent and why

The React and web views colour ahkam letters individually with `wordSegments`.
The React Native view colours a whole word with `wordAhkamColor` because an
earlier nested-`<Text>` experiment (2026-12-12, issue #18) broke cursive
Arabic joins on Android: React Native shapes each styled nested `Text` run on
its own.

Mubin's local patch (`scripts/patch-open-quran-view.mjs`, restored in
`101f8e0`) already renders per-letter colours correctly on the Pixel 9 Pro
emulator. It keeps the word inside one `Text`, splits it only at rule
boundaries, keeps combining marks and lam-alif clusters intact, and inserts
U+200D (ZWJ) at boundaries that must continue joining so each run is shaped in
its correct joining form.

This change ports that proven algorithm into `open-quran-view` source so a
normal release renders per-letter ahkam in React Native without the fragile
postinstall dist patch.

## Goals

- `OpenQuranViewRN` colours ahkam letters per rule run, matching the React and
  web views' colours and ranges.
- Every word keeps its Arabic joins and mandatory ligatures when rendered on
  Android (new architecture) and in jsdom tests.
- `wordSegments` output for the React and web views stays byte-for-byte
  unchanged.
- Unit and RN component tests cover the clustering, lam-alif, ZWJ, and
  multi-colour word cases.
- `wordAhkamColor` stays exported from `core` for existing hosts.

## Non-goals

- No changes to the React or web views, or to the shared `wordSegments`
  implementation/output.
- No Skia/HarfBuzz/native module, no new runtime dependencies.
- No package version bump, tag, npm publish, or Mubin patch removal in this
  change; those are follow-ups after the release is verified.
- No unrelated highlight/measure patches from Mubin's script (gapless verse
  backdrop, word-box measurement, font-loader changes).

## Constraints

- React Native's new architecture shapes each styled nested `Text` span on
  its own, so colour boundaries must not land inside a combining-mark cluster
  or a mandatory lam-alif ligature, and joining letters need a ZWJ neighbour.
- ZWJ is a rendering aid only; it must never leak into `word.text`, word
  payloads, or `wordSegments` for other platforms.
- The existing public API and `WordSegment` shape stay compatible.

## Approaches considered

- **A (chosen): RN-only shape-safe segmenter.** Add a new core helper used
  only by the RN view; keep `wordSegments` untouched for React/web. Trades a
  little duplication/shared-owner refactoring for zero risk to working web
  output.
- **B: change `wordSegments` for all views.** Less code, but puts U+200D into
  React/web DOM text and copy/accessibility, and risks changing working
  rendering.
- **C: Skia/HarfBuzz native shaping.** Correct long-term, but requires a dev
  build, new dependencies, and much more work; the Text-based ZWJ approach
  already works on device.

## How it will be built

1. **Core helper** in `src/core/word-tajweed.ts` (exported through
   `core`, additive public API; working name `rnWordSegments`, final name is
   the builder's call):
   - Extract the existing owner/rank resolution into a private helper shared
     with `wordSegments`, leaving `wordSegments` output unchanged.
   - Cluster code points into base letters plus attached Arabic marks. Attach
     marks to the preceding cluster and let a coloured/ranked mark contribute
     its rule to the cluster, matching Mubin's patch.
   - Protect lam-alif: when `ل` is followed by `ا أ إ آ ٱ` and the rules
     differ, choose one winner for both clusters (the non-null rule wins;
     otherwise the lower precedence rank) so the ligature is never split
     across spans.
   - Merge adjacent clusters with the same rule into runs; colour from
     `TAJWEED_COLORS`.
   - Insert U+200D at a run boundary when the left run's last base is
     dual-joining and the right run's first base is dual-joining or
     right-joining. Use the joining sets from Mubin's patch (Arabic letters
     plus extended forms) so the Android shaping matches the proven case.
2. **RN rendering** in `src/view/rn/line-content.tsx`:
   - `WordRun` uses the new helper when `ahkam` is on, the word is not an
     ayah end, and the word has tajweed ranges with at least one colour.
   - Render the parent `Text` in the normal ink colour (no whole-word
     `wordAhkamColor` fallback), with `numberOfLines={1}`.
   - Children: coloured runs as nested `<Text style={{ color }}>` spans;
     uncoloured runs as plain strings inside the parent `Text`; if no run is
     coloured, keep the original single string.
   - Keep press/long-press/highlight behaviour unchanged. Stop calling
     `wordAhkamColor` from the RN view, but keep it exported.
3. **Tests**:
   - Core unit tests for the helper: combining marks, lam-alif merged with
     winning colour, ZWJ insertion/omission, precedence/ranks, plain words,
     and removing U+200D yields the exact original word text.
   - Update `src/view/rn/__tests__/ahkam-and-positions.test.tsx` and any
     affected `page.test.tsx` assertions to check per-run colours, preserved
     word text (accounting for zero-width ZWJ in the DOM stub), ayah-end ink,
     and `ahkam={false}`.
   - Run the core/RN tests, lint, and build; confirm the generated dist bundle
     contains the helper and no longer relies on the Mubin patch.

## What is left to the builder

- Final helper name and exact joining-set constants.
- Exact test fixtures and any docs/changelog wording.
- Post-merge follow-ups outside this change: release a new rc, verify in
  Mubin on the Android emulator, remove Mubin's postinstall patch, and close
  issue #18.
