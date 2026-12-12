# Font loading

Every edition draws real Unicode text with one face for the whole mushaf. There
are no per-page fonts, no QCF page packs and no runtime alignment.

## The three font packs

| Pack | Role | Default | Variants |
| --- | --- | --- | --- |
| `hafs-text` | Word text for the two Hafs editions | `kfgqpc-hafs-v30` | KFGQPC Hafs V30, Amiri, Scheherazade New, Noto Naskh Arabic |

A layout may name a specific face when the pack default cannot draw its text
correctly. `hafs-tanzil-unicode` selects `scheherazade-new` because KFGQPC
Hafs V3 draws `U+06DF` as a placeholder; `hafs-madani-unicode` keeps the
default because the printed DOCX characters are designed for KFGQPC.
| `warsh-text` | Word text for the two Warsh editions | `kfgqpc-warsh` | KFGQPC Warsh V21, Amiri, Scheherazade New, Noto Naskh Arabic |
| `ayah-quran-2` | Ayah-end markers | `ayat-quran-2` | one face |

A consumer can override the layout's face per component with `fontVariant`
(React and RN) or `font-variant` (web component). The ids come from the pack
manifest:

| Id | Face |
| --- | --- |
| `kfgqpc-hafs-v30` | KFGQPC Hafs V3 (Hafs pack default) |
| `kfgqpc-warsh` | KFGQPC Warsh V21 (Warsh pack default) |
| `amiri` | Amiri |
| `scheherazade-new` | Scheherazade New |
| `noto-naskh-arabic` | Noto Naskh Arabic |

`listFontVariants(layout)` returns `{ id, label, family }` for a picker without
a fetch; `defaultFontVariant(layout)` returns the id the layout draws with.
An unknown id falls back to that layout face, not to the pack default.

A layout names its faces in `src/registry/layouts.ts`:

```ts
fonts: {
  text: {
    id: "hafs-text",
    version: "1.0.0",
    strategy: "single",
    variant: "scheherazade-new", // omit to use the pack default
  },
  ayah: { id: "ayah-quran-2", version: "1.0.0" },
},
```

Every variant in a text pack is at **zero missing** on the text packs it draws.
The build refuses to write a manifest with a gap; there is no unselectable
fallback. `hafs-text` is measured against the union of both Hafs packs (75
codepoints) and `warsh-text` against both Warsh packs (73 codepoints after the
V30 rebuild), because one face serves both editions. The opt-in packs are
measured against their own printed set: Qalun 81, Duri 83, Susi 91, Shubah 81,
Bazzi 86 codepoints.

An opt-in pack has no bundled manifest. `loadFont()` then fetches
`<base>/<fontPackId>/manifest.json` from `setDataBaseUrl` and the face file
beside it, so the same loader serves bundled and CDN riwayat.

## Web

`src/core/font-loader.ts`:

| Call | What it does |
| --- | --- |
| `loadFont(layout, page)` | Registers the layout's text face and, when present, the ayah face. `page` is kept for compatibility; a single face serves every page. |
| `loadBismillahFont(layout)` | No-op for single-face layouts; the text face already draws the bismillah. |
| `loadSurahNameFont()` | Loads the shared surah-name face from `src/data/shared/`. |
| `loadAyatMarkerFont(layout)` | Loads the layout's `fonts.ayah` face. |
| `getFontFileUrl(packId, variantId)` | Resolves the emitted URL from the generated static font map. |
| `loadFontPack(ref)` | Fetches and version-checks a pack manifest. |

The `@font-face` rule is injected into the document (or the component's shadow
root for the Web Component) from the pack manifest, with a family name per
variant. `registerFont` is module-level memoised, so navigating between pages
does not re-register anything.

## React Native

`src/core/font-loader.rn.ts` does the same through `expo-font`'s
`Font.loadAsync` and the generated `src/core/static/fonts.rn.ts` require map.
`src/view/rn/hooks/use-fonts.ts` loads, in order:

1. the text face (`loadFont(layout, page)`),
2. the bismillah face (`loadBismillahFont`, a no-op for single-face layouts),
3. the surah-name face,
4. the ayah-marker face when `layout.fonts.ayah` exists.

The hook exposes `{ ready, error }` and cancels a pending load when
`(layout, page)` changes before it resolves.

## Coverage gate

`scripts/build-font-packs.ts` reads each face's `cmap` directly from the SFNT
table directory (never the outlines) and compares it with every word codepoint
of the text packs the face serves. A single missing codepoint fails the build.
The rule and its history are in [font-compatibility.md](font-compatibility.md).

## Licences

The KFGQPC faces ship unmodified because their EULA forbids conversion,
subsetting and sale: no WOFF2 and no per-page faces. Amiri, Scheherazade New
and Noto Naskh Arabic are OFL-1.1 and ship with their licence texts beside
them. `ayah-quran-2` has no published licence; it is recorded as unverified in
[THIRD-PARTY-NOTICES.md](../../THIRD-PARTY-NOTICES.md).
