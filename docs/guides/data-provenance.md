# Data Provenance

> Where `src/data/pages/*` comes from, which upstream revision each byte matches, and how the three Hafs layouts are verified against Tanzil Uthmani and the ahkam (tajweed) annotations.

`open-quran-view` ships three Hafs page layouts. All three describe the same 604-page mushaf and the same 6,236 ayahs; they differ only in how the text is encoded and which font renders it. This page records the upstreams, the pinned revisions, the SHA-256 of every committed file, and the checks behind the accuracy claim.

Last verified: **2026-12-10**.

> **Page packs (2026-12-10).** A layout's page data now ships as a pack
> (`manifest.json`, `index.json`, `pages/NNN.json`) instead of one
> `pages.json`. The monolith hashes below are still the record of the bytes the
> packs were split from, and each chunk's SHA-256 is now recorded in its pack's
> `manifest.json`. See
> [Package layout](../architecture/package-layout.md).

---

## 1. What ships

| Layout | Quran Foundation `mushaf` | Text comes from | Encoding | Typeface |
|---|---|---|---|---|
| `hafs-v2` | `1` | `word.text` plus `word.code_v2` | QCF V2 private-use glyph codes | `fonts/hafs-v2/p1..p604.woff2` |
| `hafs-v4` | `1` (see section 5.3) | identical bytes to `hafs-v2` | the same glyph codes, drawn from COLRv1 fonts | `fonts/hafs-v4/p1..p604.woff2` (COLRv1) |
| `hafs-unicode` | `5` | `word.text_qpc_hafs` | Unicode Uthmani (QPC Hafs orthography) | `fonts/hafs-unicode/digitalkhatt.otf` |

Committed output, measured 2026-12-09:

| Layout | Pages | Line records | Text lines | Word entries | Ayah markers | Ayahs | Bytes | SHA-256 |
|---|---|---|---|---|---|---|---|---|
| `hafs-v2` | 604 | 9,028 | 8,820 | 77,429 | 6,236 | 6,236 | 22,811,186 | `8b39143beba830d0dce52b7b7a2cd37b5323ef51b804de7c54be60e91693b237` |
| `hafs-v4` | 604 | 9,028 | 8,820 | 77,429 | 6,236 | 6,236 | 22,811,186 | `8b39143beba830d0dce52b7b7a2cd37b5323ef51b804de7c54be60e91693b237` |
| `hafs-unicode` | 604 | 9,028 | 8,820 | 77,429 | 6,236 | 6,236 | 21,303,785 | `68c5232f7b0a787d5092a65bc36c056c868267dc0079f90b9372d4845fbbfafe` |

All SHA-256 values here are computed over the git blob content, which is LF. `.gitattributes` pins the page packs to `eol=lf`, so a fresh checkout reproduces these bytes on any platform. The hashes in the table are the monolith hashes; run `npx tsx scripts/build-page-chunks.ts --check` to verify the current chunks against their manifests.

`hafs-v2` and `hafs-v4` carry byte-identical page data, as they have at every commit that touched it: the two layouts share one page dataset and differ only by which font renders it. The remaining 208 line records are 96 `header` and 112 `bismillah` lines, which carry no words.

Pages 1 and 2 are flagged `isVerticallyCentered`; the rest follow the mushaf grid.

The package ships one derived file besides the layouts: `src/data/tajweed/tajweed.json` (1,606,637 bytes, 1,569 KB), the per-letter tajweed layer described in section 7. It is generated from `hafs-unicode`, it is not part of any layout, and only the `tajweed` prop reads it.

---

## 2. Upstream sources

### 2.1 Page data: Quran Foundation Content API v4

| | |
|---|---|
| Token endpoint | `https://oauth2.quran.foundation/oauth2/token` (`client_credentials`, scope `content`) |
| Content base | `https://apis.quran.foundation/content/api/v4` |
| Endpoint | `GET /verses/by_page/{page}?words=true&mushaf={id}&word_fields={fields}` |
| Auth headers | `x-auth-token`, `x-client-id` |
| Pages requested | 1-604 for mushaf `1` and mushaf `5` |
| Word fields | `code_v2,text_qpc_hafs,line_number,page_number,position` (`hafs-unicode` omits `code_v2`) |
| Fetched | 2026-12-09 |

