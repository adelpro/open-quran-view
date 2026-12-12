# Warsh V30: the edition behind the Warsh layouts

Both Warsh layouts now carry **Warsh 3.0**, the rebuilt King Fahd edition: a
redrawn typeface and a new character encoding for the same printed mushaf. The
V21 edition and its pack are gone from the repository.

The layout ids are unchanged. `warsh-azraq-qud-unicode` is still the ahkam
edition and `warsh-azraq-madani-unicode` is still the printed page without
ahkam; what changed is the text behind them, and its characters.

## The source

| | |
| --- | --- |
| Archive | <https://fonts.qurancomplex.gov.sa/files/fonts/warsh-3.0.zip> |
| Size | 1,099,793 bytes |
| SHA-256 | `e5d46d18336b16eb8d8e3a2585ed5cb7fe9c91b9149a43d7b319069c43fb0777` |
| Members | `warsh-3.0/KFGQPC Warsh V30.docx` (986,838 B), `warsh-3.0/KFGQPC Warsh V30.ttf` (251,240 B) |
| Licence | King Fahd Complex EULA, use and unmodified distribution |
| Grid | 604 pages, 6,214 ayat, 77,427 words |

The TTF is committed unmodified. The EULA forbids conversion, so there is no
WOFF2 and no subsetting, exactly as before.

## V30 against V21

Both editions print the Madinah Warsh mushaf and agree on the page, line and
word grid: 604 pages, 6,214 ayat, and 77,425 words against 77,427, the
difference being two words V30 splits.

### Encoding

| What | V21 | V30 | instances |
| --- | --- | --- | --- |
| alef with kasra | `U+0627 U+0650 U+06EC` | `U+0874 U+06EC` | 3,345 |
| alef with fatha | `U+0627 U+064E U+06EC` | `U+0870 U+06EC` | 6,521 |
| alef with damma | `U+0627 U+064F U+06EA` | `U+0872 U+06EC` | 2,770 |
| other attached alef forms | — | `U+0873/0876/0878/0879` | 246 |
| waqf ligature | `U+06D6` | `U+08CC` | 9,946 |
| tanwin | `U+0656..U+065E` | `U+08F0/08F1/08F2` | 6,666 |
| new signs | — | `U+065C`, `U+0887`, `U+0888`, `U+06D1`, `U+06DE` | 2,669 |
| silent-letter marks | `U+06DF`, `U+06E7`, `U+06E8`, `U+06EA` | removed | 2,876 |

The counts corroborate the mapping: the fatha falls by 6,522, the damma by
2,773, the kasra by 3,345, and plain `U+0627` by 12,887, which is the 12,882
precomposed alefs plus drift; `U+064A` falls 155 as `U+0626` rises 155 (the
hamza seat); `U+0654` falls 154 because the combining hamza became a letter.

Because of this, **the font and the text are a pair**. The V21 text carries
21,488 characters the V30 face has no glyph for, and the V30 text carries about
32,000 the V21 face lacks. Swapping one without the other cannot work.

### Text

Folding the hamza seats, the two editions carry the same letters in 77,224 of
77,425 words. The rest:

- 199 words where `يئ` is written `ئ` (`شِيئْتُمْ` against `شِئْتُمْ`);
- 1 word at 2:71 with a standalone hamza against a combining one;
- 2 ayat where one word is split: 27:20 `مَالِے` becomes `مَا` + `لِے`, and
  36:21 `وَمَالِيَ` becomes `وَمَا` + `لِيَ`.

## The pair of layouts

| id | text pack | ahkam | font pack |
| --- | --- | --- | --- |
| `warsh-azraq-qud-unicode` | `warsh-v30-604` | QUD, re-projected | `warsh-text` |
| `warsh-azraq-madani-unicode` | `warsh-v30-print-604` | none | `warsh-text` |

`warsh-text` is one pack with three faces: KFGQPC Warsh V30 (default),
Scheherazade New and Noto Naskh Arabic. Amiri and Amiri Quran are not shipped:
they cover 62 and 60 of the 73 codepoints this text uses, and the pack only
ships faces that draw every character. Every shipped face is 73/73.

## Carrying the ahkam layer over

The V30 edition ships no tajweed data. The ranges come from quranic-phonemizer
3.0.5 (`al-Azraq`), 50,083 annotations over 6,136 ayat, computed on the V21
string. They are codepoint offsets, so they cannot be reused until they are
placed on the V30 characters.

The projection aligns each ayah's base letters and moves every range by the
letters it covers:

1. Fold both texts to base letters: drop marks and waqf signs, fold alef
   variants to `U+0627`, fold the hamza seats, and ignore the standalone
   `U+0621`, which one edition writes as a letter and the other as a mark.
2. Align the two letter runs, by index when they are identical, by LCS when the
   words differ.
3. Rewrite each range from the V30 letters it now covers; a range that spans a
   split is emitted on both halves; a mark-only range attaches to the letter
   cluster it hugs.
4. Throw when a letter has no counterpart. A silent shift is the one outcome
   that is not allowed.

Result over the whole mushaf: **6,214 ayat, 50,083 ranges in, 50,083 out, 0
failures**. 23 ranges sit on an `آٰ` → `آٓ` word (2:139, 6:144), where the
letter is the same letter with the same haraka, now precomposed.

## The two-ayah alignment fix

The first projection matched words by position. That is right for 6,212 ayat
and wrong for the two where V30 splits a word, because everything after the
split shifts by one.

In 27:20 the `qalqala_sughra` range on `اَ۬لْهُدْهُدَ` was painted on `أَرَى`,
and two `madd` ranges on `اَ۬لْغَآئِبِينَۖ` landed on `مِنَ`. In 36:21 nothing
failed outright: the letters happened to line up, so the colours sat quietly on
the wrong words, which is worse than a crash.

The fix aligns by content, and lives in `scripts/warsh-v30-align.ts` with six
pinning tests in `scripts/warsh-v30-align.test.ts` (identity, split, mark-only
range, hamza seat, standalone hamza, refusal).

## Migration notes

- **Ids are unchanged, the text is not.** `warsh-azraq-qud-unicode` and
  `warsh-azraq-madani-unicode` keep their names, so nothing in markup or saved
  layout state breaks, but copy and search now return the V30 characters.
- **Word keys shift.** The two split ayat have one more word each, so any saved
  per-word key after 27:20 word 4 and 36:21 word 1 is off by one until re-read.
- **QUL is V21-only.** Its Warsh script (`qpc-warsh`, 1.3 MB JSON, MD5
  `7af7df5c…`, updated 2026-07-28, licence still unconfirmed) is the King Fahd
  V21 text. It is not a V30 source: against V30 it sits at 99.74% word equality
  with the two splits, and its ahkam would need the same alignment pass.
- **Regenerating needs the V21 anchor.** The V30 grid and the ahkam ranges both
  come from the retired `warsh-qud-604` pack. Restore it from history first:

```bash
git archive <commit-before-the-migration> src/data/packs/text/warsh-qud-604 -o anchor.tar
tar -xf anchor.tar -C /tmp/warsh-anchor
WARSH_V21_ANCHOR=/tmp/warsh-anchor/src/data/packs/text/warsh-qud-604 \
  npx tsx scripts/build-warsh-v30-pack.ts
npx tsx scripts/build-font-packs.ts
npx tsx scripts/generate-static-fonts.ts
npx tsx scripts/generate-static-data.ts
```

The builder writes both twins, `warsh-v30-604` and `warsh-v30-print-604`,
and asserts 604 pages, 6,214 ayat, 77,427 words and 50,083 ranges.
