# Package layout: riwayat, layouts and data packs

This document describes how open-quran-view is organised so that a new reading
(Warsh 'an Nafi, Qalun, …) can be added as **data plus a descriptor**, without
forking renderers or reworking the Hafs code paths.

The short version:

- A **layout** is one renderable mushaf: a riwaya, a tariq, an encoding, a print
  edition and a verse numbering space.
- A layout is described by a **descriptor** in `src/registry/layouts.ts`.
- Its page data is a **pack** in `src/data/pages/<layout>/`, split one file per
  page, with `index.json` and `manifest.json`.
- Loaders, views and generators read the descriptor. Nothing switches on a
  layout id to decide behaviour.

## Facets

| Facet | Type | Values in use | Meaning |
| --- | --- | --- | --- |
| `riwaya` | `Riwaya` | `hafs`, `warsh` | The reading itself |
| `tariq` | `Tariq` | `default`, `azraq`, `asbahani` | Transmission path within a riwaya |
| `encoding` | `Encoding` | `qcf-v2`, `qcf-v4`, `unicode` | How word text is encoded for the renderer |
| `print` | `PrintEdition` | `madani-604` | Page division |
| `ayahSpace` | `AyahSpace` | `hafs-6236`, `warsh-6214` | Which verse numbering the data uses |

`encoding` is deliberately not called "script" or "uthmani". Uthmani is an
orthography and applies to every riwaya here; what actually changes is whether
a word is real Unicode text drawn with one global font (`unicode`) or a run of
private-use glyphs drawn with a per-page font (`qcf-v2`, `qcf-v4`, the last
carrying COLRv1 colour).

`ayahSpace` matters because Hafs and Warsh disagree on verse boundaries and
totals (6,236 vs 6,214). A verse prop is always interpreted in the layout's own
space, so `{ surah: 2, verse: 285 }` may not exist in the same place in both.

## Layout ids

```text
<riwaya>[-<tariq>]-<encoding>
```

Examples: `hafs-v2`, `hafs-v4`, `hafs-unicode`, `hafs-uthmani`, `warsh-azraq-unicode`.

`hafs-uthmani` is the Uthmani-text layout: Tanzil characters on the printed page
grid, with per-word ahkam ranges carried in the pack itself (`word.tajweed`),
so the renderer never aligns anything. `hafs-unicode` stays the printed QPC text
with no ahkam layer.

Rules:

1. Ids are **flat and stable**. They are public API: consumers put them in
   markup (`mushaf-layout="hafs-v2"`) and persisted state. Adding a layout is
   fine; renaming one is a breaking change.
2. No grouping in the id. Grouping is a derived view over descriptors, so a UI
   can offer "Warsh → al-Azraq → Unicode" without inventing id prefixes.
3. The tariq segment is omitted only when the riwaya has no meaningful choice
   or the default is the one being shipped.

The type `MushafLayout` is derived from `LAYOUT_IDS`, so a new id is a
compile-time event: every exhaustive switch is forced to decide what it means.

## Descriptors

`src/registry/` is the single source of truth:

- `ids.ts` — `LAYOUT_IDS`, `LayoutId`, `isLayoutId`.
- `types.ts` — `Riwaya`, `Tariq`, `Encoding`, `PrintEdition`, `AyahSpace`,
  `FontStrategy`, `TajweedStrategy`, `PackRef`, `LayoutDescriptor`.
- `layouts.ts` — the `LAYOUTS` table and lookups.
- `index.ts` — the barrel.

```ts
type LayoutDescriptor = {
  id: LayoutId;
  riwaya: Riwaya;
  tariq: Tariq;
  encoding: Encoding;
  print: PrintEdition;
  ayahSpace: AyahSpace;
  pageCount: number;
  ayahCount: number;
  pack: { id: string; version: string; path: string };
  fonts:
    | { kind: "per-page"; format: "woff2" | "ttf"; family: string }
    | { kind: "single"; faces: { family: string; file: string }[] };
  tajweed?:
    | { kind: "data"; profile: string }   // annotations loaded at runtime
    | { kind: "baked"; profile: string }; // colours painted by the font
  platforms: { web: boolean; rn: boolean };
};
```

Consumers should ask the descriptor, not the id:

- `isTextLayout(id)` — word text is real Unicode and can be split per letter.
- `usesGlobalFont(id)` — one font for every page instead of a per-page font.
- `getTextFontFamily(id)` — the family to draw words with.
- `hasTajweedData(id)` — the opt-in `tajweed` prop has annotations to apply.
- `getLayoutPageCount(id)` — bounds for navigation.

Tajweed is **per layout**, not global. Hafs uses the 18-rule palette built from
cpfair annotations; Warsh will use its own 9-group profile with its own
precedence order. `tajweed={true}` resolves to `layout.tajweed.profile`; a
layout with no tajweed strategy ignores the prop.

## Page packs

Each layout's data lives in `src/data/pages/<layout>/`:

```text
src/data/pages/hafs-v2/
  manifest.json          pack id, version, totals, per-file sha256, sources
  index.json             pageCount, ayahCount, verse -> page lookup
  pages/001.json … pages/604.json
```

`pages.json` (one 21–23 MB file) is **not** used any more. It is removed by
`scripts/build-page-chunks.ts`. Reasons:

- The first page must not wait for 22 MB.
- jsDelivr caps a single file at 20 MB, so the old file could not be published
  to a CDN at all.
- React Native can `require` one small chunk lazily instead of bundling the
  whole mushaf.
- Web and RN read the same files, so there is one source of truth.

A page chunk is ~2 KB gzip. `index.json` is ~150 KB uncompressed and is only
fetched when a caller needs verse → page lookup.

### `manifest.json`

```jsonc
{
  "pack": "hafs-v2",
  "version": "1.0.0",
  "format": 1,
  "totals": { "pages": 604, "lines": 9028, "textLines": 8820, "words": 77429, "ayahs": 6236 },
  "index": { "path": "index.json", "sha256": "…", "bytes": 0 },
  "pages": [{ "page": 1, "path": "pages/001.json", "sha256": "…", "bytes": 0 }],
  "sources": [
    { "layer": "text", "name": "…", "url": "…", "version": "…", "sha256": "…", "license": "…", "notes": "…" }
  ],
  "generatedAt": "2026-12-10T00:00:00.000Z"
}
```

`sources` is copied from `scripts/pack-sources.ts` and mirrored into
[docs/data-sources.md](data-sources.md). `totals` are asserted against
`EXPECTED` in the build script, so a silent data change fails the build.

### `index.json`

```jsonc
{
  "pageCount": 604,
  "ayahCount": 6236,
  "versePages": { "1:1": 1, "1:2": 1 },
  "ayahEndPages": { "1:1": 1 },
  "surahs": [{ "surah": 1, "startPage": 1, "endPage": 1 }]
}
```

`versePages` is where a verse starts, `ayahEndPages` is the page whose ayah
marker closes it (they differ when a verse spans a page break). `surahs`
replaces the old habit of scanning all pages to find a surah's range.

## Loader behaviour

`src/core/data-loader.ts`:

- `loadPage(layout, page)` fetches one chunk, memoised per layout and page.
- `loadPages(layout, page?)` stays for compatibility: with a page number it
  behaves like `loadPage`, without one it loads every page (bounded
  concurrency, 8 at a time).
- `loadAllPages(layout)` is the explicit "I really want everything" call.

`src/core/lookup.ts` no longer loads all pages:

- `getPageForVerse` reads `index.json`, fetches only the target page.
- `getNavigation` uses `getLayoutPageCount` and `index.json` surah ranges.
- `getFirstVerseOfPage` / `getLastVerseOfPage` were already single-page.

### Integrity

`setDataIntegrity("off" | "warn" | "strict")` controls SHA-256 checks of page
bytes against `manifest.json`.

| Mode | Behaviour |
| --- | --- |
| `off` (default) | no manifest fetch, no hashing |
| `warn` | verify when a manifest and WebCrypto are available; log mismatch |
| `strict` | throw on mismatch or missing manifest entry |

Hashing is skipped when `crypto.subtle` is absent (RN without a polyfill), so
the default path costs nothing and a self-hosted or CDN deployment can opt in.

## Delivery

Three ways to get bytes, in order of precedence:

1. **Bundled** (default) — `src/core/static/data.ts` maps text pack ids to URLs
   built from `import.meta.url`, pointing at the files copied into
   `dist/data/packs/text/<packId>/` by `tsup`. Works offline, inside a package.
2. **Self-hosted** — pass the mirror's base URL to `setDataBaseUrl`. The loader
   reads `<base>/<packId>/pages/NNN.json`, with `packId` taken from the layout
   descriptor's `text.id`. The pack must include `index.json` and
   `manifest.json`.
3. **CDN-pinned** — the recommended public deployment is jsDelivr with an
   immutable reference, e.g.
   `https://cdn.jsdelivr.net/gh/adelpro/open-quran-view@<commit>/src/data/packs/text`.
   Pin a commit or tag, never a branch: a layout's data is content-addressed by
   the manifest, so a branch that moves silently invalidates every cached
   consumer.

RN does not fetch. `src/core/static/data.rn.ts` is generated with one
`() => require("../../data/packs/text/<packId>/pages/NNN.json")` thunk per page
in each text pack. Metro bundles chunks lazily, and layouts sharing a text pack
use the same thunks.

## Add a layout

1. **Name it.** `<riwaya>[-<tariq>]-<encoding>`. Check the id is not taken.
2. **Declare it.** Add the id to `LAYOUT_IDS` and a descriptor to `LAYOUTS`.
   Fill `ayahSpace`, `pageCount`, `ayahCount`, `pack`, `fonts`, `tajweed`,
   `platforms`.
3. **Record the sources.** Add the upstreams to `scripts/pack-sources.ts` with
   URL, pinned version and the honest licence status.
4. **Build the pack.** Put the raw data in
   `src/data/pages/<layout>/pages.json`, add its expected totals to
   `EXPECTED` in `scripts/build-page-chunks.ts`, then run
   `npx tsx scripts/build-page-chunks.ts <layout>`.
5. **Regenerate the static layer.** `yarn generate:static` writes
   `data.ts` and `data.rn.ts` from what is on disk.
6. **Add fonts.** Per-page fonts go under `src/data/fonts/<layout>/` and get a
   branch in `scripts/generate-static-fonts*.ts`; a global font goes under
   `src/data/fonts/<layout>/` and is listed in the descriptor's `fonts.faces`.
7. **Tajweed (optional).** Add a profile id to the descriptor and a build step
   that writes `src/data/tajweed/<profile>.json`.
8. **Publish only if licensed.** See `THIRD-PARTY-NOTICES.md`. An unverified
   upstream blocks a *new public pack*, not a local one.
9. **Test.** Registry completeness (every id has a descriptor and a pack),
   chunk hashes, `loadPage` bounds, verse → page lookup in the layout's own
   ayah space.

## Compatibility promises

- Existing ids `hafs-v2`, `hafs-v4`, `hafs-unicode` keep working, same data,
  same fonts, same props.
- `loadPages`, `loadAllPages` and `getPagesUrl` stay exported. `getPagesUrl`
  now returns the pack base URL instead of a `pages.json` URL.
- `tajweed` stays a single boolean. It resolves against the active layout.
- Existing metadata (`surahs.json`, `juz.json`) is Hafs space. A layout whose
  `ayahSpace` differs needs its own metadata before surah/juz helpers are
  correct for it; until then those helpers must not be assumed layout-aware.

## Licence table

See [THIRD-PARTY-NOTICES.md](../../THIRD-PARTY-NOTICES.md) for the narrative
record and [data-sources.md](data-sources.md) for the generated per-layout
table with URLs, versions and hashes.