Credentials are issued at <https://quran.com/api> and read from `.env` (`QURAN_CLIENT_ID`, `QURAN_CLIENT_SECRET`) by `scripts/fetch-pages.ts`.

The API exposes no content revision. Responses carry a page-specific `ETag` and a 7-day `cache-control`, both of which change whenever the payload changes, so the committed hashes above are the authoritative record of the snapshot.

### 2.2 Verification text: Tanzil Uthmani 1.0.2

| | |
|---|---|
| Original | <https://tanzil.net/download/> (Uthmani, version 1.0.2) |
| File used | <https://github.com/cpfair/quran-tajweed/files/7281388/quran-uthmani.txt> |
| Size | 1,376,504 bytes |
| SHA-256 | `abe6447a5d29bb126383ba9120628060cf96dc9ef5b402a506fc251f6ed0b9a2` |
| Ayahs | 6,236 |
| Terms | <https://tanzil.net/docs/term_of_use> |

This is the text the tajweed annotations were computed against, which is what makes offset transfer possible at all.

### 2.3 Tajweed annotations: `cpfair/quran-tajweed`

| | |
|---|---|
| Repository | <https://github.com/cpfair/quran-tajweed> |
| Pinned commit | `6689c33bf3d903d1ef75bef62a83750e0a5a7737` |
| File | `output/tajweed.hafs.uthmani-pause-sajdah.json` |
| Size | 5,578,730 bytes |
| SHA-256 | `151d616ad37a4cc21a80f20d5e1104c5b408375107ddd4d71247dea4c05ebf67` |
| Annotations | 60,057 ranges across 6,173 ayahs |

The repository carries no license file at this commit. The text it annotates is Tanzil Uthmani, so Tanzil's terms govern the text. Each record is `{ surah, ayah, annotations: [{ rule, start, end }] }`, with offsets counted in codepoints of the Tanzil string, not bytes.

| Rule | Ranges | Rule | Ranges |
|---|---:|---|---:|
| `hamzat_wasl` | 13,252 | `idghaam_no_ghunnah` | 1,035 |
| `madd_2` | 9,028 | `idghaam_shafawi` | 832 |
| `ikhfa` | 5,301 | `iqlab` | 562 |
| `ghunnah` | 4,946 | `ikhfa_shafawi` | 496 |
| `madd_246` | 4,543 | `madd_6` | 148 |
| `silent` | 4,174 | `idghaam_mutajanisayn` | 58 |
| `idghaam_ghunnah` | 3,933 | `idghaam_mutaqaribayn` | 13 |
| `qalqalah` | 3,834 | | |
| `madd_munfasil` | 3,172 | | |
| `lam_shamsiyyah` | 2,733 | | |
| `madd_muttasil` | 1,997 | | |

### 2.4 Fonts

