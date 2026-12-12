# Multi-riwaya expansion — design

**Status:** approved 2026-12-12 (packaging C, Hafs + Warsh defaults, five editions,
web-only externals, Scheherazade + Noto everywhere, Amiri only for Duri/Shubah).

## Intent

open-quran-view ships Hafs and Warsh as page-exact printed mushafs. The other
King Fahd narrations exist as complete Unicode editions (TTF + full-mushaf DOCX)
but are absent from the package. This design adds Qalun, Duri, Susi, Shubah and
Bazzi as opt-in printed layouts without growing the default install.

## What was verified

| riwaya | archive | font | pages | ayat | words | text cps | font covers |
|---|---|---|---|---|---|---|---|
| Qalun | `qalun-3.0.zip` 1,021,190 B | KFGQPC Qalun V3 | 604 | 6,214 | 77,427 | 81 | 81/81 |
| Duri | `duri-2.0.zip` 850,666 B | KFGQPC Douri Uthmanic | 604 | 6,217 | 77,425 | 83 | 83/83 |
| Susi | `susi-3.0.zip` 1,087,033 B | KFGQPC Susi V3 | 604 | 6,218 | 77,427 | 91 | 91/91 |
| Shubah | `shubah-3.0.zip` 825,959 B | KFGQPC Shubah V3 | 604 | 6,236 | 77,432 | 81 | 81/81 |
| Bazzi | `bazzi-3.0.zip` 849,749 B | KFGQPC Bazzi V3 | 604 | 6,220 | 77,429 | 86 | 86/86 |

Every edition prints 604 pages / 9,046 line records / 114 headers / 8,819–8,820
text lines. Duri 2.0 numbers ayat with bare Arabic-Indic digits (no U+06DD); the
other four use U+06DD. Shubah and Bazzi carry 112 basmala lines, the rest 113.

Susi's own print numbers al-Mulk as 31 ayat (it splits 67:30), so its space is
6,218 — older mirrors and quran-json say 6,217. The edition's markers are
authoritative.

OFL fallback coverage: Scheherazade New and Noto Naskh cover 100% of all five
editions. Amiri covers Duri (83/83) and Shubah (81/81) only — it misses 9/81
Qalun, 7/91 Susi, 3/86 Bazzi, so those packs exclude it.

Tajweed: `quranic-phonemizer` 3.0.5 supports Hafs and Warsh only; no public
per-letter ahkam exists for the five editions. They ship without a `tajweed`
layer, like the printed Hafs/Warsh twins.

## Goals

- Five new layouts, one per edition, page-exact from the King Fahd DOCX.
- The npm tarball keeps only Hafs + Warsh data.
- A consumer can opt into a riwaya with `setDataBaseUrl(cdnRoot)` alone.
- Every count, codepoint and font coverage is enforced at build time.

## Non-goals

- Ahkam/tajweed for the new riwayat.
- Qumbul (no current King Fahd print; 2021 v07 mirror only).
- React Native support for external packs (needs a remote loader).
- A picker UI or hosting setup.

## Anti-goals

- An external pack reaching `dist/` or the tarball.
- A pack that resolves verse keys in the wrong ayah space.
- A font fallback that silently draws tofu instead of failing the build.

## Approaches considered

**Packaging.** (A) ship all packs in the package (+55 MB); (B) a separate npm
package per riwaya; (C) keep packs in the repo, exclude them from `dist/`, serve
them from the project CDN. Chosen: C. The loader already supports a pack root
via `setDataBaseUrl`; the cost is a bundled allowlist in tsup, the static
generators and the publish gate.

**Builder.** (A) parameterise `build-warsh-v30-pack.ts`; (B) a new DOCX-only
builder. Chosen: B. The Warsh builder exists to project V21 coordinates and ahkam
onto V30 characters; the new editions have no anchor, their DOCX records the
printed lines directly (verified 8,819/8,820 text lines), and their text needs no
merging. Reuse `parseKfgqpcDocx`, `build-page-chunks` and the expect/totals
tables; add `toPrintPages` for the DOCX → `Page[]` step.

**Storage.** (A) a top-level `packs-external/` tree; (B) the same
`src/data/packs` tree plus a bundled allowlist. Chosen: B — every existing tool
(`build-page-chunks`, font packs, totals) keeps working; exclusion is enforced in
one derived helper used by tsup, both static generators and the publish gate.

## Decisions

- Defaults: the four Hafs/Warsh layouts; `bundled: true` remains the descriptor
  default, the five new layouts set `bundled: false`.
- Ids: `qalun-madani-unicode`, `duri-madani-unicode`, `susi-madani-unicode`,
  `shubah-madani-unicode`, `bazzi-madani-unicode`.
- Text packs: `qalun-v30-604`, `duri-v20-604`, `susi-v30-604`, `shubah-v30-604`,
  `bazzi-v30-604`. Font packs: `qalun-text` … `bazzi-text`.
- Platforms: web only for the five.
- Ornaments: `mushaf-qalon`, `mushaf-douri`, `mushaf-sousi`, `mushaf-shubah`;
  Bazzi has no vendored frame and uses `"none"`.
- Fonts committed unmodified under the King Fahd EULA (no WOFF2, no subsetting).
- External packs are published to the project CDN (R2) by the release task; the
  repo remains the source of truth.

## Left to the builder

Exact file boundaries and task order are in
`docs/superpowers/plans/2026-12-12-multi-riwaya.md`. The plan owns the module
names, signatures, pins and per-task tests.
