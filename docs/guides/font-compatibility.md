# Font compatibility: why DigitalKhatt was rejected

> Status as of 2026-12-12. This records the exact binaries checked, what they could not draw, and why the Hafs Unicode layout no longer ships DigitalKhatt.

---

## Table of Contents

1. [Why this document exists](#why-this-document-exists)
2. [The encoding split](#the-encoding-split)
3. [Versions checked](#versions-checked)
4. [What was measured](#what-was-measured)
5. [The rendering proof](#the-rendering-proof)
6. [Why DigitalKhatt was rejected](#why-digitalkhatt-was-rejected)
7. [What the layout ships instead](#what-the-layout-ships-instead)
8. [Reproducing the checks](#reproducing-the-checks)

---

## Why this document exists

The Unicode layouts render `word.text` verbatim. When a font has no glyph for a codepoint the page does not fail: the browser substitutes that character from another font, one character at a time. The page still looks finished, and the defect is invisible unless someone counts glyphs.

That is what happened with DigitalKhatt. This document exists so the next person does not have to rediscover it.

## The encoding split

The Quran text exists in two conventions, and a font is written for one of them.

| | QPC Hafs (printed Madinah) | Tanzil / Uthmani |
| --- | --- | --- |
| Tanween | `U+0656`, `U+0657`, `U+065E` | `U+064B`â€“`U+064D` plus `U+06E2` / `U+06ED` |
| Sukun | `U+06E1` | `U+0652` |
| Final yaa | `U+064A` (`ÙŠ`) | `U+0649` (`Ù‰`) |
| Hamza + alef | `U+0623` (`Ø£`) | `U+0621 U+0627` (`Ø¡Ø§`) |

DigitalKhatt is written for the Tanzil/Uthmani convention. The page packs were built from QPC Hafs (`word.text_qpc_hafs`, Quran Foundation Content API v4, mushaf 5). The two never met, and nothing checked.

## Versions checked

Every `cmap` was read directly from the SFNT table directory; outlines were never parsed, because OpenType.js 1.3.4 cannot read DigitalKhatt's CFF2.

| Binary | Source | Bytes | SHA-256 | Glyphs | QPC coverage |
| --- | --- | --- | --- | --- | --- |
| `digitalkhatt-madina.otf` (shipped until 2026-12-12) | committed in this repo, name table `DigitalKhatt Madina Quranic`, `Version 0.1` | 1,304,464 | `1df4fbe15aeba013a7ce7fcc89cddba1e5ba3798e451dca7aec7bdd53b442aae` | 1,343 | 67 / 72 |
| `digitalkhatt.otf` | `DigitalKhatt/digitalkhatt.org@master`, `ClientApp/src/assets/fonts/` | 1,310,432 | `acd8d92c8afbdde7d83ccb051b1b082adf5a80adad1e1e78de418fd0128d1110` | 1,343 | 67 / 72 |
| `hb/madina.otf` | same repo, HarfBuzz build | 2,404,624 | `1017c5bfdcbdf97c4e6dc3f7fed57d1bbef5c839750892d6c80a994474d1244c` | 3,735 | 67 / 72 |
| `hb/oldmadina.otf` | same repo | 2,247,132 | `c1dbd344784e917dcc32911d2eae4758f2e83e92dad32fde740c4484ac801f9b` | 3,787 | 67 / 72 |
| `hb/indopak.otf` | same repo | 2,577,848 | `9776e1e17201cb416ad1fb8877c56c424fc54e30962aae2dcc251c849e297752` | 3,999 | 63 / 72 |
| `coretext/DigitalKhattQuranic.ttf` | same repo | 686,348 | `7654f34aec745373fd96703c7351c7bf0edc1e1b7a1bd04a643258c13d22209b` | 1,204 | 67 / 72 |
| `coretext/DigitalKhattV2.ttf` | same repo | 923,540 | `fab628e0e113ef1d9837e40949531d48c5b71c92a964be55ca039fae1155116d` | 1,219 | 67 / 72 |

Upstream `master` was fetched on 2026-12-12. Its `digitalkhatt.otf` has the same `cmap` as the binary this repository had shipped since the layout was introduced.

## What was measured

The QPC pack uses 72 distinct codepoints. Every DigitalKhatt build above is missing the same five:

| Codepoint | Meaning | Occurrences in the QPC text |
| --- | --- | --- |
| `U+0656` | subscript alef (QPC tanween below) | 1,935 |
| `U+0657` | inverted damma (QPC tanween above) | 2,901 |
| `U+065E` | fatha with two dots (QPC tanween) | 1,807 |
| `U+06E4` | small high madda | 26 |
| `U+06EA` | empty centre low stop | 1 |

That is **6,670 mark positions** drawn by whichever font the reader's system happened to supply.

The `cmap` explains it: DigitalKhatt's format-4 subtables run `U+0621â€“U+063A`, `U+0640â€“U+0655`, `U+065C`, `U+0660â€“U+0669`, `U+0670â€“U+0671`, `U+06D6â€“U+06E3`, `U+06E5â€“U+06E9`, `U+06ECâ€“U+06ED`. It stops at `U+0655`, skips `U+0656â€“U+065B`, and has no segment for `U+065E`, `U+06E4` or `U+06EA`.

## The rendering proof

Counting the `cmap` is an argument about the font. The measurement that closed the case is what the browser actually did. With DigitalKhatt as the only declared family, Chrome's per-node font report (`CSS.getPlatformFontsForNode`) showed:

| Word | Encoding | Fonts used |
| --- | --- | --- |
| `Ù‡ÙØ¯Ù‹Û­Ù‰` | Tanzil | DigitalKhatt, 6 glyphs |
| `Ù‡ÙØ¯Ù—Ù‰` | QPC | DigitalKhatt 3 + Times New Roman 2 |
| `Ø¹ÙŽØ¸ÙÙŠÙ…ÙŒÛ­` | Tanzil | DigitalKhatt, 10 glyphs |
| `Ø¹ÙŽØ¸ÙÙŠÙ…Ùž` | QPC | DigitalKhatt 7 + Times New Roman 2 |
| `Ø¨ÙØ³ÙÙˆØ±ÙŽØ©ÙÛ¢` | Tanzil | DigitalKhatt, 12 glyphs |
| `Ø¨ÙØ³ÙÙˆØ±ÙŽØ©Ù–` | QPC | DigitalKhatt 8 + Times New Roman 2 |
| `ÙˆÙŽÙ„ÙÙ„ÙŽÙ‘Ù‡ÙÛ¥` | Tanzil | DigitalKhatt, 10 glyphs |
| `ÙˆÙŽÙ„ÙÙ„ÙŽÙ‘Ù‡ÙÛ¤` | QPC | DigitalKhatt 7 + Times New Roman 3 |

Tanzil-encoded words render completely. QPC-encoded words never do. The fallback is per character, so a single word can mix two typefaces.

## Why DigitalKhatt was rejected

1. **It cannot draw the shipped text without silent substitution.** 6,670 positions per mushaf, on every platform, with a different substitute on each OS.
2. **It is not a stale binary.** Every current upstream variant, including the 2.4 MB HarfBuzz build and the CoreText V2 build, carries the same gap. Upgrading would not have helped.
3. **The one niche it could fill does not survive either.** On the QF tajweed text (Tanzil-family letters), DigitalKhatt still misses 164 characters: `U+066E` (dotless beh, 161), `U+06EA` and `U+06EB` (1 each), plus `U+200C` which is invisible anyway. So it is not a safe default even after switching the text.
4. **A face that needs a fallback cannot be a default.** Coverage is a build-time assertion here, not a hope.

The binary is being removed from the `hafs-unicode-text` variant list together with its licence entry. It is not blacklisted for being wrong: it is rejected because the text it would render is not the text it was designed for.

## What the layout will ship instead

Faces are shipped only when they cover 100% of the text they will render. Measured against the QF tajweed text (71 codepoints):

| Face | Bytes | Missing |
| --- | --- | --- |
| Amiri Regular (default) | 431,116 | none |
| Amiri Quran | 136,920 | none |
| Scheherazade New | 331,504 | none |
| Noto Naskh Arabic | 307,592 | none |
| KFGQPC Uthmanic Hafs | 246,428 | none |

For comparison, against the older QPC text (72 codepoints) the same faces measure: Amiri 72/72, Scheherazade 72/72, Noto Naskh 72/72, KFGQPC Hafs 72/72, Amiri Quran 71/72 (it lacks `U+065E`).

Coverage is therefore reported **per text pack**, not per font in the abstract: a face is compatible with a text, not with a riwaya.

## Reproducing the checks

```bash
# per-variant coverage is written into every font pack manifest
npx tsx scripts/build-font-packs.ts

# the same numbers, readable
node -e "const m=require('./src/data/packs/fonts/hafs-unicode-text/manifest.json'); console.table(m.variants.map(v=>({id:v.id,selectable:v.selectable,missing:v.coverage.missing.length})))"
```

The rendering check needs a browser: load a page with one `@font-face`, then read `CSS.getPlatformFontsForNode` for the node. A test that only compares URL strings cannot catch this class of defect.