| Layout | Source pattern | Files | Bytes | Manifest SHA-256 |
|---|---|---|---|---|
| `hafs-v2` | `https://verses.quran.foundation/fonts/quran/hafs/v2/woff2/p{N}.woff2` | 604 | 97,748,500 | `1b3e9c936f7ab2c7e0541e0e412662ced00c3ef118b5b7ab02e6c36376df0b13` |
| `hafs-v4` | `https://verses.quran.foundation/fonts/quran/hafs/v4/colrv1/woff2/p{N}.woff2` | 604 | 50,745,972 | `543af76ad1bed4b320ad11a85dcd8f614db99dae8266300a04da5c8f9327345b` |
| `hafs-unicode` | DigitalKhatt (<https://github.com/DigitalKhatt>), committed binary | 2 | 2,173,588 | n/a |

A manifest hash is the SHA-256 of the sorted `filename:sha256` lines of that directory, so one value covers all 604 page fonts. Individual files:

| File | SHA-256 |
|---|---|
| `src/data/fonts/hafs-unicode/digitalkhatt.otf` | `1df4fbe15aeba013a7ce7fcc89cddba1e5ba3798e451dca7aec7bdd53b442aae` |
| `src/data/fonts/hafs-unicode/AyatQuran2-PVKGm.ttf` | `fbc9bee7f4d638668ed016547a65a229b16bfbc8c1f7c3df78cefcc138cd4505` |
| `src/data/shared/surah-name-v4.woff2` | `9af5e97632385c6da912752dcde599a87b481daf13c397e8abaa423208863abb` |
| `src/data/metadata/surahs.json` | `763cda1e4708c12397d53501336a253efcd75de0f80dc9f7938ff9daf80c8870` |
| `src/data/metadata/juz.json` | `cf4ee86ad6c7a2e65b92061cbb4552fbe45a9e4719feb56fbbb0f750e152dba9` |

The DigitalKhatt binary was added in commit `d1c9bcd` without a recorded upstream revision, so its hash is the only identity it has. Treat that as a gap: to re-download it you need the matching DigitalKhatt release, not just the project URL.

---

## 3. How the page bytes are built

`scripts/fetch-pages.ts` performs, per mushaf:

1. Fetch every page with `words=true` and the layout's `word_fields`.
2. Keep only words whose `page_number` equals the page being built, so a verse that straddles a page boundary is split by the API's own assignment.
3. Group the kept words by `line_number`, preserving API order, and attach `id`, `position`, `text`, `code_v2` (v2 and v4), `charType`, `surah`, `verse`.
4. Synthesise the non-text lines the API does not return as words: a `header` line at `startLine - 1` for surahs 1 and 9, and `bismillah` plus `header` at `startLine - 1` and `startLine - 2` for every other surah. A header that would fall above the top of the page is dropped, which is why 16 of the 112 surah openings have no header record.
5. Sort by `lineNumber`, flag pages 1 and 2 as `isVerticallyCentered`, and write `JSON.stringify(pages, null, 2)`.

`word.id` and `word.position` are API identities, not array indices. They stay stable across refetches, which makes them the right key for annotation overlays.

---

## 4. Verification: what "exact" means

Four claims, each measured against the upstreams above with the committed data.

| # | Claim | Definition | Result |
|---|---|---|---|
| V1 | Ayah coverage | every Tanzil ayah has at least one `charType: "word"` entry | **6,236 / 6,236** |
| V2 | Token parity | whitespace tokens per ayah after the basmala shift, with the sajdah marker `۩` removed | **6,233 / 6,236**; the other 3 are one word that Tanzil joins and QPC splits (section 4.3) |
| V3 | Letter identity | both strings reduced to base letters, then compared | **6,233 / 6,236 = 99.95%**; the other 3 align by DP |
| V4 | Annotation transfer | every annotation range maps onto real codepoints of the rendered text | **60,057 / 60,057** |

V4 also produced 136,582 coloured codepoints with zero failures. Letter identity is the equivalence that matters for offsets: raw string equality holds on only 77 of 6,236 ayahs, because QPC writes `U+06E1` (`ۡ`) where Tanzil writes `U+0652` (`ْ`), inserts waqf marks, and spells the hamza-alef sequence differently.

The reduction used for V3: remove `U+0610-061A`, `U+064B-065F`, `U+0670`, `U+06D6-06ED` and `U+0640`; fold `أإآٱ` to `ا`, `ى` to `ي`, `ؤ` to `و`, `ئ` to `ي`; fold the sequence `ءا` to `ا`. Never compare raw codepoint indices across the two corpora.

### 4.1 The three one-letter variants

| Ayah | Difference | Tanzil | QPC |
|---|---|---|---|
| `2:72` | QPC has one extra `ء` | `فَٱدَّٰرَْٰٔتُمْ` | `فَٱدَّٰرَٰءۡتُمۡ` |
| `12:39` | Tanzil has one extra `ى` | `يَٰصَىٰحِبَىِ` | `يَٰصَٰحِبَيِ` |
| `12:41` | same variant as `12:39` | `يَٰصَىٰحِبَىِ` | `يَٰصَٰحِبَيِ` |

Both spellings are attested in printed Uthmani mushafs. The DP alignment absorbs the extra letter, which is why V3 reports 99.95% exact and V4 still reaches 100%.

### 4.2 The basmala offset rule

Tanzil prefixes the basmala to the text of every `surah:1` except surahs 1 and 9. QPC stores it as a separate `bismillah` line. Offsets must be shifted by the length of the removed prefix:

```js
const shift = tanzilFull.length - tanzilWithoutBasmala.length;
const start = annotation.start - shift;
const end = annotation.end - shift;
```

112 ayahs need the shift, which is 39 or 40 codepoints depending on the basmala spelling. Skip it and every range in those ayahs is read 39-40 letters too far to the right, colouring the wrong letters; 658 of the 60,057 ranges sit in the affected ayahs.

### 4.3 Twelve ayahs where the token count differs

A per-ayah token count disagrees on 12 ayahs, in two shapes:

- 9 ayahs add the sajdah marker `۩`, which Tanzil omits: `17:109`, `19:58`, `22:18`, `22:77`, `25:60`, `32:15`, `38:24`, `41:38`, `84:21`. QPC appends it to the preceding word (`يَسۡجُدُونَۤ ۩`); drop the marker token and the counts agree.
- 3 ayahs split one word across a space: Tanzil writes `بَعۡدَمَا`, QPC stores `بَعۡدَ مَا` as a single API word entry (`2:181`, `8:6`, `13:37`). This is the only shape that survives tokenisation, so V2 reports 6,233 rather than 6,236.

Neither shape adds or drops a letter. The word entry is the annotation unit, so the extra space does not affect offset mapping.

### 4.4 Annotation boundaries inside a lam-alef ligature

1,509 of the 60,057 ranges start or end at a lam/alef junction. 704 of those junctions sit between two words, where Arabic does not join. The remaining **805 (1.34%)** are inside one word, so they fall inside the `لا` ligature that the font shapes as a single glyph. A coloured span can only colour such a ligature as a unit; expect those 805 boundaries to take the colour of whichever side covers the glyph rather than splitting it.

No range covers a whole lam-alef pair, so the overlap is always at a boundary, never in the middle of a rule.

---

## 5. December 2026 regeneration

### 5.1 What was wrong

The previous `pages.json` files were an incomplete build. All three agreed on 77,124 words and 6,180 ayah markers instead of 77,429 and 6,236. 305 words across 56 ayahs were missing, including `94:3`-`94:8`, `87:11`-`87:15`, `100:6`-`100:9`, `5:77`, `5:83` and `5:90`. Pages were cut mid-page: local page 596 began at `92:15` where upstream begins at `92:10`, and page 597 began at `95:1` instead of `94:3`. Each file carried 19 fewer line records than it should (9,009 instead of 9,028), which is why those pages had 13 or 14 lines instead of 15.

The API was not at fault. `verses/by_page/597?mushaf=5` returns `94:3`-`94:8` today, and all 56 ayahs were re-fetched individually before regenerating. The files simply came from a run that did not finish.

### 5.2 What changed

Exactly 25 pages gained content, the same set in all three layouts:

`120`, `121`, `122`, `145`, `531`, `532`, `533`, `564`, `567`, `569`, `575`, `583`, `586`, `588`, `589`, `590`, `592`, `593`, `594`, `595`, `596`, `597`, `598`, `599`, `600`.

`hafs-v2` and `hafs-v4` each changed 35 pages in total. Besides the 25 with restored content:

- 5 pages moved exactly one word to a different line (`27`, `177`, `254`, `400`, `443`); the words and their order are unchanged.
- 4 pages carry a space that upstream now writes between two adjacent private-use glyphs inside one word string (`156`, `264`, `336`, `526`). The glyphs are the same.
- 1 page (`475`) has two glyphs re-split between adjacent words: word 4 loses a glyph to word 5. No letter is added or lost.

`hafs-unicode` changed 565 pages: the same 25 with restored content, 534 where only line grouping moved, and 6 where a space inside one word string changed (`230`, `245`, `286`, `372`, `445`, `579`).

The 534 line-grouping pages are a fix rather than churn. The old Unicode file used a different set of page breaks from the V2 and V4 layouts, and upstream now reports one assignment for mushafs 1 and 5. After regeneration, `hafs-unicode` assigns every word to the same line as `hafs-v2` on 603 of 604 pages; page 254 puts one word on line 7 instead of line 6.

Nothing was lost in the refetch: the new corpus is a strict superset of the old one, with zero ayahs dropped.

### 5.3 Why `hafs-v4` is built from mushaf 1

Mushaf 19 (QCF V4) returns the same page assignment and byte-identical text and `code_v2` for all 77,429 words, but a different `line_number` on 2,842 words spread across 120 pages. Adopting it would have re-broken those 120 pages of a layout that has shipped unchanged, for no content gain, and split the three layouts again.

Since both page fonts render the same printed Madinah page, and the repository's own history keeps `hafs-v2` and `hafs-v4` byte-identical, the generator now requests mushaf 1 for `hafs-v4` too. The comment in `MUSHAF_CONFIGS` records the reason. If upstream ever makes mushaf 19 the better line source, that is a one-line change plus a regenerate.

---

## 6. Reproducing and re-verifying

```bash
# .env with QURAN_CLIENT_ID / QURAN_CLIENT_SECRET
yarn generate:pages
```

That issues 1,208 requests (604 pages for mushaf 1, 604 for mushaf 5) and writes three `pages.json` files under `src/data/pages/`. `npx tsx scripts/build-page-chunks.ts` then splits them into the committed packs and removes the monoliths.

To re-check the claims:

1. Re-download the Tanzil text and the annotation JSON, and compare the SHA-256 values in sections 2.2 and 2.3. If they differ, the offsets are stale.
2. For each of the 6,236 ayahs, concatenate its `charType: "word"` entries in `position` order from `hafs-unicode`.
3. Apply V1 to V4 from section 4 with the reduction given there and the basmala shift from 4.2.
4. Compare each pack's source hash, printed by `scripts/build-page-chunks.ts`, with section 1, then run `--check` to verify every chunk against its manifest.

Expected output on a correct build: 6,236 ayahs present, 6,233 letter-identical, 3 aligned by DP, 0 partial alignments, 6,233 token-count matches after removing `۩` (12 raw differences, section 4.3), 60,057 transferred annotations, 136,582 coloured codepoints, and 805 ligature boundaries.

---

## 7. The tajweed layer

`scripts/build-tajweed.ts` turns the annotations from section 2.3 into `src/data/tajweed/tajweed.json`. It pins the same two inputs, and refuses to build if either hash moves:

| Input | Revision | SHA-256 |
|-------|----------|---------|
| Tanzil Uthmani text | 1.0.2 | `abe6447a5d29bb126383ba9120628060cf96dc9ef5b402a506fc251f6ed0b9a2` |
| `tajweed.hafs.uthmani-pause-sajdah.json` | `6689c33bf3d903d1ef75bef62a83750e0a5a7737` | `151d616ad37a4cc21a80f20d5e1104c5b408375107ddd4d71247dea4c05ebf67` |

The transfer is the same one sections 4.1 to 4.4 describe, run word by word rather than ayah by ayah: strip the Tanzil basmala, align both texts on their base-letter skeletons, then map each annotated range onto the `hafs-unicode` codepoints it covers. A run ends at the next base letter, so trailing marks travel with the letter they belong to.

Output, on a correct build:

```
Annotated ayahs  6 173 / 6 236
Annotations      60 057 (60 057 transferred, 0 failed)
Mask codepoints  136 582 (119 176 in words, 17 406 in joins)
Emitted runs     66 139 over 119 176 codepoints
Multi-run words  14 391 (max 5)
Output           1569 KB
SHA-256          76264a99518921f4fdb7896b0a578c44e3f4b6e33ce4708038e8d7884b6eacbf
```

The 17,406 codepoints that are marked but not emitted are the space inside a word join. Cross-word rules such as `madd_munfasil` span two words, and a space has no ink to colour, so the run is cut at the word boundary and both word tails keep their colour.

Two limits are inherited from the source and are visible in the data:

- 805 annotation boundaries fall inside a `لا` ligature (section 4.4), so those letters are coloured as a unit.
- 63 ayahs carry no annotation at all, and three more were aligned by DP (section 4.1). Those ayahs render in the default text colour.

To rebuild:

```bash
yarn generate:tajweed
```

`yarn generate:all` runs it last, after the pages it reads.

---

## 8. Related documentation

- [Data Structure](../architecture/data-structure.md) describes the JSON shape.
- [Data Generation](data-generation.md) covers the scripts and their options.
- [Font Loading](font-loading.md) explains how the fonts above reach the browser.
