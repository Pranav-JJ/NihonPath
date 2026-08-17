import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

/** Licensing & attribution, surfaced in-app (mirrors ATTRIBUTION.md). */
export function AboutPage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">About &amp; Attribution</h1>
        <p className="text-sm text-muted-foreground">
          A free, offline-capable, static app for learning Japanese — no account, no tracking.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Content &amp; licensing</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 text-sm text-muted-foreground">
          <p>
            The application code is MIT-licensed. Kana, grammar, reading, listening, and everyday
            lessons are self-authored by the project contributors.
          </p>
          <p>
            <strong>Kanji</strong> data is derived from <strong>KANJIDIC2</strong> and{' '}
            <strong>vocabulary</strong> from <strong>JMdict</strong> — both © the Electronic
            Dictionary Research and Development Group, used under{' '}
            <strong>CC BY-SA 4.0</strong>. Example sentences come from the{' '}
            <strong>Tanaka Corpus</strong> (via Tatoeba) under <strong>CC BY 2.0 FR</strong>.
            Stroke-order diagrams use <strong>KanjiVG</strong> (© Ulrich Apel) under{' '}
            <strong>CC BY-SA 3.0</strong>. This derived data remains under its CC BY-SA / CC BY
            licenses (not MIT). Full details are in the project&apos;s ATTRIBUTION file.
          </p>
          <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-xs">
            <strong>JLPT levels are unofficial estimates.</strong> The JLPT organizers have not
            published official vocabulary or kanji lists since 2010; kanji/vocab levels here are
            estimated from Jōyō grade and corpus frequency.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Built with</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          React, React Router, Tailwind CSS, Radix UI, lucide-react, Dexie, Zustand, Zod, ts-fsrs,
          hanzi-writer, and vite-plugin-pwa — all open source. Text-to-speech uses your browser's
          built-in voices. Optional pronunciation practice runs OpenAI Whisper (MIT) on-device via
          transformers.js (Apache-2.0), and on-device Japanese→English translation uses Opus-MT
          (Helsinki-NLP, CC-BY 4.0) — <strong>your microphone audio and text are processed in the
          browser and never uploaded</strong>.
        </CardContent>
      </Card>
    </div>
  )
}
