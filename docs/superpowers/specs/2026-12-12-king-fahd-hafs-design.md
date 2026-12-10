# King Fahd as the single Hafs and Warsh source

> Design, 2026-12-12. Replaces the Quran Foundation API entirely: layout and font
> from the King Fahd Complex, text from licensed corpora, ahkam exact on the
> string they annotate.

## Goal

Remove QF from the codebase — build scripts, credentials, packs, fonts and the
three layouts that depend on them — and produce both riwayat from one source
family:

```
hafs-uthmani         King Fahd Hafs grid (604×15) · Tanzil text · cpfair ahkam · KFGQPC Hafs V30
warsh-azraq-unicode  King Fahd Warsh grid        · QUD text   · QUD ahkam    · KFGQPC Warsh V21
```

The invariant carried over from the Hafs work: **ahkam are codepoint ranges into
the exact text the pack stores**, so nothing is aligned at render time.

## Decision

Tanzil text on the King Fahd grid, not the DOCX text.

The DOCX carries its own Unicode text, close to Tanzil (6,120 of 6,236 ayat
letter-identical) but with a different mark inventory, so cpfair offsets would
have to be remapped. Using Tanzil as the text keeps the ahkam exact and lets the
printed grid and font come from King Fahd. Cost: ~2% of ayat have different
letters than the DOCX, and marks differ more often than that.

## Sources and pins

| Layer | Source | Bytes | SHA-256 |
| --- | --- | --- | --- |
| Hafs archive | `https://fonts.qurancomplex.gov.sa/files/fonts/hafs-3.0.zip` | 847,170 | `db6329e457b912e012160ec1eaa5cf15bd2116f47ea0f466a6c8951ea5f95c29` |
| Hafs layout | `KFGQPC Hafs V30.docx` inside it | 707,890 | `6e54d8811c82d586fadc1558fede6170954508ec2456db52fe545646d6515676` |
| Hafs font | `KFGQPC Hafs V30.ttf` inside it | 301,356 | `c9dd7e71a454565b13d89e5e6f2663a918acb0a20a23eea31eccb32a3aeec47a` |
| Warsh archive | `https://fonts.qurancomplex.gov.sa/files/fonts/warsh-2.1.zip` | 887,806 | `45ee1b4f531060aeaca63e426f8ed3fc8bcc991b0a0ea788d29bbb557b2e5f5` |
| Warsh layout | `UthmanicWarsh V21.docx` inside it | 768,998 | `647c7b737fdcde4dff854e6d6b8eebabe4c8c8adb96f3a289f4b0ea2a51c59d8` |
| Warsh font | `UthmanicWarsh V21.ttf` inside it | 256,132 | `57e48b5ac7bd7c17fb1f727853376dc9fd01e49d7cfad4dc851981991159cca1` |
| Hafs text | Tanzil Uthmani 1.0.2, cpfair's copy | 1,376,504 | `abe6447a5d29bb126383ba9120628060cf96dc9ef5b402a506fc251f6ed0b9a2` |
| Hafs ahkam | cpfair/quran-tajweed `6689c33` | 5,578,730 | `151d616ad37a4cc21a80f20d5e1104c5b408375107ddd4d71247dea4c05ebf67` |
| Warsh text | QUD corpus, blob `bf2da89a…` | 11,624,801 | `c65267308a52de126376c0fa9a3e1e04532e090c7eb578cc3d78c074f4b4302d` |
| Warsh ahkam | QUD phonemizer 3.0.5, al-Azraq | — | `52af8dd130d4ea90e6c2a4f34a1cc9cea6d826b93de008f291ddbdbc1a71846f` (LF-normalised) |

The Warsh ahkam file is generated, not downloaded; the pin is over LF bytes and
the gate must normalise CRLF before comparing, or Windows builds fail on
identical data.

## Packs

Unchanged in shape from today: text packs carry pages, index, manifest and
`provenance.json`; fonts are separate packs; the descriptor links them.

```
warsh-madani-604-unicode/     already specified in Task W
hafs-uthmani-604/             rebuilt from the King Fahd grid
hafs-uthmani-text/            KFGQPC Hafs V30 (default), Amiri, Scheherazade New, Noto Naskh Arabic
warsh-text/                   KFGQPC Warsh (default), Amiri, Scheherazade New, Noto Naskh Arabic
```

