# Japanese Learning Hub

A free, **static-only**, offline-capable web app to learn Japanese from Hiragana through JLPT N1.
Runs entirely in the browser — no backend, no accounts, no runtime secrets — and deploys to GitHub Pages.

## Tech stack

- **Vite + React + TypeScript** (strict)
- **Tailwind CSS** + **shadcn/ui** (added in a later milestone)
- **React Router** (hash mode — GitHub Pages safe deep links)
- **Dexie / IndexedDB** for progress, **localStorage** for lightweight settings
- **ts-fsrs** spaced-repetition engine (unified review system)
- **PWA** for offline support
- **Web Speech API** TTS for pronunciation (MVP audio)

## Getting started

```bash
npm install
npm run dev        # local dev server
npm run build      # type-check + production build to /dist
npm run preview    # preview the production build
```

## Deployment

Pushing to `main` triggers `.github/workflows/deploy.yml`, which builds and publishes `/dist` to
GitHub Pages. The site is served from `/japanese-learning-hub/` (see `base` in `vite.config.ts`) —
this must match the repository name.

## Content & licensing

App code is **MIT** licensed. Learning content is either self-authored or derived from
open-licensed datasets (JMdict, KANJIDIC2, KanjiVG, Tatoeba) under CC BY / CC BY-SA, kept isolated
with required attribution. JLPT level groupings are **unofficial estimates** — the JLPT organizers
do not publish official lists. See the in-app Attribution page (added in a later milestone).
