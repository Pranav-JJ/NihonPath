import { useRef, useState } from 'react'
import { ArrowRight, Copy, Mic, ShieldCheck, Square } from 'lucide-react'
import { getTranslator, TRANSLATION_MODEL_MB } from '@/services/translate/translation-provider'
import { getSpeechProvider } from '@/services/speech/speech-model'
import { MicRecorder } from '@/services/speech/recorder'
import { useSettingsStore } from '@/stores/settings-store'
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
  const speech = useSettingsStore((s) => s.speech)
  const [recording, setRecording] = useState(false)
  const [asrMsg, setAsrMsg] = useState('')
  const recRef = useRef<MicRecorder | null>(null)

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

  const runTranslate = async (ja: string) => {
    const t = ja.trim()
    if (!t || busy) return
    setBusy(true)
    try {
      const en = await providerRef.current.translate(t)
      setHistory((h) => [{ ja: t, en }, ...h].slice(0, 20))
    } catch (e) {
      setHistory((h) => [{ ja: t, en: `(error: ${e instanceof Error ? e.message : String(e)})` }, ...h])
    } finally {
      setBusy(false)
    }
  }

  // Speak Japanese → on-device Whisper transcript → auto-translate.
  const speakToTranslate = async () => {
    if (recording) {
      recRef.current?.stop()
      return
    }
    const asr = getSpeechProvider(speech)
    try {
      if (!asr.isLoaded()) {
        setAsrMsg('Loading speech model (one time)…')
        await asr.load((p) =>
          setAsrMsg(p.progress != null ? `${p.status} ${Math.round(p.progress)}%` : p.status),
        )
      }
      const rec = new MicRecorder()
      recRef.current = rec
      setRecording(true)
      setAsrMsg('Listening… speak Japanese, it auto-stops on silence.')
      const audio = await rec.record({ maxMs: 15000 })
      setRecording(false)
      setAsrMsg('Transcribing on-device…')
      const ja = await asr.transcribe(audio)
      setInput(ja)
      setAsrMsg('')
      await runTranslate(ja)
    } catch (e) {
      setRecording(false)
      setAsrMsg(`Speech error: ${e instanceof Error ? e.message : String(e)}`)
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
            <div className="flex flex-wrap items-center gap-2">
              <Button onClick={() => void runTranslate(input)} disabled={busy || !input.trim()}>
                {busy ? 'Translating…' : 'Translate'} <ArrowRight />
              </Button>
              <Button
                variant={recording ? 'destructive' : 'outline'}
                onClick={() => void speakToTranslate()}
                disabled={busy && !recording}
              >
                {recording ? <Square /> : <Mic />} {recording ? 'Stop' : 'Speak'}
              </Button>
              <SpeakButton text={input} size="icon" variant="outline" label="Hear input" />
            </div>
            {asrMsg && <p className="text-xs text-muted-foreground">{asrMsg}</p>}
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
