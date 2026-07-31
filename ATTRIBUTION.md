# Attribution & Licensing

## Application code

© 2026 Japanese Learning Hub contributors — released under the **MIT License** (see `LICENSE`).

## Learning content

All learning content currently bundled in this app is **self-authored** by the project
contributors and released under the MIT License along with the code:

- Hiragana & katakana datasets (factual syllabary data)
- N5 kanji, vocabulary, and grammar seed sets
- Reading passages, listening dialogues, and "Everyday Japanese" lessons

> **JLPT levels are unofficial estimates.** The JLPT organizers (JF & JEES) have not published
> official vocabulary or kanji lists since 2010. Any level grouping shown in this app is an
> unofficial estimate and is labelled as such in the UI.

## Open datasets (planned — not yet bundled)

When the larger reference datasets are imported via the content pipeline (`scripts/content/`),
they must retain the following attributions and license obligations. They are **not shipped yet**:

| Dataset | Content | License | Obligation |
| --- | --- | --- | --- |
| JMdict / JMnedict (EDRDG) | JP–EN dictionary | CC BY-SA 4.0 | Attribution + ShareAlike; keep isolated, do not relicense |
| KANJIDIC2 (EDRDG) | Kanji data | CC BY-SA 4.0 | Attribution + ShareAlike |
| KanjiVG | Stroke-order SVGs | CC BY-SA 3.0 | Attribution + ShareAlike |
| Tatoeba | Example sentences | CC BY 2.0 FR (some CC0) | Attribution; filter to CC-BY/CC0 during build |

EDRDG materials are used under the [EDRDG License](https://www.edrdg.org/edrdg/licence.html).
These will be kept under `content/vendor/` with per-source license files and surfaced on the
in-app **About** page.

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
