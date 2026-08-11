import { useRef, useState } from 'react'
import { Download, Mic, Square } from 'lucide-react'
import { WhisperProvider } from '@/services/speech/whisper-provider'
import { MicRecorder } from '@/services/speech/recorder'
import { matchJapanese, type MatchResult } from '@/lib/text/match-japanese'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface Target {
  label: string
  mode: 'word' | 'sentence'
  forms: string[]
}

const TARGETS: Target[] = [
  { label: 'Word — 水 (みず, water)', mode: 'word', forms: ['水', 'みず', 'mizu'] },
  { label: 'Word — 学生 (がくせい, student)', mode: 'word', forms: ['学生', 'がくせい', 'gakusei'] },
  { label: 'Sentence — 今日はいい天気ですね', mode: 'sentence', forms: ['今日はいい天気ですね', 'きょうはいいてんきですね'] },
  { label: 'Sentence — わたしは学生です', mode: 'sentence', forms: ['わたしは学生です', 'わたしはがくせいです'] },
]

/**
 * SPIKE harness (hidden route #/speak-spike) to validate on-device Japanese ASR
 * accuracy + the match layer in a real browser before building the full feature.
 * Not linked in the nav.
 */
export function SpeakSpikePage() {
  const providerRef = useRef<WhisperProvider | null>(null)
  const recorderRef = useRef<MicRecorder | null>(null)
  const [status, setStatus] = useState('Model not loaded.')
  const [loaded, setLoaded] = useState(false)
  const [busy, setBusy] = useState(false)
  const [recording, setRecording] = useState(false)
  const [target, setTarget] = useState<Target>(TARGETS[0]!)
  const [result, setResult] = useState<MatchResult | null>(null)

  const enable = async () => {
    setBusy(true)
    setStatus('Loading model… (first time downloads ~40–75 MB, then cached)')
    try {
      const provider = new WhisperProvider({ modelId: 'Xenova/whisper-tiny' })
      await provider.load((p) => {
        setStatus(
          p.progress != null
            ? `${p.status} ${p.file ?? ''} ${Math.round((p.progress ?? 0))}%`
            : p.status,
        )
      })
      providerRef.current = provider
      setLoaded(true)
      setStatus('Model ready. Pick a target and record.')
    } catch (e) {
      setStatus(`Failed to load model: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setBusy(false)
    }
  }

  const toggleRecord = async () => {
    if (!providerRef.current) return
    if (!recording) {
      recorderRef.current = new MicRecorder()
      try {
        await recorderRef.current.start()
        setRecording(true)
        setResult(null)
        setStatus('Recording… read the target aloud, then press Stop.')
      } catch {
        setStatus('Microphone permission denied or unavailable.')
      }
      return
    }
    // stop + transcribe
    setRecording(false)
    setBusy(true)
    setStatus('Transcribing on-device…')
    try {
      const audio = await recorderRef.current!.stop()
      const heard = await providerRef.current.transcribe(audio)
      const r = matchJapanese(heard, target.forms, { mode: target.mode })
      setResult(r)
      setStatus('Done.')
    } catch (e) {
      setStatus(`Error: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <header>
        <h1 className="text-2xl font-bold">Pronunciation spike</h1>
        <p className="text-sm text-muted-foreground">
          On-device Whisper-tiny · audio never leaves your device · not linked in the app.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">1. Enable (opt-in model download)</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <Button onClick={enable} disabled={loaded || busy}>
            <Download /> {loaded ? 'Model loaded' : 'Enable & load model'}
          </Button>
          <p className="text-xs text-muted-foreground">{status}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">2. Read this aloud</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <select
            className="rounded-md border bg-background px-2 py-1 text-sm"
            value={target.label}
            onChange={(e) => {
              setTarget(TARGETS.find((t) => t.label === e.target.value)!)
              setResult(null)
            }}
          >
            {TARGETS.map((t) => (
              <option key={t.label} value={t.label}>
                {t.label}
              </option>
            ))}
          </select>
          <p className="font-jp text-3xl">{target.forms[0]}</p>
          <Button onClick={toggleRecord} disabled={!loaded || busy} variant={recording ? 'destructive' : 'default'}>
            {recording ? <Square /> : <Mic />} {recording ? 'Stop & check' : 'Record'}
          </Button>
        </CardContent>
      </Card>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Result</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-1 text-sm">
            <p className={result.match ? 'text-emerald-600' : 'text-destructive'}>
              {result.match ? '✓ Match' : '✗ No match'} (score {result.score.toFixed(2)})
            </p>
            <p>
              Heard: <span className="font-jp">{result.heard || '(nothing)'}</span>
            </p>
            <p className="text-muted-foreground">Closest target: <span className="font-jp">{result.best}</span></p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
