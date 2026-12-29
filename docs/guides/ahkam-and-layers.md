# Ahkam and rendering layers

Open Quran View keeps **data layers** separate from **view layers**. A layout
descriptor names the data layers it needs; every view reads the same descriptors
and the same page chunks, then composes its own visual layers on top.

## Data layers

| Layer | Where it lives | What it carries |
| --- | --- | --- |
| Layout | `src/registry/layouts.ts` | The descriptor: riwaya, tariq, text edition, ayah space, ornament style, ahkam precedence, bundling and platform support |
| Text | `src/data/packs/text/<packId>/pages/NNN.json` | Words, positions, line geometry, header/bismillah lines, per-word `tajweed` ranges |
| Ahkam (tajweed) | `word.tajweed` inside the page chunk | Codepoint ranges into each word's exact `text`; not a separate file and not aligned at render time |
| Font | `src/data/packs/fonts/<packId>/` | One face or up to four faces per edition, their manifest, byte pins and cmap coverage |
| Metadata | `src/data/metadata/` | 114 surahs, 30 juz and their provenance |
| Ornaments | `src/data/assets/` and `src/data/shared/` | Vendored ayah markers and surah headers from quran-ws/quran-assets, plus the three surah-name faces |

Every text pack also ships `bismillah.json`, because the basmala is not 1:1 in
Warsh (`warsh-azraq-qud-unicode` opens Al-Fatiha with "الحمد لله").

Only two layouts carry an ahkam layer:

- `hafs-tanzil-unicode` — cpfair ranges, 70,085 non-overlapping ranges into the
  Tanzil text.
- `warsh-azraq-qud-unicode` — QUD ranges (50,083) re-projected onto the rebuilt
  Warsh 3.0 text.

The printed twins and the five additional riwayat (Qalun, Duri, Susi, Shubah,
Bazzi) ship no ahkam ranges.

## Ahkam data

Ahkam travel on the word they annotate:

```ts
type TajweedRun = readonly [start: number, end: number, rule: string];
type Word = {
  text: string;
  tajweed?: readonly TajweedRun[];
};
```

`start` is inclusive and `end` exclusive, counting Unicode codepoints of
`word.text`. There is no `tajweed` prop: colour is a property of the data and
is painted by default whenever the pack carries ranges. Every view has an
`ahkam` toggle (`ahkam={false}` on React/RN, `ahkam="false"` on Web) that draws
ink only. Rules that describe the writing rather than the voice
(`hamzat_wasl`, `lam_shamsiyyah`, `silent`) stay uncoloured.

Hafs packs emit non-overlapping ranges, so the later range wins. Warsh ranges
overlap on 4,041 covering pairs, so `layout.ahkamPrecedence` decides:

```text
taqlil > hamz > lam_raa > qalqalah > iqlab > ikhfa > idgham > ghunnah > madd
```

Rules are grouped into those nine Warsh classes by `WARSH_AHKAM_GROUPS`;
shared hex values live in `AHKAM_PALETTE`, and per-riwaya colour classes
(including Arabic and English labels plus raw `rules` ids) are exported from
`open-quran-view/core` and `open-quran-view/view/rn`:

- `AHKAM_PALETTE` — shared reusable hex constants for tajweed/ahkam roles.
- `AHKAM_COLOR_CLASSES`, `HAFS_AHKAM_CLASSES`, `WARSH_AHKAM_CLASSES` — ordered `AhkamColorClass[]` metadata per riwaya (also shipped as `open-quran-view/ahkam.json`).
- `layoutHasAhkam(layoutId)` — returns `true` only for `hafs-tanzil-unicode` and `warsh-azraq-qud-unicode`.
- `getAhkamClassesForLayout(layoutId)` — returns the ordered `AhkamColorClass[]` for ahkam-capable layouts or `[]` for print-only layouts.
- `getAhkamRuleColors(riwaya)` — rule-id to hex lookup for one riwaya (all ten Warsh madd rules resolve to `AHKAM_PALETTE.madd`).
- `TAJWEED_COLORS` — backward-compatible flat map derived from `WARSH_AHKAM_CLASSES` and `HAFS_AHKAM_CLASSES`.

