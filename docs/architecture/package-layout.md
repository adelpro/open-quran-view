# Package layout: riwayat, layouts and data packs

A **layout** is one renderable mushaf: a riwaya, a tariq, an encoding, a text
edition and a verse numbering space. A layout is a descriptor in
`src/registry/layouts.ts`; its page data is a **pack** under
`src/data/packs/text/`. Loaders and views read the descriptor and never switch
on a layout id.

## Facets

| Facet | Type | Values in use | Meaning |
| --- | --- | --- | --- |
| `riwaya` | `Riwaya` | `hafs`, `warsh`, `qalun`, `duri`, `susi`, `shubah`, `bazzi` | The reading itself |
| `tariq` | `Tariq` | `default`, `azraq` | Transmission path within a riwaya |
| `encoding` | `Encoding` | `qcf-v2`, `qcf-v4`, `unicode` | How word text is encoded for the renderer |
| `textEdition` | `string` | `tanzil-uthmani-1.0.2`, `kfgqpc-hafs-v30`, `kfgqpc-warsh-v30`, `kfgqpc-qalun-v30`, `kfgqpc-douri-v20`, `kfgqpc-susi-v30`, `kfgqpc-shubah-v30`, `kfgqpc-bazzi-v30` | Which published text the pack stores |
| `print` | `PrintEdition` | `madani-604` | Page division |
| `ayahSpace` | `AyahSpace` | `hafs-6236`, `warsh-6214`, `qalun-6214`, `duri-6217`, `susi-6218`, `shubah-6236`, `bazzi-6220` | Which verse numbering the data uses |
| `ornamentStyle` | `string` | a style id or `none` | Printed-mushaf ornament set for ayah markers and surah headers |
| `bundled` | `boolean` | `true` (default), `false` | Whether the pack ships in the npm tarball |
| `platforms` | `{ web, rn }` | `{ web: true, rn: true/false }` | Which views can render the layout |

`encoding` describes the glyph encoding, not the orthography: every layout
here is Uthmani, and every shipped layout is `unicode` (real text drawn by one
face). `qcf-v2` and `qcf-v4` remain in the type for historical pack ids, but
no layout uses them.

`ayahSpace` matters because Hafs and Warsh disagree on verso boundaries and
totals (6,236 vs 6,214). A verse prop is always read in the layout's own space.

## Layout ids

```text
<riwaya>[-<tariq>]-<encoding>
```

| Id | Text pack | Ahkam | Font pack | Bundled | RN |
| --- | --- | --- | --- | --- | --- |
| `hafs-tanzil-unicode` | `hafs-tanzil-604` | cpfair | `hafs-text` | yes | yes |
| `hafs-madani-unicode` | `hafs-madani-print-604` | none | `hafs-text` | yes | yes |
| `warsh-azraq-qud-unicode` | `warsh-v30-604` | QUD, re-projected | `warsh-text` | yes | yes |
| `warsh-azraq-madani-unicode` | `warsh-v30-print-604` | none | `warsh-text` | yes | yes |
| `qalun-madani-unicode` | `qalun-v30-604` | none | `qalun-text` | yes | yes |
| `duri-madani-unicode` | `duri-v20-604` | none | `duri-text` | yes | yes |
| `susi-madani-unicode` | `susi-v30-604` | none | `susi-text` | yes | yes |
| `shubah-madani-unicode` | `shubah-v30-604` | none | `shubah-text` | yes | yes |
| `bazzi-madani-unicode` | `bazzi-v30-604` | none | `bazzi-text` | yes | yes |

All nine layouts are bundled by default: their packs ship in `dist` and every
layout carries `platforms.rn: true`. A layout can still set `bundled: false`
and `platforms.rn: false`; its pack then lives outside the tarball and the
loader reads it from `setDataBaseUrl`.

Rules:

1. Ids are **flat and stable**. They are public API: consumers put them in
   markup (`mushaf-layout="hafs-tanzil-unicode"`) and persisted state. Adding a
   layout is fine; renaming one is a breaking change.
2. No grouping in the id. Grouping is a derived view over descriptors.
3. The tariq segment is omitted only when the riwaya has no meaningful choice.

`MushafLayout` is derived from `LAYOUT_IDS`, so a new id is a compile-time
event for every exhaustive switch.

## Descriptors

`src/registry/` is the single source of truth:

- `ids.ts` — `LAYOUT_IDS`, `LayoutId`, `isLayoutId`.
- `types.ts` — `Riwaya`, `Tariq`, `Encoding`, `PrintEdition`, `AyahSpace`,
  `TajweedStrategy`, `PackRef`, `FontRef`, `LayoutDescriptor`.
