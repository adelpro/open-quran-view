# Building Open Quran View: From local files to the King Fahd mushaf

> How a word-level Quran renderer moved from hand-managed page files, through a
> hosted API era, to a self-contained package built on printables, licensed
> corpora and exact ahkam ranges.

## The problem

A Quran page is not a paragraph. It is a grid: 604 pages, 15 lines each, words
that must sit in the same boxes as the printed Madinah mushaf, and ayah markers
that close a verse mid-line. A renderer that reflows text is not a mushaf
renderer.

The package needs to answer four questions for every word:

1. Which page and line does it belong to?
2. What are its coordinates on that line?
3. What characters does it carry?
4. Which recitation rules colour it, and over which codepoints?

## The early days: local files

The first version committed one JSON file per layout with every word's
coordinates, plus page fonts and a hand-written lookup table. It worked, and it
taught the shape of the problem:

- **The files were huge.** One 21–23 MB `pages.json` per layout; the first page
  could not render until all of it arrived.
- **CDNs rejected it.** jsDelivr caps a single file at 20 MB, so the main data
  file could not be published at all.
- **The fonts were per page.** 604 files per layout, duplicated for web (WOFF2)
  and React Native (TTF).
- **Editions drifted.** A fix in one layout's file did not reach the others.

## The standardization search

The coordinates had to come from a published mushaf, not from guesswork. The
project settled on the King Fahd Complex print: 604 pages, 15 lines, with a DOCX
that stores each line break, page break and ayah marker explicitly. That
document is the grid for both riwayat.

Text was a separate question. The print carries its own characters, but the
tajweed annotations the project wanted were aligned to Tanzil Uthmani. Storing
Tanzil text on the King Fahd grid keeps the ahkam offsets exact: a range points
into the string the pack stores, so nothing is aligned at render time.

## The hosted-API era and why it ended

For a while the build fetched page text and metadata from the Quran Foundation
Content API, with OAuth client credentials, and downloaded QCF page fonts. It
made iteration fast. It also made the package depend on:

- a network and a credential at build time;
- page fonts that were not licensed for redistribution in writing;
- an API shape the package did not control;
- a text that could not carry exact ahkam without a second alignment step.

The King Fahd chain replaced all four. Layout and fonts come from the King Fahd
Complex, Hafs text from Tanzil, Warsh text from the QUD corpus, and ahkam are
projected onto word spans during the build. 0.8.0 removed every API endpoint,
credential, QF text pack and QCF font, and `src/core/no-qf.test.ts` keeps them
out.

## The data pipeline

```
King Fahd DOCX ──► grid (page / line / word ordinals)
Tanzil or QUD  ──► word text, matched by ordinal
cpfair or QUD  ──► ahkam ranges, projected onto word spans
        │
        ▼
   pages.json (intermediate) ──► build-page-chunks.ts
        │
        ▼
 manifest.json + index.json + provenance.json + pages/NNN.json
```

Each step asserts its counts before writing anything: 604 pages, 9,046 line
records, 114 headers, 112 Hafs basmala lines, 77,429 Hafs words and 6,236
ayat. A mismatch fails the build instead of shipping a shifted page.

Two packs exist per riwaya: one with the corpus text and exact ahkam, one with
the printed characters and no ahkam. The renderer is identical; only the data
changes.

## The font challenge

Per-page fonts made the package large and the first paint slow. A single face
made distribution simple but exposed a subtler problem: a missing glyph is
silent. The browser substitutes one character at a time, and the page still
looks finished.

That is why coverage is a build-time gate, not a runtime hope. Every face is
measured against every codepoint of the text packs it serves; a single miss
fails the build. DigitalKhatt, the face the project started with, was dropped
for exactly this reason: it could not draw either Hafs pack completely. The
measurements are in [../guides/font-compatibility.md](../guides/font-compatibility.md).

## Static URLs and bundlers

Modern bundlers rewrite or inline asset URLs. The package generates
`src/core/static/{fonts,data}.ts` with absolute URLs built from
`import.meta.url`, and React Native gets `*.rn.ts` modules with one lazy
`require` per page. A consumer imports the package and the files resolve; no
copy step and no public path configuration.

## The modular architecture