`ishmam` remains deliberately omitted because it stays uncoloured.

## How the views paint ahkam

| View | Helper | Output |
| --- | --- | --- |
| React | `wordSegments(word, precedence)` | Inline `<span>` runs coloured by rule |
| Web Component | `wordSegments(word, precedence)` | Inline spans inside the word element |
| React Native | `rnWordSegments(word, precedence)` | Nested `<Text>` runs coloured by rule, joined with U+200D |

`wordSegments` splits a word at every rule boundary. The React and Web views
render the runs inline so the browser keeps one text-shaping context per word.

React Native shapes each styled nested `Text` run on its own, so a plain colour
boundary inside an Arabic word would break cursive joins. `rnWordSegments`
adds three shape-safety rules while keeping the same rules and colours:

1. **Attach combining marks to their base letter** and let a coloured mark
   contribute its rule to that cluster, so a colour boundary never splits a
   base letter from its harakat.
2. **Keep lam-alif ligatures together.** When `ل` is followed by an alif form
   and the two clusters carry different rules, one winning rule (the non-null
   rule, else the lower precedence rank) colours both clusters.
3. **Insert U+200D (ZWJ)** at a run boundary when the left run ends in a
   dual-joining letter and the right run starts with a dual-joining or
   right-joining letter. Each run is then shaped in its correct joining form.

U+200D is a rendering aid only. It is inserted after segmentation, never leaks
into the word data or click payloads, and stripping it from the rendered runs
recovers the exact original word text. `wordSegments` output is unchanged for
the React and Web views.

`OpenQuranViewRN` exposes an `ahkam` boolean prop (default `true`). Setting
`ahkam={false}` draws the text in ink only, including words on a layout that
ships ahkam ranges; ayah markers always stay in ink. The React and Web views
have no toggle and always paint the pack's ahkam.

For hosts that still want one dominant colour per word, `wordAhkamColor(word,
precedence)` stays exported from `core`. It picks the rule covering the most
codepoints (ties broken by precedence) and ignores writing marks.

## Highlight layers

All three views expose three independent highlight layers:

| Layer | Props (React / RN) | Web attribute | Matches |
| --- | --- | --- | --- |
| Range | `highlightedVerseRange`, `rangeHighlightColor` | `highlighted-verse-range`, `range-highlight-color` | `VerseRange` (`{ from, to }`) or `"page"` |
| Verse | `highlightedVerse`, `verseHighlightColor` | `highlighted-verse`, `verse-highlight-color` | `{ surah, verse }` |
| Word | `highlightedWords`, `wordHighlightColor` | `highlighted-words`, `word-highlight-color` | `WordLocation` |

Layer order (bottom to top): **Range → Verse → Word**. Defaults are
`rgba(255, 215, 0, 0.5)` for words and `rgba(135, 206, 250, 0.25)` for verses
(and for ranges when `rangeHighlightColor` is omitted).

Keeping `highlightedVerseRange` separate from `highlightedVerse` lets an app
highlight an entire memorisation passage (for example `2:1–2:5` or `"page"`)
while still highlighting the active ayah during recitation.

## Memorisation masking

All three views support layout-preserving memorisation masking without ever
collapsing the printed 15-line mushaf grid:

| Prop (React / RN) | Web attribute | Default | Purpose |
| --- | --- | --- | --- |
| `hidden` | `hidden-range` | `undefined` | `true` / `"page"`, `VerseRange`, `{ lines: [start, end] }`, `VerseRef[]`, or an array of targets |
| `revealedWords` | `revealed-words` | `[]` | Words that punch through `hidden` |
| `revealedVerses` | `revealed-verses` | `[]` | Verses that punch through `hidden` |
| `maskStyle` | `mask-style` | `"blank"` | `"blank"` (invisible ink), `"underline"` (dashed rule), or `"blur"` (CSS blur on web, translucent pill on RN) |
| `hideAyahMarkers` | `hide-ayah-markers` | `false` | Keep ayah end markers visible as landmarks unless `true` |
| `hideHeaders` | `hide-headers` | `false` | Hide surah headers and basmala lines only when `true` and covered by page/line mask |