- `layouts.ts` — the `LAYOUTS` table and lookups.
- `index.ts` — the barrel.

```ts
type LayoutDescriptor = {
  id: LayoutId;
  riwaya: Riwaya;
  tariq: Tariq;
  encoding: Encoding;
  textEdition: string;
  ornamentStyle: string;
  print: PrintEdition;
  ayahSpace: AyahSpace;
  pageCount: number;
  ayahCount: number;
  text: PackRef;
  fonts: { text: FontRef; ayah?: PackRef };
  ahkamPrecedence?: readonly string[];
  bundled?: boolean;
  platforms: { web: boolean; rn: boolean };
};
```

`FontRef` carries `id`, `version`, `strategy: "single"`, optional
`variant` (the layout's chosen face), `exclude` (faces the picker must not
offer for this layout), and optional `family`/`label` for extras whose
manifest is fetched from a custom data base URL.

Helpers to ask the descriptor instead of the id:

- `getLayout(id)` / `requireLayout(id)` — descriptor, or a throw naming the
  known ids.
- `getLayoutPageCount(id)` — navigation bounds (604 fallback).
- `getTextPackId(id)` — the pack the layout reads.
- `isTextLayout(id)` — word text is real Unicode and can be split per letter.
- `usesGlobalFont(id)` — one face for every page.
- `listLayouts()` — all descriptors in `LAYOUT_IDS` order.
- `listFontVariants(layout)` / `defaultFontVariant(layout)` — selectable text
  faces and the layout's own choice.
- `listOrnamentStyles()` / `getOrnamentStyle(layout)` — vendored decoration
  sets and the layout's printed one (`undefined` for Bazzi, whose style is
  `none`).
- `listSurahNameFonts()` / `resolveSurahName(fontId, surahNumber)` — the three
  surah-name faces with missing-surah fallback.

`ahkamPrecedence` is present only on the Warsh QUD layout, because its ranges
overlap. Absent means the pack's ranges do not overlap and the renderer takes
the later range, which is how the Hafs packs emit them.

The registry also owns the ornament styles (`ORNAMENT_STYLES`, eight
printed-mushaf sets from quran-ws/quran-assets) and the surah-name font table
(`SURAH_NAME_FONTS`: `v4`, `v2`, `qul`).

## Packs

```text
src/data/packs/text/hafs-tanzil-604/
  manifest.json          pack id, version, public, totals, per-file sha256, sources
  index.json             pageCount, ayahCount, versePages, ayahEndPages, surahs
  provenance.json        inputs with pins; outputs with chunk hashes
  bismillah.json         the four basmala words for this pack
  pages/001.json … pages/604.json
```

`bismillah.json` exists because the basmala is not always 1:1: Warsh opens
Al-Fatiha with "الحمد لله", so each pack records its own basmala. Hafs packs
take it from 1:1; the Warsh builders take the printed line, asserting that all
113 basmala lines are identical.

`pages.json` is not shipped. It is the builder's intermediate and is removed by
`scripts/build-page-chunks.ts` for four reasons: the first paint must not wait
for 20+ MB; CDNs cap a single file at 20 MB; React Native can `require` one
small chunk lazily; and web and RN read the same files.

A chunk is about 2 KB gzip. `index.json` is about 150 KB and is only fetched
for verse → page lookup.

### `manifest.json`

```jsonc
{
  "pack": "hafs-tanzil-604",
  "version": "1.0.0",
  "format": 1,
  "public": true,
  "totals": { "pages": 604, "lines": 9046, "textLines": 8820, "words": 77429, "ayahs": 6236 },
  "index": { "path": "index.json", "sha256": "…", "bytes": 0 },
  "pages": [{ "page": 1, "path": "pages/001.json", "sha256": "…", "bytes": 0 }],
  "sources": [{ "layer": "layout", "name": "…", "url": "…", "sha256": "…", "license": "…" }],
  "generatedAt": "2026-12-10T00:00:00.000Z"
}
```

`sources` is copied from `scripts/pack-sources.ts` and mirrored into
[data-sources.md](../data-sources.md). `totals` is asserted against `EXPECTED`
in `scripts/text-pack-totals.ts`.

Every shipped pack is `public: true`. The Warsh packs carry the rebuilt Warsh
3.0 text under the `warsh-v30-604` and `warsh-v30-print-604` ids; the
previous `warsh-qud-604` pack was retired with the V21 edition. Licence status
for each layer is recorded in the manifest and in
[THIRD-PARTY-NOTICES.md](../../THIRD-PARTY-NOTICES.md).