```
registry/   one descriptor per layout: riwaya, tariq, encoding, textEdition, packs
core/       loaders, lookup, packs, fonts — platform-agnostic
view/       react/, web/, rn/ — rendering only
data/       text packs, font packs, metadata (generated)
scripts/    the build chain
```

The core never compares a layout id. It asks the descriptor: page count, text
pack, font strategy, ayah space, ahkam precedence. Adding an edition is data
plus a descriptor.

## One component, three surfaces

The React component, the Web Component and the RN component share props:

```tsx
<OpenQuranView page={1} mushafLayout="hafs-tanzil-unicode" width={600} height={850} />
```

```html
<open-quran-view page="1" mushaf-layout="hafs-tanzil-unicode" width="600" height="850"></open-quran-view>
```

The Web Component mirrors React props as attributes and events. The RN entry
point renders the same page layout with `react-native` primitives and loads the
same font packs through `expo-font`.

## The bundled editions

| Layout | Text | Ahkam |
| --- | --- | --- |
| `hafs-tanzil-unicode` | Tanzil Uthmani 1.0.2 | cpfair |
| `hafs-madani-unicode` | printed King Fahd | none |
| `warsh-azraq-qud-unicode` | King Fahd Warsh V30 | QUD, re-projected |
| `warsh-azraq-madani-unicode` | printed King Fahd Warsh V30 | none |

The two printed editions answer "show me the page"; the two corpus editions
answer "let me colour and search the letters the annotator saw". All three
views paint those ahkam per letter: React and Web use `wordSegments`, React
Native uses the shape-safe `rnWordSegments` with an `ahkam` toggle. See
[Ahkam and Layers](../guides/ahkam-and-layers.md).

Five more King Fahd editions — Qalun, Duri, Susi, Shubah and Bazzi — also ship
bundled: the printed page, its own ayah space, and its own face, with data
thunks on web and React Native alike. They carry no ahkam layer and render on
all three views. See [multi-riwaya.md](multi-riwaya.md).

## Extensibility: tafsir and translations

Word-level data enables word-level features. A click gives
`{ surah, verse, position }`; anything keyed by a verse can hang off that:

- word audio and highlighting by timestamp;
- word-level tafsir popups;
- verse-level translation and commentary on the marker;
- copy, share and search that agree with the stored text.

The package does not bundle tafsir or audio. It provides the stable word grid
those layers need.

## Production deployment

`tsup` builds `dist/` and copies the packs into `dist/data/`. The published
package contains everything needed to render offline; `setDataBaseUrl` is there
for a self-hosted mirror, and `setDataIntegrity("strict")` verifies chunks
against the manifest.

## Lessons learned

1. **Fetch once, use forever.** Generated, committed data beats a build-time
   dependency on someone else's API.
2. **Exactness is a build gate.** Ahkam offsets and font coverage are asserted,
   not hoped for.
3. **One face per mushaf is enough.** Per-page fonts solved a glyph problem the
   Unicode text does not have.
4. **The descriptor is the API.** Consumers and code read the registry, never a
   layout id comparison.
5. **Licences shape architecture.** A corpus with no licence stays a private
   pack; a restricted font ships unmodified.

## Future roadmap

- Record the upstream licence of the King Fahd Warsh corpus (the QUD repository
  itself is MIT and the pack ships).
- Add the remaining riwayat (Qalun, Douri, Sousi) as data plus descriptors.
- Publish a Flutter or Swift adapter on the same packs.

## Development infrastructure

- Yarn 4 workspaces with React, Web Component and RN playgrounds.
- TypeScript everywhere; `MushafLayout` derives from `LAYOUT_IDS`.
- Vitest for grid totals, ahkam bounds, coverage, loader behaviour and the
  no-QF gate.
- `npx eslint src`; `npx tsup` for the package.

```bash
yarn install
npx vitest run          # data and loader tests
npx eslint src
npx tsup
yarn playground:setup
yarn playground:react
```

## Resources

- [Data sources](../data-sources.md)
- [Package layout](package-layout.md)
- [Data generation](../guides/data-generation.md)
- [Data provenance](../guides/data-provenance.md)
- [Font compatibility](../guides/font-compatibility.md)
- [Third-party notices](../../THIRD-PARTY-NOTICES.md)