Hidden words remain interactive (`onWordClick` / `onWordPress` / `wordClick`
and long-press still fire), so tap-to-peek takes only a few lines of host
state:

```tsx
const [revealed, setRevealed] = useState<WordLocation[]>([]);

<OpenQuranView
  page={2}
  hidden={{ from: { surah: 2, verse: 1 }, to: { surah: 2, verse: 5 } }}
  revealedWords={revealed}
  maskStyle="underline"
  onWordClick={(word) =>
    setRevealed((prev) => [
      ...prev,
      { surah: word.surahNumber, verse: word.ayahNumber, position: word.position, id: word.id },
    ])
  }
/>
```

A pack's `Word.position` restarts on every line, so a word on the second line
of an ayah is not identified by its ayah-wide index. React and Web match a
`WordLocation` by `{ surah, verse, position }` using that pack position.
React Native matches by the pack-unique `WordLocation.id` when `id` is set and
otherwise falls back to `{ surah, verse, position }`. For audio follow-along
across multi-line or multi-page ayat, resolve the id first:

```ts
import { getWordIdForAyahPosition } from "open-quran-view/view/rn";

const id = await getWordIdForAyahPosition(2, 255, 4, "hafs-tanzil-unicode");
// highlightedWords={[{ surah: 2, verse: 255, position: 4, id }]}
```

`getAyahWordPosition(surah, verse, wordId, layout)` is the inverse helper: a
word's 1-based position inside its ayah, used to key word-by-word tafsir data.

React Native also tracks the tapped word internally and reports both
`onWordPress` and `onWordLongPress` with a `WordClickedData` payload.

## Ornament and header layers

The ornament layer is data too. Ayah markers and surah headers are SVGs traced
from printed mushafs, vendored from quran-ws/quran-assets, and each style
records the transparent slot its live text sits in.

- `ornamentStyle` (React, RN) / `ornament-style` (Web) accepts `"auto"` (the
  layout's own printed style), one of the eight ids from
  `listOrnamentStyles()`, or `"none"` for plain text. Bazzi has no vendored
  frame, so its descriptor sets `ornamentStyle: "none"`.
- `numberingSystem` / `numbering-system` accepts `"auto"`, `"arab"`,
  `"arabext"` or `"latn"`. `formatVerseNumber` draws the ayah number inside
  the marker's transparent slot, and `auto` follows the host locale through
  `Intl.NumberFormat`.
- `surahNameFont` (React and RN) picks one of the three bundled surah-name
  faces: `v4` (default, legacy `SurahNameFont`), `v2` (KFGQPC V2) or `qul`
  (QUL header, CC BY 4.0). `listSurahNameFonts()`, `resolveSurahName()`,
  `surahNameCode()` and `loadSurahNameFont()` are exported; the QUL face has
  no Al-Fatiha glyph, so `resolveSurahName` falls back to `v4` for surah 1.
  The Web Component draws headers in the layout's text face.

## Layering in the React Native playground

The bundled Expo playground (`playground/rn-expo`) exposes the view layers as
reader settings: edition, text face, surah-header face, ornaments, theme,
language, ayah numbering, and an **Ahkam colours** switch that toggles the RN
per-letter ahkam layer on or off. The switch is persisted between sessions.

## Related

- [Mushaf comparison](mushaf-comparison.md#ahkam-and-precedence) — precedence and edition choice
- [Views API](../api/views.md) — every prop, attribute and export
- [Data structure](../architecture/data-structure.md#ahkam-format) — pack format and ranges
