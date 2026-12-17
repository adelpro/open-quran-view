# Data provenance

Every generated file is content-addressed. This page records what came from
where, which hash pins it, and how to verify the committed bytes.

## Pack provenance

Each text pack carries `provenance.json` beside its manifest:

```jsonc
{
  "pack": "hafs-tanzil-604",
  "version": "1.0.0",
  "generatedBy": "scripts/build-hafs-pack.ts",
  "inputs": [
    { "id": "layout", "layer": "layout", "url": "…", "sha256": "6e54d881…", "license": "…" },
    { "id": "text",   "layer": "text",   "url": "…", "sha256": "abe6447a…", "bytes": 1376504, "license": "…" },
    { "id": "ahkam",  "layer": "tajweed","url": "…", "sha256": "151d616a…", "bytes": 5578730, "license": "…" }
  ],
  "outputs": { "index.json": "…", "pages/001.json": "…" }
}
```

The `outputs` map has one SHA-256 per committed chunk. `manifest.json` repeats
the same hashes so the loader can verify at run time with
`setDataIntegrity("strict")`.

## Pins

Repository packs live under [`src/data/packs/text/`](../../src/data/packs/text/)
and [`src/data/packs/fonts/`](../../src/data/packs/fonts/). The table links each
pinned input to its upstream origin and the committed files it feeds; the
generated [Data sources](../data-sources.md) page mirrors every source, version,
licence and hash.