### `index.json`

```jsonc
{
  "pageCount": 604,
  "ayahCount": 6236,
  "versePages": { "1:1": 1, "1:2": 1 },
  "ayahEndPages": { "1:1": 1 },
  "surahs": [{ "surah": 1, "startPage": 1, "endPage": 1, "ayahCount": 7 }]
}
```

`versePages` is where a verse starts, `ayahEndPages` is the page whose marker
closes it (they differ across a page break).

## Loader behaviour

`src/core/data-loader.ts`:

- `loadPage(layout, page)` fetches one chunk, memoised and de-duplicated.
- `loadPages(layout, page?)` stays compatible: with a page it is `loadPage`;
  without one it loads every page with concurrency 8.
- `loadAllPages(layout)` is the explicit "everything" call.

`src/core/lookup.ts` never loads the whole mushaf:

- `getPageForVerse` reads `index.json` and fetches only the target page.
- `getNavigation` uses the registry page count and the index surah spans.
- `getFirstVerseOfPage` / `getLastVerseOfPage` are single-page.

### Integrity

`setDataIntegrity("off" | "warn" | "strict")` controls SHA-256 checks of chunk
bytes against `manifest.json`. `off` is the default; `strict` throws on a
mismatch or a missing manifest entry. Hashing is skipped when
`crypto.subtle` is absent (RN without a polyfill).

## Delivery

1. **Bundled** (default) — `src/core/static/data.ts` maps pack ids to URLs
   built from `import.meta.url`; `tsup` copies the bundled packs (all nine
   today) into `dist/data/packs/`.
2. **Self-hosted** — `setDataBaseUrl(base)` makes the loader read
   `<base>/<packId>/pages/NNN.json` and the font manifest and faces under
   `<base>/<fontPackId>/`. The same override works for web and RN-provided
   URLs.
3. **CDN-pinned** — jsDelivr with an immutable commit, e.g.
   `https://cdn.jsdelivr.net/gh/adelpro/open-quran-view@<commit>/src/data/packs/text`.
   Pin a commit or tag, never a branch.

RN loads its bundled packs through `src/core/static/data.rn.ts`, which holds
one lazy `() => require(...)` thunk per page per pack for all nine layouts.

## Add a layout

1. **Name it.** `<riwaya>[-<tariq>]-<encoding>`; check the id is free.
2. **Declare it.** Add the id to `LAYOUT_IDS` and a descriptor to `LAYOUTS`
   with `textEdition`, `text`, `fonts`, `ayahSpace`, `pageCount`, `ayahCount`.
3. **Record the sources.** Add the upstreams to `scripts/pack-sources.ts` with
   URL, pinned version and the honest licence status.
4. **Build the pack.** Produce `pages.json`, add its totals to
   `EXPECTED` in `scripts/text-pack-totals.ts`, then run
   `npx tsx scripts/build-page-chunks.ts <packId>`.
5. **Add fonts.** Add a font pack to `scripts/font-sources.ts` or point the
   layout at an existing one; `scripts/build-font-packs.ts` writes the manifest
   and the coverage gate.
6. **Regenerate the static layer.** `yarn generate:static`.
7. **Test.** `retired-packs.test.ts` (the named packs exist), `pack.test.ts`
   (hashes, loader bounds, verse lookup), `font-packs.test.ts` (coverage),
   and the no-QF gate if a new source is involved.
8. **Publish only if licensed.** See
   [THIRD-PARTY-NOTICES.md](../../THIRD-PARTY-NOTICES.md).

## Compatibility promises

- The nine ids in the table above are the public layout surface. Removing or
  renaming one is a major version.
- `loadPage`, `loadPages`, `loadAllPages`, `getPackBaseUrl` and
  `getPagesUrl` stay exported; `getPagesUrl` returns the pack root.
- `setDataIntegrity` and `setDataBaseUrl` stay.
- `wordSegments`, `rnWordSegments` and `wordAhkamColor` are additive exports
  from `core`; `wordSegments` output stays stable for the React and Web views.
- Metadata (`surahs.json`, `juz.json`) is Hafs space. Warsh layouts share the
  surah names and revelation data but not the verse counts; per-layout counts
  come from the pack index.

## Licence table

See [THIRD-PARTY-NOTICES.md](../../THIRD-PARTY-NOTICES.md) and the generated
[data-sources.md](../data-sources.md).
