# Mushaf comparison: choosing an edition

Nine layouts ship, all bundled. They share one printed grid per riwaya (604
pages, 9,046 line records) and differ in the text they store, the ahkam they
carry, and the face that draws them.

The five additional layouts are printed King Fahd editions with no ahkam layer:

| Layout | Riwaya | Ayat | Font pack | Data |
| --- | --- | --- | --- | --- |
| `qalun-madani-unicode` | Qalun 'an Nafi' | 6,214 | `qalun-text` | [`qalun-v30-604`](../../src/data/packs/text/qalun-v30-604/) |
| `duri-madani-unicode` | Duri 'an Abi 'Amr | 6,217 | `duri-text` | [`duri-v20-604`](../../src/data/packs/text/duri-v20-604/) |
| `susi-madani-unicode` | Susi 'an Abi 'Amr | 6,218 | `susi-text` | [`susi-v30-604`](../../src/data/packs/text/susi-v30-604/) |
| `shubah-madani-unicode` | Shubah 'an 'Asim | 6,236 | `shubah-text` | [`shubah-v30-604`](../../src/data/packs/text/shubah-v30-604/) |
| `bazzi-madani-unicode` | Bazzi 'an Abi 'Amr | 6,220 | `bazzi-text` | [`bazzi-v30-604`](../../src/data/packs/text/bazzi-v30-604/) |

They ship in the package and can also be served from a CDN after
`setDataBaseUrl("<root>/")`; packaging and the per-edition caveats are in
[multi-riwaya.md](../architecture/multi-riwaya.md).

## At a glance

| | `hafs-tanzil-unicode` | `hafs-madani-unicode` | `warsh-azraq-qud-unicode` | `warsh-azraq-madani-unicode` |
| --- | --- | --- | --- | --- |
| Riwaya | Hafs 'an Asim | Hafs 'an Asim | Warsh 'an Nafi, al-Azraq | Warsh 'an Nafi, al-Azraq |
| Text | Tanzil Uthmani 1.0.2 | King Fahd printed DOCX | King Fahd Warsh V30 | King Fahd Warsh V30 |
| Ahkam | cpfair, exact ranges | none | QUD, re-projected | none |
| Text pack | `hafs-tanzil-604` | `hafs-madani-print-604` | `warsh-v30-604` | `warsh-v30-print-604` |
| Font pack | `hafs-text` | `hafs-text` | `warsh-text` | `warsh-text` |
| Ayah space | 6,236 | 6,236 | 6,214 | 6,214 |
| Words | 77,429 | 77,429 | 77,427 | 77,427 |
| Ahkam ranges | 70,085 | — | 50,083 | — |
| Printed lines | 9,046 | 9,046 | 9,046 | 9,046 |
| Public pack | yes | yes | yes (KFGQPC EULA) | yes |
| Data | [pack](../../src/data/packs/text/hafs-tanzil-604/) | [pack](../../src/data/packs/text/hafs-madani-print-604/) | [pack](../../src/data/packs/text/warsh-v30-604/) | [pack](../../src/data/packs/text/warsh-v30-print-604/) |

The two Warsh layouts used to carry the V21 corpus and the V21 print. Both now
carry the rebuilt Warsh 3.0 text under the same ids; the ahkam layer was moved
onto it by letter alignment, so colours sit on the same letters.

## When to choose which

- **You want colour and searchable text that matches a corpus.**
  `hafs-tanzil-unicode` or `warsh-azraq-qud-unicode`. The text is the string the
  ahkam ranges are offsets into, so colour never drifts from the letters. These
  are the two layouts whose ahkam layer is rendered per letter on every view,
  including React Native.
- **You want the page exactly as King Fahd prints it.**
  `hafs-madani-unicode` or `warsh-azraq-madani-unicode`. Copy and search return
  the printed characters; there is no ahkam layer.
- **You are migrating from the QF layouts.** `hafs-v2`/`hafs-v4` map to
  `hafs-madani-unicode` (printed page) or `hafs-tanzil-unicode` (Tanzil + ahkam);
  `warsh-azraq-unicode` maps to the two Warsh ids above.

## The grid is identical between editions of one riwaya

Both Hafs packs have the same 604 pages, 9,046 line records, 114 headers and
112 basmala lines, and both Warsh packs have 113 basmala lines. The difference
is the characters and the ahkam, not the layout. Surah 1's basmala is ayah 1 in
Hafs, which is why Hafs prints one basmala line fewer.

## Where the letters differ

The printed text and the corpus text disagree in about 2% of ayat in hamza
carriers and yaa forms. That is expected: the grid and the font come from the
print, the text comes from the licensed corpus. Where the split changes the word count the
build names the ayah explicitly rather than tolerating a drift:

- 2:181, 8:6 and 13:37 print one box where the corpus has two words;
- 15:7 prints one box carrying two corpus words.

## Ahkam and precedence

Hafs packs emit non-overlapping ranges, so the renderer takes the later range.
Warsh ranges overlap on 4,041 covering pairs, so the QUD profile's precedence
decides the colour:

```
taqlil > hamz > lam_raa > qalqalah > iqlab > ikhfa > idgham > ghunnah > madd
```

The renderer reads that order from `layout.ahkamPrecedence`; there is no
`tajweed` prop and no run-time alignment. Colours are a data property of each
word (`word.tajweed`).

All three views paint ahkam per letter. React and Web split each word with
`wordSegments` into inline spans. React Native uses `rnWordSegments`, which
keeps combining marks and lam-alif ligatures in one run and inserts U+200D at
joining boundaries so nested `Text` runs keep their Arabic shaping; pass
`ahkam={false}` to `OpenQuranViewRN` to draw the text in ink only. The
`wordAhkamColor` helper remains exported for hosts that want a whole-word
dominant colour. See [Ahkam and Layers](ahkam-and-layers.md) for the data and
view layers.

## Ayah-marker font

The marker is not part of the word text. Every layout names `ayah-quran-2` as
its `fonts.ayah` face, loaded once per layout.
