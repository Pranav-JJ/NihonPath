# Attribution & Licensing

## Application code

© 2026 Japanese Learning Hub contributors — released under the **MIT License** (see `LICENSE`).

## Learning content

Self-authored by the project contributors and released under the MIT License with the code:

- Hiragana & katakana datasets (factual syllabary data)
- N5 grammar points
- Reading passages, listening dialogues, and "Everyday Japanese" lessons

> **JLPT levels are unofficial estimates.** The JLPT organizers (JF & JEES) have not published
> official vocabulary or kanji lists since 2010. Kanji and vocabulary levels shown here are
> derived from Jōyō grade / corpus frequency and are labelled as unofficial estimates in the UI.

## Bundled open datasets

The kanji and vocabulary data are **derived from the following open datasets** and are therefore
distributed under their licenses (NOT the MIT license that covers the app code). The generated
shards live in `public/data/kanji/` and `public/data/vocab/`; raw sources are kept out of the
repo under `content/vendor/*/raw/`.

| Dataset | Used for | License | Obligation |
| --- | --- | --- | --- |
| **KANJIDIC2** (EDRDG) | Kanji meanings, readings, stroke counts, grades | **CC BY-SA 4.0** | Attribution + ShareAlike — derived kanji data stays CC BY-SA 4.0 |
| **JMdict** (EDRDG) | Vocabulary terms, readings, meanings, POS | **CC BY-SA 4.0** | Attribution + ShareAlike — derived vocab data stays CC BY-SA 4.0 |
| **Tanaka Corpus** (via Tatoeba / EDRDG) | Example sentences on vocab words | **CC BY 2.0 FR** | Attribution |
| **KanjiVG** (© Ulrich Apel / the KanjiVG project) | Stroke-order data for kana & kanji (`public/data/strokes/`) | **CC BY-SA 3.0** | Attribution + ShareAlike |

EDRDG materials are used under the [EDRDG License](https://www.edrdg.org/edrdg/licence.html).
KANJIDIC2 and JMdict are the property of the [Electronic Dictionary Research and Development
Group](https://www.edrdg.org/), used in conformance with their licence. Example sentences are
from the Tanaka Corpus as distributed with the Tatoeba Project.

> **ShareAlike note:** because the bundled kanji/vocab data is CC BY-SA 4.0, that *data* (not the
> app code) must remain under CC BY-SA 4.0 in any redistribution. Keep it isolated from
> MIT-licensed authored content.

_Not bundled:_ JMnedict (names) and KanjiVG (stroke-order SVGs) are not currently included.

## Third-party libraries

Built with open-source software, including:

- **React**, **React Router**, **Dexie**, **Zustand**, **Zod**, **clsx**, **tailwind-merge** — MIT
- **Tailwind CSS**, **vite-plugin-pwa**, **Vite** — MIT
- **Radix UI** primitives — MIT
- **lucide-react** icons — ISC
- **ts-fsrs** (spaced-repetition scheduler) — MIT

## Security note

Dependency audit findings are limited to **build-time** tooling (Vite, esbuild, Vitest,
workbox-build) which is never shipped to users. The one runtime dependency flagged, React Router,
has advisories that do not apply to this app's usage (hash-based routing, no SSR hydration, and
only static internal navigation targets); a future upgrade to React Router v7 is tracked.
