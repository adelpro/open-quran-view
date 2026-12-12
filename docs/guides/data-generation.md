# Data generation

The package ships generated data; nothing is fetched at run time. This page
walks the chain from the pinned sources to the files under `src/data/`.

## Inputs

Every input is pinned by SHA-256 and recorded in the pack's
`provenance.json`; a byte that does not match fails the build.

| Layer | Source | Pin |
| --- | --- | --- |
| Hafs layout + font | `hafs-3.0.zip` from fonts.qurancomplex.gov.sa | `db6329e4…`, DOCX `6e54d881…`, TTF `c9dd7e71…` |
| Warsh layout + font | `warsh-2.1.zip` from fonts.qurancomplex.gov.sa | `45ee1b4f…`, DOCX `647c7b73…`, TTF `57e48b5a…` |
| Hafs text | Tanzil Uthmani 1.0.2 (cpfair's copy) | `abe6447a…` |
| Hafs ahkam | cpfair/quran-tajweed `6689c33` | `151d616a…` |
| Warsh text | QUD corpus blob `bf2da89a…` | `c6526730…` |
| Warsh ahkam | QUD phonemizer 3.0.5, al-Azraq | `52af8dd1…` (LF form) |

The exact URLs are in [data-sources.md](../data-sources.md) and
[THIRD-PARTY-NOTICES.md](../../THIRD-PARTY-NOTICES.md).

## Pipeline

```bash
# 1. Hafs text pack: Tanzil words on the printed grid, cpfair ahkam
npx tsx scripts/build-hafs-pack.ts

# 2. Hafs printed pack: the DOCX characters, no ahkam
npx tsx scripts/build-hafs-pack.ts --text=docx

# 3. Warsh corpus pack: QUD text and ahkam on the printed grid
npx tsx scripts/build-warsh-pack.ts

# 4. Warsh printed pack: the DOCX characters, no ahkam
npx tsx scripts/build-warsh-print-pack.ts

# 5. Warsh V30: the rebuilt edition, ahkam re-projected from the QUD pack
npx tsx scripts/build-warsh-v30-pack.ts

# 6. Chunks, index, manifest and docs/data-sources.md
npx tsx scripts/build-page-chunks.ts

# 7. Font packs and their coverage gates
npx tsx scripts/build-font-packs.ts

# 8. Surah metadata from the printed headers and the pack index
npx tsx scripts/build-metadata.ts

# 9. URL modules used by the loaders
yarn generate:static
```

Steps 1–4 write a `pages.json`, call `build-page-chunks.ts` for their pack, and
write `provenance.json`. Step 5 is the only writer of chunks, `index.json` and
`manifest.json`.

Shared code: `scripts/kfgqpc-docx.ts` parses both DOCX files and
`scripts/text-pack-totals.ts` holds `EXPECTED`, the counts that must not move
silently.

## `build-page-chunks.ts`

```bash
npx tsx scripts/build-page-chunks.ts             # every pack; verify and remove pages.json
npx tsx scripts/build-page-chunks.ts hafs-tanzil-604
npx tsx scripts/build-page-chunks.ts --check     # recompute hashes, write nothing
npx tsx scripts/build-page-chunks.ts --sources   # refresh manifest sources and publication flags
npx tsx scripts/build-page-chunks.ts --keep      # convert but keep pages.json
```

For each pack it writes `manifest.json`, `index.json` and
`pages/001.json … pages/604.json`, then regenerates
[docs/data-sources.md](../data-sources.md) from `scripts/pack-sources.ts`.
`public` comes from `pack-sources.ts`; every pack is public, and the QUD
pack's manifest states the exact licence position.

## Gates

| Gate | Where | Fails when |
| --- | --- | --- |
| Grid counts | `build-hafs-pack.ts`, `build-warsh-pack.ts` | pages, lines, headers, basmala, words or ayat differ from `EXPECTED` |
| Ahkam | same | an input hash differs, or a range falls outside its word |
| Word-count exceptions | `build-hafs-pack.ts` | an unlisted ayah disagrees between print and corpus |
| Provenance | `build-page-chunks.ts` | an output hash or input pin disagrees |
| Font coverage | `build-font-packs.ts` | any variant misses a codepoint of a text pack it draws |
| Metadata | `build-metadata.ts` | not 114 headers or 114 indexed surahs |
| QF removal | `src/core/no-qf.test.ts` | a QF endpoint, credential or field returns to src, scripts or docs |

## Troubleshooting

**`missing the extracted King Fahd DOCX`** — extract `KFGQPC Hafs V30.docx` to
`%TEMP%/opencode/hafszip/docx/word/document.xml`, or point
`KFGQPC_DOCX_XML` at it. The Warsh builder reads
`%TEMP%/opencode/warshdocx/word/document.xml` and the corpus builders read
`%TEMP%/opencode/cpack` and `%TEMP%/opencode/warsh`.

**`expected … got …`** — a count moved. If the new count is right, update
`EXPECTED` in `scripts/text-pack-totals.ts` in the same commit as the data.

**`… is missing U+XXXX`** — a font variant cannot draw the text. Do not ship it;
pick a face that covers the union, or add a named exception only after the
licence question is settled.

**`Font not found: pack/key`** — the static font map is stale. Re-run
`yarn generate:static`.
