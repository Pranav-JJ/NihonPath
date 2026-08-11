import { useRef, useState } from 'react'
import { Download, Mic, Square } from 'lucide-react'
import { WhisperProvider, type WhisperOptions } from '@/services/speech/whisper-provider'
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

const MODELS = ['Xenova/whisper-tiny', 'Xenova/whisper-base', 'onnx-community/whisper-base']
const DEVICES = ['auto', 'wasm', 'webgpu'] as const
const DTYPES = ['default', 'fp32', 'fp16', 'q8', 'q4'] as const

/** RMS/peak instantly reveal whether real audio was captured (silence ⇒ Whisper hallucinates). */
function analyze(a: Float32Array) {
  let sumSq = 0
  let peak = 0
  for (let i = 0; i < a.length; i++) {
    sumSq += a[i]! * a[i]!
    const abs = Math.abs(a[i]!)
    if (abs > peak) peak = abs
  }
  return {
    seconds: a.length / 16000,
    rms: a.length ? Math.sqrt(sumSq / a.length) : 0,
    peak,
    samples: a.length,
  }
}

/**
 * SPIKE / diagnostic harness (hidden route #/speak-spike) to find a working
 * on-device Japanese ASR config. Not linked in the nav.
 */
export function SpeakSpikePage() {
  const providerRef = useRef<WhisperProvider | null>(null)
  const recorderRef = useRef<MicRecorder | null>(null)

  const [model, setModel] = useState(MODELS[0]!)
  const [device, setDevice] = useState<(typeof DEVICES)[number]>('auto')
  const [dtype, setDtype] = useState<(typeof DTYPES)[number]>('default')

  const [status, setStatus] = useState('Model not loaded.')
  const [loaded, setLoaded] = useState(false)
  const [busy, setBusy] = useState(false)
  const [recording, setRecording] = useState(false)
  const [target, setTarget] = useState<Target>(TARGETS[0]!)
  const [result, setResult] = useState<MatchResult | null>(null)
  const [diag, setDiag] = useState<string>('')

  const enable = async () => {
    setBusy(true)
    setLoaded(false)
    setStatus('Loading model… (first time downloads the model, then it is cached)')
    const opts: WhisperOptions = { modelId: model }
    if (device !== 'auto') opts.device = device
    if (dtype !== 'default') opts.dtype = dtype
    const t0 = performance.now()
    try {
      const provider = new WhisperProvider(opts)
      await provider.load((p) => {
        setStatus(p.progress != null ? `${p.status} ${p.file ?? ''} ${Math.round(p.progress)}%` : p.status)
      })
      providerRef.current = provider
      setLoaded(true)
      setStatus(`Model ready in ${Math.round(performance.now() - t0)} ms. Record when ready.`)
    } catch (e) {
      setStatus(`Failed to load: ${e instanceof Error ? e.message : String(e)}`)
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
        setDiag('')
        setStatus('Recording… read the target aloud, then press Stop.')
      } catch {
        setStatus('Microphone permission denied or unavailable.')
      }
      return
    }
    setRecording(false)
    setBusy(true)
    setStatus('Transcribing on-device…')
    try {
      const audio = await recorderRef.current!.stop()
      const a = analyze(audio)
      const t0 = performance.now()
      const heard = await providerRef.current.transcribe(audio)
      const ms = Math.round(performance.now() - t0)
      setResult(matchJapanese(heard, target.forms, { mode: target.mode }))
      setDiag(
        `audio ${a.seconds.toFixed(1)}s · ${a.samples} samples · RMS ${a.rms.toFixed(4)} · peak ${a.peak.toFixed(3)} · inference ${ms} ms`,
      )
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
        <h1 className="text-2xl font-bold">Pronunciation spike (diagnostic)</h1>
        <p className="text-sm text-muted-foreground">
          On-device Whisper · audio never leaves your device · not linked in the app. Try
          combinations to find one that transcribes Japanese correctly.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">1. Config &amp; load</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <label className="flex items-center justify-between gap-2 text-sm">
            Model
            <select className="rounded-md border bg-background px-2 py-1" value={model} onChange={(e) => setModel(e.target.value)}>
              {MODELS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center justify-between gap-2 text-sm">
            Device
            <select className="rounded-md border bg-background px-2 py-1" value={device} onChange={(e) => setDevice(e.target.value as typeof device)}>
              {DEVICES.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center justify-between gap-2 text-sm">
            Precision (dtype)
            <select className="rounded-md border bg-background px-2 py-1" value={dtype} onChange={(e) => setDtype(e.target.value as typeof dtype)}>
              {DTYPES.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
          <Button onClick={enable} disabled={busy}>
            <Download /> {loaded ? 'Reload with this config' : 'Enable & load model'}
          </Button>
          <p className="text-xs text-muted-foreground">
            Suggested first try: <strong>device wasm, precision default</strong> (slow but correct).
            Then try <strong>webgpu + fp16</strong> for speed.
          </p>
          <p className="text-xs text-muted-foreground">{status}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">2. Read aloud</CardTitle>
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

      {(result || diag) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Result</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-1 text-sm">
            {result && (
              <>
                <p className={result.match ? 'text-emerald-600' : 'text-destructive'}>
                  {result.match ? '✓ Match' : '✗ No match'} (score {result.score.toFixed(2)})
                </p>
                <p className="break-words">
                  Heard: <span className="font-jp">{result.heard || '(nothing)'}</span>
                </p>
              </>
            )}
            {diag && <p className="text-xs text-muted-foreground">{diag}</p>}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
