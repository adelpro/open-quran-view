# Open Quran View Documentation

Offline-first, multi-riwaya, multi-platform Quran Mushaf rendering library for
React, Web Component, and React Native — nine King Fahd editions, content-pinned
data packs, per-letter ahkam, and memorisation masking. No API, no credentials.

For the project pitch, hero, screenshots, quick start and the nine-riwaya
overview, start at the [README](../README.md).

## Documentation map

| Document | What it answers |
| --- | --- |
| [Docs hub](index.md) (this page) | Map of all documentation, repository data paths and the 0.8.0 migration table |
| [Data sources](data-sources.md) | Generated per-pack sources, versions, licenses, repository paths, primary links and SHA-256 pins |
| [Views API](api/views.md) | Every prop, attribute, event, type definition and rendering layer for React, Web Component and React Native |
| [Core API](api/core.md) | Every `open-quran-view/core` export: layouts, fonts, loaders, packs, sizing, lookup, matching, ahkam and `ahkam.json` |
| [Data structure](architecture/data-structure.md) | Page chunks, word elements, line records, coordinate mapping and metadata formats |
| [Package layout](architecture/package-layout.md) | Layout registry, pack delivery and how to add a layout |
| [Multi-riwaya](architecture/multi-riwaya.md) | The nine King Fahd editions, ayah spaces, fonts and packaging |
| [Warsh V30](architecture/warsh-v30.md) | Rebuilt Warsh 3.0 text, ahkam re-projection and the two-ayah fix |
| [Static assets](architecture/static-assets.md) | Generated font and data URL modules and the CDN base URL loader |
| [Project journey](architecture/open-quran-view-journey.md) | From idea to production: design decisions and history |
| [Simple guide](guides/simple-guide.md) | Minimal integration walkthrough |
| [Advanced guide](guides/advanced-guide.md) | Mubin showcase patterns: word audio sync, tafseer popups, responsive layouts |
| [Ahkam and layers](guides/ahkam-and-layers.md) | Ahkam ranges, per-letter runs, highlights, ornaments and numbering |
| [Mushaf comparison](guides/mushaf-comparison.md) | Choosing between the nine layouts |
| [Responsive sizing](guides/responsive-sizing.md) | Ratio, fit and container sizing rules |
| [Font loading](guides/font-loading.md) | Font loading strategy for web and React Native |
| [Font compatibility](guides/font-compatibility.md) | Coverage measurements and dropped faces |
| [Data generation](guides/data-generation.md) | Build scripts and the data pipeline |
| [Data provenance](guides/data-provenance.md) | Upstream pins, hashes and how to verify a checkout |

Project-wide references: [THIRD-PARTY-NOTICES](../THIRD-PARTY-NOTICES.md) for
licensing and upstream terms, [CHANGELOG](../CHANGELOG.md) for release history.

## Repository data

| Data | Path |
| --- | --- |
| Text packs | [`src/data/packs/text/`](../src/data/packs/text/) |
| Font packs | [`src/data/packs/fonts/`](../src/data/packs/fonts/) |
| Metadata | [`src/data/metadata/`](../src/data/metadata/) |
| Shared surah-name faces | [`src/data/shared/`](../src/data/shared/) |
| Ornaments | [`src/data/assets/`](../src/data/assets/) |

## Breaking change in 0.8.0

The Quran Foundation layouts and their QCF page fonts are gone. Consumers
pinning a removed id must move to one of the bundled ids:

| Removed | Replacement |
| --- | --- |
| `hafs-v2`, `hafs-v4` | `hafs-madani-unicode` (printed page) or `hafs-tanzil-unicode` (Tanzil text + ahkam) |
| `hafs-unicode` | `hafs-tanzil-unicode` |
| `hafs-uthmani`, `hafs-uthmani-604` | `hafs-tanzil-unicode` |
| `hafs-madani-604-unicode` | `hafs-madani-unicode` or `hafs-tanzil-unicode` |
| `warsh-azraq-unicode` | `warsh-azraq-qud-unicode` (ahkam) or `warsh-azraq-madani-unicode` (print) |

`requireLayout` throws `Unknown mushaf layout` with the known ids, and
[CHANGELOG.md](../CHANGELOG.md) records the full note.
