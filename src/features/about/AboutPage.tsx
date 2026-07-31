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
            The application code is MIT-licensed. All learning content currently in the app —
            kana, N5 kanji, vocabulary, grammar, reading, listening, and everyday lessons — is
            self-authored by the project contributors.
          </p>
          <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-xs">
            <strong>JLPT levels are unofficial estimates.</strong> The JLPT organizers have not
            published official vocabulary or kanji lists since 2010; any level grouping shown here
            is an unofficial estimate.
          </p>
          <p>
            Future reference datasets (JMdict, KANJIDIC2, KanjiVG, Tatoeba) are open-licensed under
            CC BY / CC BY-SA and will be credited here with their required attribution and
            share-alike terms when bundled.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Built with</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          React, React Router, Tailwind CSS, Radix UI, lucide-react, Dexie, Zustand, Zod, ts-fsrs,
          and vite-plugin-pwa — all open source. Pronunciation uses your browser's built-in
          text-to-speech.
        </CardContent>
      </Card>
    </div>
  )
}
