import { useRef, useState } from 'react'
import { ArrowRight, Copy, ShieldCheck } from 'lucide-react'
import { getTranslator, TRANSLATION_MODEL_MB } from '@/services/translate/translation-provider'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { SpeakButton } from '@/components/japanese/SpeakButton'

interface Entry {
  ja: string
  en: string
}

export function TranslatePage() {
  const providerRef = useRef(getTranslator())
  const [ready, setReady] = useState(providerRef.current.isLoaded())
  const [loading, setLoading] = useState(false)
  const [loadMsg, setLoadMsg] = useState('')
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [history, setHistory] = useState<Entry[]>([])

  const enable = async () => {
    setLoading(true)
    setLoadMsg('Downloading the translation model (one time), then it works offline…')
    try {
      await providerRef.current.load((p) =>
        setLoadMsg(p.progress != null ? `${p.status} ${Math.round(p.progress)}%` : p.status),
      )
      setReady(true)
    } catch (e) {
      setLoadMsg(`Failed to load model: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setLoading(false)
    }
  }

  const translate = async () => {
    const ja = input.trim()
    if (!ja || busy) return
    setBusy(true)
    try {
      const en = await providerRef.current.translate(ja)
      setHistory((h) => [{ ja, en }, ...h].slice(0, 20))
    } catch (e) {
      setHistory((h) => [{ ja, en: `(error: ${e instanceof Error ? e.message : String(e)})` }, ...h])
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">
          Translate <span className="font-jp text-muted-foreground">翻訳</span>
        </h1>
        <p className="text-sm text-muted-foreground">
          Japanese → English, entirely on your device.
        </p>
      </header>

      {!ready ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-8 text-center">
            <ShieldCheck className="h-8 w-8 text-emerald-500" />
            <p className="text-sm font-medium">Private &amp; on-device translation</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Your text is translated in your browser and never uploaded. Enabling downloads a
              model (~{TRANSLATION_MODEL_MB} MB) once; after that it works offline.
            </p>
            <Button onClick={enable} disabled={loading}>
              {loading ? 'Loading…' : 'Enable translation'}
            </Button>
            {loadMsg && <p className="text-xs text-muted-foreground">{loadMsg}</p>}
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <textarea
              className="min-h-24 w-full rounded-md border bg-background p-3 font-jp text-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              placeholder="日本語を入力… (type Japanese)"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <div className="flex items-center gap-2">
              <Button onClick={translate} disabled={busy || !input.trim()}>
                {busy ? 'Translating…' : 'Translate'} <ArrowRight />
              </Button>
              <SpeakButton text={input} size="icon" variant="outline" />
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {history.map((e, i) => (
              <Card key={i}>
                <CardContent className="flex flex-col gap-1 p-4">
                  <p className="font-jp text-base">{e.ja}</p>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-lg font-medium">{e.en}</p>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Copy translation"
                      onClick={() => void navigator.clipboard?.writeText(e.en)}
                    >
                      <Copy />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
