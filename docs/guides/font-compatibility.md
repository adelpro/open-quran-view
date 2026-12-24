# Why DigitalKhatt was dropped

> Status as of 2026-12-12. This records the exact binaries checked, what they could not draw, and why no layout in this package ships DigitalKhatt.

---

## Table of Contents

1. [Why this document exists](#why-this-document-exists)
2. [The encoding split](#the-encoding-split)
3. [Versions checked](#versions-checked)
4. [What was measured](#what-was-measured)
5. [The rendering proof](#the-rendering-proof)
6. [The comparison with open-tarteel](#the-comparison-with-open-tarteel)
7. [Why DigitalKhatt was dropped](#why-digitalkhatt-was-dropped)
8. [What ships instead](#what-ships-instead)
9. [Reproducing the checks](#reproducing-the-checks)

---

## Why this document exists

The text layouts render `word.text` verbatim. When a font has no glyph for a codepoint the page does not fail: the browser substitutes that character from another font, one character at a time. The page still looks finished, and the defect is invisible unless someone counts glyphs.

That is what happened with DigitalKhatt, in this package and in the projects that depend on it. This document exists so the next person does not have to rediscover it.

## The encoding split

The Quran text exists in two conventions, and a font is written for one of them.

| | QPC Hafs (printed Madinah) | Tanzil / Uthmani |
| --- | --- | --- |
| Tanween | `U+0656`, `U+0657`, `U+065E` | `U+064B`–`U+064D` plus `U+06E2` / `U+06ED` |
| Sukun | `U+06E1` | `U+0652` |
| Final yaa | `U+064A` (ي) | `U+0649` (ى) |
| Hamza + alef | `U+0623` (أ) | `U+0621 U+0627` (ءا) |

DigitalKhatt implements the Tanzil/Uthmani convention. Two Hafs text packs ship here:

- `hafs-tanzil-604` — Tanzil Uthmani 1.0.2 with cpfair ahkam, drawn by `hafs-text`.
- `hafs-madani-print-604` — the printed King Fahd characters, drawn by `hafs-text`.

DigitalKhatt fits neither well enough to ship: on the printed pack it misses
five QPC-only marks, and even on the Tanzil pack it misses two characters.

## Versions checked

Every `cmap` was read directly from the SFNT table directory; outlines were never parsed, because OpenType.js 1.3.4 cannot read DigitalKhatt's CFF2.

| Binary | Source | Bytes | SHA-256 | Glyphs | QPC coverage |
| --- | --- | --- | --- | --- | --- |
| `digitalkhatt-madina.otf` (shipped here until 2026-12-12) | committed binary, name table `DigitalKhatt Madina Quranic`, `Version 0.1` | 1,304,464 | `1df4fbe15aeba013a7ce7fcc89cddba1e5ba3798e451dca7aec7bdd53b442aae` | 1,343 | 67 / 72 |
| `digitalkhatt.otf` | `DigitalKhatt/digitalkhatt.org@master`, `ClientApp/src/assets/fonts/` | 1,310,432 | `acd8d92c8afbdde7d83ccb051b1b082adf5a80adad1e1e78de418fd0128d1110` | 1,343 | 67 / 72 |
| `hb/madina.otf` | same repo, HarfBuzz build | 2,404,624 | `1017c5bfdcbdf97c4e6dc3f7fed57d1bbef5c839750892d6c80a994474d1244c` | 3,735 | 67 / 72 |
| `hb/oldmadina.otf` | same repo | 2,247,132 | `c1dbd344784e917dcc32911d2eae4758f2e83e92dad32fde740c4484ac801f9b` | 3,787 | 67 / 72 |
| `hb/indopak.otf` | same repo | 2,577,848 | `9776e1e17201cb416ad1fb8877c56c424fc54e30962aae2dcc251c849e297752` | 3,999 | 63 / 72 |
| `coretext/DigitalKhattQuranic.ttf` | same repo | 686,348 | `7654f34aec745373fd96703c7351c7bf0edc1e1b7a1bd04a643258c13d22209b` | 1,204 | 67 / 72 |
| `coretext/DigitalKhattV2.ttf` | same repo | 923,540 | `fab628e0e113ef1d9837e40949531d48c5b71c92a964be55ca039fae1155116d` | 1,219 | 67 / 72 |

Upstream `master` was fetched on 2026-12-12. Its `digitalkhatt.otf` carries the same `cmap` as the binary this package had shipped since the layout was introduced, so upgrading would not have changed anything.

## What was measured

### Against the printed pack (72 codepoints)

Every DigitalKhatt build above is missing the same five:

| Codepoint | Meaning | Occurrences in the QPC text |
| --- | --- | --- |
| `U+0656` | subscript alef (QPC tanween below) | 1,935 |
| `U+0657` | inverted damma (QPC tanween above) | 2,901 |
| `U+065E` | fatha with two dots (QPC tanween) | 1,807 |
| `U+06E4` | small high madda | 26 |
| `U+06EA` | empty centre low stop | 1 |

That is **6,670 mark positions** drawn by whichever font the reader's system happened to supply.

The `cmap` explains it: its format-4 subtables run `U+0621`–`U+063A`, `U+0640`–`U+0655`, `U+065C`, `U+0660`–`U+0669`, `U+0670`–`U+0671`, `U+06D6`–`U+06E3`, `U+06E5`–`U+06E9`, `U+06EC`–`U+06ED`. It stops at `U+0655`, skips `U+0656`–`U+065B`, and has no segment for `U+065E`, `U+06E4` or `U+06EA`.

### Against the Tanzil pack (61 codepoints)

| Binary | Missing |
| --- | --- |
| `digitalkhatt-madina.otf` (1.3 MB) | `U+06EA` ×1, `U+06EB` ×1 |
| `hb/madina.otf` (2.4 MB) | `U+06EA` ×1, `U+06EB` ×1 |

Both occur once each: 11:41 word 6 (`مَجۡر۪ىٰهَا`, `U+06EA`) and 12:11 word 6 (`تَأْمَ۫نَّا`, `U+06EB`).

So on the text it was designed for, DigitalKhatt is **two characters short**, not exact. That is the number that decided the question, because this package ships only faces at zero.

## The rendering proof

Counting the `cmap` is an argument about the font. The measurement that closed the case is what the browser actually did. With DigitalKhatt as the only declared family, Chrome's per-node font report (`CSS.getPlatformFontsForNode`) showed:

| Word | Encoding | Fonts used |
| --- | --- | --- |
| `هُدًۭى` | Tanzil | DigitalKhatt, 6 glyphs |
| `هُدٗى` | QPC | DigitalKhatt 3 + Times New Roman 2 |
| `عَظِيمٌۭ` | Tanzil | DigitalKhatt, 10 glyphs |
| `عَظِيمٞ` | QPC | DigitalKhatt 7 + Times New Roman 2 |
| `بِسُورَةٍۢ` | Tanzil | DigitalKhatt, 12 glyphs |
| `بِسُورَةٖ` | QPC | DigitalKhatt 8 + Times New Roman 2 |
| `وَلِلَّهِۥ` | Tanzil | DigitalKhatt, 10 glyphs |
| `وَلِلَّهِۤ` | QPC | DigitalKhatt 7 + Times New Roman 3 |

Tanzil-encoded words render completely except at the two characters above. QPC-encoded words never do. The fallback is per character, so a single word can mix two typefaces.

## The comparison with open-tarteel

open-tarteel's follow-along Hafs view uses DigitalKhatt for the same Tanzil text. Its font is the same binary this package shipped:

| | Value |
| --- | --- |
| File | `public/fonts/digitalkhatt-madina.otf` |
| Bytes | 1,304,464 |
| SHA-256 | `1df4fbe15aeba013a7ce7fcc89cddba1e5ba3798e451dca7aec7bdd53b442aae` |

Identical bytes, identical gap: that binary has no glyph for `U+06EA` or `U+06EB`, and the text it renders contains both. Its CSS declares

```css
font-family: 'DigitalKhatt Madina', var(--font-amiri), 'Scheherazade New',
             'Noto Naskh Arabic', serif;
```

so those two marks are drawn by Amiri, silently. The look is DigitalKhatt with two characters from another face — the same failure mode this document exists to make visible.

## A codepoint can exist and still be a placeholder

Coverage reads the `cmap`, so it cannot tell a real glyph from a placeholder.
KFGQPC Hafs V3 maps `U+06DF` (the Tanzil silent-letter mark) to a glyph drawn
as a dotted circle with a filled dot. The character is present, the gate passes,
and the browser paints a large inline disc in words such as `أُو۟لَٰٓئِكَ`
(page 2) and `كَفَرُوا۟` (page 3).

The fix is at the layout level, and it is enforced, not just defaulted:
`hafs-tanzil-unicode` selects `scheherazade-new` and lists KFGQPC in
`fonts.text.exclude`, so the picker does not offer a face that would paint
discs. The pack still ships it, because `hafs-madani-unicode` keeps KFGQPC:
the printed DOCX characters are written for it and contain no `U+06DF` at all.

Counted over the committed packs: `hafs-tanzil-604` carries 3,988 instances of
`U+06DF`; the printed pack and both Warsh packs carry none.

A placeholder is only visible in the browser, not in the manifest. Load the
page and inspect the rendered glyph when a new face is added; a passing
coverage count is necessary but not sufficient.

## Why DigitalKhatt was dropped

1. **It cannot draw the QPC text without silent substitution.** 6,670 positions per mushaf, on every platform, with a different substitute on each OS.
2. **It is not a stale binary.** Every current upstream variant, including the 2.4 MB HarfBuzz build and the CoreText V2 build, carries the same gap.
3. **The niche it could fill is not exact either.** On the Tanzil pack it misses two characters, and shipping it would require a documented exception rather than a passing gate.
4. **A face that needs a fallback cannot ship here.** Coverage is a build-time assertion, not a hope. The rule for every pack in this repository is zero missing codepoints.

It is not blacklisted for being wrong. It is dropped because neither text pack can be drawn with it completely, and "almost complete, silently" is the failure this package refuses to ship.

## What ships instead

The two Hafs packs together use 75 codepoints, so `hafs-text` measures every
face against that union. Four faces, each at 75/75:

| Face | Bytes | Licence | Hafs union (75) |
| --- | --- | --- | --- |
| KFGQPC Hafs V3.0 (pack default; the Tanzil layout selects Scheherazade New) | 301,356 | KFGQPC EULA (use and unmodified distribution) | 75/75 |
| Amiri Regular | 431,116 | OFL-1.1 | 75/75 |
| Scheherazade New | 331,504 | OFL-1.1 | 75/75 |
| Noto Naskh Arabic | 307,592 | OFL-1.1 | 75/75 |

`warsh-text` does the same for the two Warsh packs (73 codepoints after the
V30 rebuild) with KFGQPC Warsh V30 plus Scheherazade New and Noto Naskh
Arabic, all at 73/73. Amiri is not in that pack: it has no Arabic Extended-B
alefs. `ayah-quran-2` is a separate marker face, not a word face.

The five additional editions are gated the same way, each against its own
printed codepoint set:

| Pack | Printed codepoints | Faces shipped | Amiri |
| --- | --- | --- | --- |
| `qalun-text` | 81 | KFGQPC Qalun V3.0, Scheherazade New, Noto Naskh Arabic | excluded (72/81) |
| `duri-text` | 83 | KFGQPC Douri V2.0, Amiri, Scheherazade New, Noto Naskh Arabic | 83/83 |
| `susi-text` | 91 | KFGQPC Susi V3.0, Scheherazade New, Noto Naskh Arabic | excluded (84/91) |
| `shubah-text` | 81 | KFGQPC Shubah V3.0, Amiri, Scheherazade New, Noto Naskh Arabic | 81/81 |
| `bazzi-text` | 86 | KFGQPC Bazzi V3.0, Scheherazade New, Noto Naskh Arabic | excluded (83/86) |

`scripts/build-font-packs.ts` refuses to write a pack whose face misses one
printed codepoint, so the table above is enforced, not advisory.

**Amiri Quran is also out**, at 71/72 on the printed pack: it lacks `U+065E`,
so 1,807 tanween marks would fall back. It covers the Tanzil pack, but a face is
only offered when it is complete on every pack it serves.

Coverage is reported **per text pack and per union**, not per font in the
abstract: a face is compatible with a text, not with a riwaya.

## Reproducing the checks

```bash
# per-variant coverage is written into every font pack manifest
npx tsx scripts/build-font-packs.ts

# the same numbers, readable
node -e "const m=require('./src/data/packs/fonts/hafs-text/manifest.json'); console.table(m.variants.map(v=>({id:v.id,required:v.coverage.required,missing:v.coverage.missing.length})))"
```

The rendering check needs a browser: load a page with one `@font-face`, then read `CSS.getPlatformFontsForNode` for the node. A test that only compares URL strings cannot catch this class of defect.