| Input | Upstream | Committed in this repository | SHA-256 | Used by |
| --- | --- | --- | --- | --- |
| `hafs-3.0.zip` | [fonts.qurancomplex.gov.sa](https://fonts.qurancomplex.gov.sa/files/fonts/hafs-3.0.zip) | [`hafs-tanzil-604/`](../../src/data/packs/text/hafs-tanzil-604/), [`hafs-madani-print-604/`](../../src/data/packs/text/hafs-madani-print-604/) | `db6329e457b912e012160ec1eaa5cf15bd2116f47ea0f466a6c8951ea5f95c29` | both Hafs packs |
| `KFGQPC Hafs V30.docx` | [`hafs-3.0.zip`](https://fonts.qurancomplex.gov.sa/files/fonts/hafs-3.0.zip) | [`metadata/provenance.json`](../../src/data/metadata/provenance.json), [`hafs-madani-print-604/`](../../src/data/packs/text/hafs-madani-print-604/) | `6e54d8811c82d586fadc1558fede6170954508ec2456db52fe545646d6515676` | `hafs-madani-print-604`, metadata headers |
| `KFGQPC Hafs V30.ttf` | [`hafs-3.0.zip`](https://fonts.qurancomplex.gov.sa/files/fonts/hafs-3.0.zip) | [`fonts/hafs-text/`](../../src/data/packs/fonts/hafs-text/) | `c9dd7e71a454565b13d89e5e6f2663a918acb0a20a23eea31eccb32a3aeec47a` | `hafs-text` |
| `warsh-2.1.zip` | [fonts.qurancomplex.gov.sa](https://fonts.qurancomplex.gov.sa/files/fonts/warsh-2.1.zip) | [`warsh-v30-604/`](../../src/data/packs/text/warsh-v30-604/), [`warsh-v30-print-604/`](../../src/data/packs/text/warsh-v30-print-604/) | `45ee1b4f531060aeaca63e426f8ed3fc8bcc991b0a0ea788d29bbb557b2e5f5` | layout of both Warsh packs |
| `warsh-3.0.zip` | [fonts.qurancomplex.gov.sa](https://fonts.qurancomplex.gov.sa/files/fonts/warsh-3.0.zip) | [`warsh-v30-604/`](../../src/data/packs/text/warsh-v30-604/), [`warsh-v30-print-604/`](../../src/data/packs/text/warsh-v30-print-604/) | `e5d46d18336b16eb8d8e3a2585ed5cb7fe9c91b9149a43d7b319069c43fb0777` | `warsh-v30-604`, `warsh-v30-print-604` |
| `KFGQPC Warsh V30.ttf` | [`warsh-3.0.zip`](https://fonts.qurancomplex.gov.sa/files/fonts/warsh-3.0.zip) | [`fonts/warsh-text/`](../../src/data/packs/fonts/warsh-text/) | `3bbbc5322c3f6d7db55747500d81ee3717431c56f830cf141afde957c6410675` | `warsh-text` |
| `qalun-3.0.zip` | [fonts.qurancomplex.gov.sa](https://fonts.qurancomplex.gov.sa/files/fonts/qalun-3.0.zip) | [`qalun-v30-604/`](../../src/data/packs/text/qalun-v30-604/), [`fonts/qalun-text/`](../../src/data/packs/fonts/qalun-text/) | `db8b4aa65797431af98fed3cfb5ed9b402c2f6adef3dbf631dc277f9e7884bae` | `qalun-v30-604`, `qalun-text` |
| `KFGQPC Qalun V30.ttf` | [`qalun-3.0.zip`](https://fonts.qurancomplex.gov.sa/files/fonts/qalun-3.0.zip) | [`fonts/qalun-text/`](../../src/data/packs/fonts/qalun-text/) | `8a9e3d5e098d861991022b80c4980f6ecacb540a7218aae0052ba82935238d36` | `qalun-text` |
| `duri-2.0.zip` | [fonts.qurancomplex.gov.sa](https://fonts.qurancomplex.gov.sa/files/fonts/duri-2.0.zip) | [`duri-v20-604/`](../../src/data/packs/text/duri-v20-604/), [`fonts/duri-text/`](../../src/data/packs/fonts/duri-text/) | `89fe6773ada1a8c153d24005453fa8c183bc33919887664c102e5a9c9c2c5e67` | `duri-v20-604`, `duri-text` |
| `UthmanicDouri V20.ttf` | [`duri-2.0.zip`](https://fonts.qurancomplex.gov.sa/files/fonts/duri-2.0.zip) | [`fonts/duri-text/`](../../src/data/packs/fonts/duri-text/) | `3a862f8e4ba9b7fd024e2b74981026eb5a901cb292e2b43766795112a35a6b45` | `duri-text` |
| `susi-3.0.zip` | [fonts.qurancomplex.gov.sa](https://fonts.qurancomplex.gov.sa/files/fonts/susi-3.0.zip) | [`susi-v30-604/`](../../src/data/packs/text/susi-v30-604/), [`fonts/susi-text/`](../../src/data/packs/fonts/susi-text/) | `18adbe3965b2836b88802e50f385cad244e3327fbc860d2e3a2cb4b29126acfb` | `susi-v30-604`, `susi-text` |
| `KFGQPC Susi V30.ttf` | [`susi-3.0.zip`](https://fonts.qurancomplex.gov.sa/files/fonts/susi-3.0.zip) | [`fonts/susi-text/`](../../src/data/packs/fonts/susi-text/) | `307d92fed0c658e4361a522e2907529463831cebfd6c26b805060ab6b28938d1` | `susi-text` |
| `shubah-3.0.zip` | [fonts.qurancomplex.gov.sa](https://fonts.qurancomplex.gov.sa/files/fonts/shubah-3.0.zip) | [`shubah-v30-604/`](../../src/data/packs/text/shubah-v30-604/), [`fonts/shubah-text/`](../../src/data/packs/fonts/shubah-text/) | `cc65fec3a9f5cd3f16d1369686183b19cfa7dd2d46f551e9933c5aa6d00f3e59` | `shubah-v30-604`, `shubah-text` |
| `KFGQPC Shubah V30.ttf` | [`shubah-3.0.zip`](https://fonts.qurancomplex.gov.sa/files/fonts/shubah-3.0.zip) | [`fonts/shubah-text/`](../../src/data/packs/fonts/shubah-text/) | `33d18146ea1a7f6bb61acf580697bb10f816a1273acbd72f2b069ab76c9d7b9b` | `shubah-text` |
| `bazzi-3.0.zip` | [fonts.qurancomplex.gov.sa](https://fonts.qurancomplex.gov.sa/files/fonts/bazzi-3.0.zip) | [`bazzi-v30-604/`](../../src/data/packs/text/bazzi-v30-604/), [`fonts/bazzi-text/`](../../src/data/packs/fonts/bazzi-text/) | `2fba9493fc4d199a6de44566a7e9cea009a421df48d48499daefa10596be5340` | `bazzi-v30-604`, `bazzi-text` |
| `KFGQPC Bazzi V30.ttf` | [`bazzi-3.0.zip`](https://fonts.qurancomplex.gov.sa/files/fonts/bazzi-3.0.zip) | [`fonts/bazzi-text/`](../../src/data/packs/fonts/bazzi-text/) | `af5c64eb81cef698f308312ade9a4d3de98a6e3d810aab33b54c7ac51289edf1` | `bazzi-text` |
| Tanzil `quran-uthmani.txt` | [cpfair pinned copy](https://github.com/cpfair/quran-tajweed/files/7281388/quran-uthmani.txt) (Tanzil Uthmani 1.0.2) | [`hafs-tanzil-604/`](../../src/data/packs/text/hafs-tanzil-604/) | `abe6447a5d29bb126383ba9120628060cf96dc9ef5b402a506fc251f6ed0b9a2` | `hafs-tanzil-604` |
| cpfair `tajweed.hafs.uthmani-pause-sajdah.json` | [cpfair/quran-tajweed](https://github.com/cpfair/quran-tajweed) @ `6689c33` | [`hafs-tanzil-604/`](../../src/data/packs/text/hafs-tanzil-604/) | `151d616ad37a4cc21a80f20d5e1104c5b408375107ddd4d71247dea4c05ebf67` | `hafs-tanzil-604` |
| QUD corpus blob `bf2da89a…` (alignment anchor) | - | [`warsh-v30-604/`](../../src/data/packs/text/warsh-v30-604/) | `c65267308a52de126376c0fa9a3e1e04532e090c7eb578cc3d78c074f4b4302d` | `warsh-v30-604` |
| QUD phonemizer 3.0.5 ahkam (re-projected) | [QUD-Technologies/quranic-phonemizer](https://github.com/QUD-Technologies/quranic-phonemizer) | [`warsh-v30-604/`](../../src/data/packs/text/warsh-v30-604/) | `52af8dd130d4ea90e6c2a4f34a1cc9cea6d826b93de008f291ddbdbc1a71846f` | `warsh-v30-604` |

The Warsh ahkam file is generated, not downloaded; its pin is over LF bytes,
so the gate normalises CRLF before comparing or Windows and Linux disagree on
identical data.

## Font provenance

`src/data/packs/fonts/<pack>/manifest.json` records every file with `bytes` and
`sha256`, and the upstream URL, version and licence for each. The KFGQPC
binaries are committed unmodified: the EULA forbids conversion, subsetting and
sale, so there is no WOFF2 and no generated subset. The OFL faces carry their
licence text in `licenses/`.

Coverage is recorded per variant:

```jsonc
{ "id": "kfgqpc-hafs-v30", "coverage": { "required": 75, "present": 75, "missing": [] }, "selectable": true }
```

A variant with a missing codepoint is a build error, not an unselectable
option.

## Metadata provenance

`src/data/metadata/provenance.json` records the two local inputs for
`surahs.json`:

- the 114 printed header lines in the Hafs DOCX (nameArabic and
  translatedName);
- `hafs-tanzil-604/index.json` (page spans and ayah counts).

`nameSimple`, `nameComplex`, `revelationPlace` and `revelationOrder` are
committed facts carried from the previous metadata set. `juz.json` is the
committed 30-juz table. Nothing consults a network, and no credential exists.

## Verifying a checkout

```bash
# recompute every manifest and index hash, write nothing
npx tsx scripts/build-page-chunks.ts --check

# provenance, coverage, grid and ahkam assertions
npx vitest run

# back to the pinned upstream (network; only when rebuilding data)
npx tsx scripts/build-hafs-pack.ts
```

Licensing status and the reasoning live in
[THIRD-PARTY-NOTICES.md](../../THIRD-PARTY-NOTICES.md); the generated
per-pack table is [data-sources.md](../data-sources.md).