Ahkam travel in the page files as `word.tajweed: [start, end, rule][]`, already
implemented for `hafs-uthmani`. Coverage is asserted per font pack against the
text pack it serves; a variant with any missing codepoint is not shipped.

## Pipeline

1. **Grid.** Unzip the archive, read `word/document.xml`. `<w:br/>` ends a
   printed line, `<w:br w:type="page"/>` ends a page, and a paragraph boundary
   ends a header or basmala line. Words between two ayah markers belong to the
   later ayah, with 1-based ordinals; ordinal 0 is the ayah-end marker.
   Assert: 604 pages and 9,046 line records for each riwaya, and the split into
   text lines, headers and basmala lines that the parse actually produces —
   the first build pins that split rather than guessing it here. Warsh measures
   8,819 / 114 / 113; Hafs is expected to differ by at most one text line.
2. **Text.** Take Tanzil (Hafs) and the QUD corpus (Warsh), strip the basmala the
   corpora store inside ayah 1, and map word ordinals to the grid. Assert word
   and ayah totals: Hafs 77,429 / 6,236; Warsh 77,425 / 6,214.
3. **Ahkam.** Project ayah-level ranges onto the word spans they cover, exactly
   as `scripts/build-uthmani-pack.ts` does today (Hafs) and as Task W does
   (Warsh). Assert Hafs 70,085 ranges, Warsh 50,083, zero out-of-bounds.
4. **Provenance.** Every pack writes `provenance.json`: inputs with url, bytes,
   SHA-256, licence and fetch date; outputs with the hash of every committed
   file. The build fails when an input or output disagrees.
5. **Coverage.** Hafs V30 must show 61/61 on the Tanzil text; Warsh faces must
   show 62/62 on the Warsh text. A single missing codepoint fails the build.

## Deletions

| Remove | Why |
| --- | --- |
| `scripts/qf-api.ts`, `page-transform.ts`, `fetch-pages.ts`, `fetch-metadata.ts` | the API client and its fetchers |
| `hafs-madani-604`, `hafs-madani-604-unicode` | QPC text and QCF glyph packs |
| `hafs-qcf-v2-pages`, `hafs-qcf-v4-pages` | 2,418 QF page fonts |
| layouts `hafs-v2`, `hafs-v4`, `hafs-unicode` | they cannot exist without QF data and fonts |
| QF entries in `font-sources.ts`, `pack-sources.ts`, `.env` | no source, no credential |
| `docs/guides/api-integration.md` and QF passages elsewhere | documentation debt |

Breaking change: `LAYOUT_IDS` goes from four ids to two. Consumers pinning
`hafs-v2`, `hafs-v4` or `hafs-unicode` must move to `hafs-uthmani`. That is a
major version note, not a silent swap.

## Metadata

`fetch-metadata.ts` currently reads surah data from QF. Replacement: names come
from the 114 header lines in the DOCX; revelation place, order, ayah counts and
the juz/hizb tables become a committed static file with its own provenance note.
No API.

## Rendering

Unchanged from the current implementation: `word.tajweed` renders through
`wordSegments` in React, web and RN; Warsh uses the declared precedence
`taqlil > hamz > lam_raa > qalqalah > iqlab > ikhfa > idgham > ghunnah > madd`,
Hafs keeps dataset order. No `tajweed` prop: colour is data.

## Testing

- Grid totals per riwaya, asserted in the build and pinned in `EXPECTED`.
- Every ahkam range inside its word, non-overlapping after precedence.
- Font coverage zeros for every shipped variant.
- Provenance schema: inputs have url + sha256 + licence; every committed chunk
  appears in `outputs`.
- Layout registry: two ids, both resolvable, both with a text pack and fonts.
- Rendered smoke test: one page per riwaya through the React renderer.

## Risks

| Risk | Mitigation |
| --- | --- |
| DOCX parse diverges from the printed totals | assert the five counts before writing anything; stop on mismatch |
| Loss of pixel-exact QCF rendering | accepted by decision; documented in the release note |
| cpfair and the QUD corpus have no licence | recorded as unverified in notices and provenance; `public: false` until resolved |
| KFGQPC EULA forbids conversion | ship the TTFs unmodified; no WOFF2 |
| Tanzil text differs from the DOCX print | documented; the grid and font still come from the print |

## Out of scope

- Other riwayat (Qalun, Douri, Sousi, Shuba).
- Regenerating the removed QCF glyph packs.
- The Warsh layout build: specified and implemented in Task W, not here.
