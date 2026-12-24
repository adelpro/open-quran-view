# Multi-riwaya layouts

The package bundles all nine King Fahd editions: Hafs, Warsh, and five
additional riwayat — Qalun, Duri, Susi, Shubah and Bazzi. Their data lives in
this repository and ships in the npm tarball, so all nine render offline on
web, React and React Native. A consumer can still serve them from a CDN or
self-hosted mirror with `setDataBaseUrl`.

## The five editions

| Layout | Pack | Archive | Ayat | Words | Printed codepoints |
| --- | --- | --- | --- | --- | --- |
| `qalun-madani-unicode` | [`qalun-v30-604`](../../src/data/packs/text/qalun-v30-604/) | [`qalun-3.0.zip`](https://fonts.qurancomplex.gov.sa/files/fonts/qalun-3.0.zip) | 6,214 | 77,427 | 81 |
| `duri-madani-unicode` | [`duri-v20-604`](../../src/data/packs/text/duri-v20-604/) | [`duri-2.0.zip`](https://fonts.qurancomplex.gov.sa/files/fonts/duri-2.0.zip) | 6,217 | 77,425 | 83 |
| `susi-madani-unicode` | [`susi-v30-604`](../../src/data/packs/text/susi-v30-604/) | [`susi-3.0.zip`](https://fonts.qurancomplex.gov.sa/files/fonts/susi-3.0.zip) | 6,218 | 77,427 | 91 |
| `shubah-madani-unicode` | [`shubah-v30-604`](../../src/data/packs/text/shubah-v30-604/) | [`shubah-3.0.zip`](https://fonts.qurancomplex.gov.sa/files/fonts/shubah-3.0.zip) | 6,236 | 77,432 | 81 |
| `bazzi-madani-unicode` | [`bazzi-v30-604`](../../src/data/packs/text/bazzi-v30-604/) | [`bazzi-3.0.zip`](https://fonts.qurancomplex.gov.sa/files/fonts/bazzi-3.0.zip) | 6,220 | 77,429 | 86 |

All five print 604 pages on the same Madinah grid shape (9,046 line records,
114 headers). Their identities are pinned in `scripts/riwaya-editions.ts`:
zip, DOCX and TTF SHA-256 plus every count the parser produces.

Duri 2.0 numbers ayat with bare Arabic-Indic digits; the other four write
U+06DD. Shubah and Bazzi print 112 basmala lines, the rest 113.

## Ayah spaces

Each edition numbers verses its own way, so a verse key is only meaningful
inside its layout:

| Layout | Ayah space | Notes |
| --- | --- | --- |
| Hafs (both) | 6,236 | Kufic count |
| Warsh (both) | 6,214 | |
| Qalun | 6,214 | |
| Duri | 6,217 | |
| Susi | 6,218 | the print splits al-Mulk 67:30 into 67:30 + 67:31 |
| Shubah | 6,236 | Hafs' total, not its boundaries |
| Bazzi | 6,220 | |

`src/core/riwaya-spaces.test.ts` pins the isolation: Susi's 67:31 exists and
Hafs' does not, and every pack's `index.json` totals match its descriptor.

## Bundling

A layout descriptor carries `bundled?: boolean` (default `true`). Every layout
ships bundled today, and `src/registry/bundled.ts` derives the pack sets used
by:

- `tsup.config.ts` (what reaches `dist/data/packs`),
- the static generators (`data.ts`, `data.rn.ts`, `fonts.ts`, `fonts.rn.ts`),
- `scripts/check-publish-gate.ts` (fails if an unbundled pack is in `dist`).

Serving packs from a custom root is still supported:

```ts
import { setDataBaseUrl } from "open-quran-view/core";
setDataBaseUrl("https://cdn.example/quran-packs/");
```

The loader then requests `<base>/<packId>/pages/001.json`,
`<base>/<packId>/index.json` and `<base>/<packId>/manifest.json`. Font packs
resolve the same way (`<base>/<riwaya>-text/manifest.json` and the face files
beside it), so text and fonts are uploaded under one root. Without a base URL,
`getTextPackRoot()` and `loadFont()` throw when pointed at an unbundled pack.

React Native reads bundled thunks only, and all nine layouts have thunks
(`platforms: { web: true, rn: true }`).

## Ahkam

`quranic-phonemizer` 3.0.5 supports Hafs and Warsh only, and no public
per-letter tajweed dataset exists for the other riwayat. The five layouts ship
without a `tajweed` layer, exactly like the printed Hafs/Warsh twins. The two
ahkam-carrying layouts (`hafs-tanzil-unicode` and `warsh-azraq-qud-unicode`)
paint per-letter ahkam in the React, Web and React Native views; React Native
adds an `ahkam` toggle and shape-safe `rnWordSegments` runs (see
[Ahkam and Layers](../guides/ahkam-and-layers.md)).

## Fonts

Each `<riwaya>-text` pack ships the King Fahd face plus Scheherazade New and
Noto Naskh Arabic, which draw 100% of every edition. Amiri is added only for
Duri and Shubah, where it also covers 100%; it is absent from Qalun (72/81),
Susi (84/91) and Bazzi (83/86). The font build refuses to ship a face that
misses a printed codepoint.

Committed faces and per-variant pins live in [`src/data/packs/fonts/`](../../src/data/packs/fonts/); upstream and licence links are in [Data sources](../data-sources.md).

## Gaps

- Bazzi has no vendored ornament frame, so its descriptor uses
  `ornamentStyle: "none"` and `getOrnamentStyle()` returns `undefined`.
- Qumbul has no current King Fahd print (only the 2021 mirror data), so it is
  out of scope.
- The packs are not published to a CDN by this repository; the release step
  uploads `src/data/packs/text/<packId>` and `src/data/packs/fonts/<packId>`
  to the project bucket.

## Rebuilding

```bash
npx tsx scripts/build-riwaya-pack.ts --all --check   # verify pins, write nothing
npx tsx scripts/build-riwaya-pack.ts --edition=qalun # pages -> build-page-chunks
npx tsx scripts/build-font-packs.ts                  # coverage-checked font packs
yarn generate:static                                 # all bundled packs
```
