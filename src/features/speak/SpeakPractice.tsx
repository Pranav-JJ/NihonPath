import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Mic, ShieldCheck, SkipForward, Square } from 'lucide-react'
import type { Rating, StudyItemType } from '@/schemas'
import { reviewService } from '@/lib/srs'
import { useSession } from '@/features/review/use-session'
import { useSettingsStore } from '@/stores/settings-store'
import { shuffle } from '@/lib/utils'
import { getSpeechProvider, MODEL_SIZE_MB } from '@/services/speech/speech-model'
import { MicRecorder } from '@/services/speech/recorder'
import { matchJapanese, type MatchResult } from '@/lib/text/match-japanese'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { SpeakButton } from '@/components/japanese/SpeakButton'

export interface SpeakItem {
  id: string
  /** What the learner reads aloud (e.g. the word or sentence). */
  prompt: string
  /** Secondary hint (meaning / reading). */
  sub?: string
  /** Acceptable spoken forms (surface, reading, romaji). */
  forms: string[]
}

const SESSION_SIZES = [5, 10, 20] as const

function ratingFor(result: MatchResult | null): Rating {
  if (!result || !result.match) return 'again'
  return result.score >= 0.9 ? 'good' : 'hard'
}

interface SpeakPracticeProps {
  items: SpeakItem[]
  /** SRS category; omit for practice that shouldn't schedule reviews (e.g. reading). */
  type?: StudyItemType
  mode: 'word' | 'sentence'
  onExit: () => void
}

export function SpeakPractice({ items, type, mode, onExit }: SpeakPracticeProps) {
  const speech = useSettingsStore((s) => s.speech)
  const setSpeech = useSettingsStore((s) => s.setSpeech)
  const provider = getSpeechProvider(speech)

  const [ready, setReady] = useState(provider.isLoaded())
  const [loading, setLoading] = useState(false)
  const [loadMsg, setLoadMsg] = useState('')
  const [session, setSession] = useState<SpeakItem[] | null>(null)

  const enable = async () => {
    setLoading(true)
    setSpeech({ enabled: true })
    setLoadMsg('Downloading the model (one time), then it runs offline…')
    try {
      await provider.load((p) =>
        setLoadMsg(p.progress != null ? `${p.status} ${Math.round(p.progress)}%` : p.status),
      )
      setReady(true)
    } catch (e) {
      setLoadMsg(`Failed to load model: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setLoading(false)
    }
  }

  if (!ready) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-8 text-center">
          <ShieldCheck className="h-8 w-8 text-emerald-500" />
          <p className="text-sm font-medium">Pronunciation practice is private &amp; on-device</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            Your microphone audio is transcribed entirely in your browser and never uploaded.
            Enabling downloads a speech model (~{MODEL_SIZE_MB[speech.model]} MB) once; after that it
            works offline.
          </p>
          <Button onClick={enable} disabled={loading}>
            {loading ? 'Loading…' : 'Enable pronunciation practice'}
          </Button>
          {loadMsg && <p className="text-xs text-muted-foreground">{loadMsg}</p>}
        </CardContent>
      </Card>
    )
  }

  if (!session) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-8 text-center">
          <p className="text-sm text-muted-foreground">
            Read each prompt aloud; we check what you said on-device. Tap 🔊 to hear it first.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {SESSION_SIZES.filter((n) => n <= items.length).map((n) => (
              <Button key={n} onClick={() => setSession(shuffle(items).slice(0, n))}>
                {n} prompts
              </Button>
            ))}
            <Button variant="outline" onClick={() => setSession(shuffle(items))}>
              All {items.length}
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <SpeakRunner
      items={session}
      provider={provider}
      type={type}
      mode={mode}
      onRestart={() => setSession(null)}
      onExit={onExit}
    />
  )
}

function SpeakRunner({
  items,
  provider,
  type,
  mode,
  onRestart,
  onExit,
}: {
  items: SpeakItem[]
  provider: ReturnType<typeof getSpeechProvider>
  type?: StudyItemType
  mode: 'word' | 'sentence'
  onRestart: () => void
  onExit: () => void
}) {
  const dailyGoal = useSettingsStore((s) => s.dailyGoal)
  // Sentences take longer to read aloud than single words.
  const maxMs = mode === 'sentence' ? 15000 : 8000
  const { current, index, total, done, summary, submit } = useSession(items, {
    getKey: (it) => it.id,
    onGrade: async (it, rating) => {
      if (!type) return
      const card = await reviewService.ensureCard(type, it.id)
      await reviewService.gradeCard(card, rating, dailyGoal)
    },
  })
  const [phase, setPhase] = useState<'idle' | 'recording' | 'thinking'>('idle')
  const [result, setResult] = useState<MatchResult | null>(null)
  const recRef = useRef<MicRecorder | null>(null)

  useEffect(() => {
    setResult(null)
    setPhase('idle')
  }, [current?.id])

  if (done || !current) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
          <p className="text-lg font-semibold">Session complete 🎉</p>
          <p className="text-4xl font-bold">
            {summary.correct}/{summary.total}
          </p>
          <p className="text-sm text-muted-foreground">read correctly</p>
          <div className="flex gap-2">
            <Button onClick={onRestart}>New session</Button>
            <Button variant="outline" onClick={onExit}>
              Done
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  const record = async () => {
    if (phase === 'recording') {
      recRef.current?.stop()
      return
    }
    const rec = new MicRecorder()
    recRef.current = rec
    setResult(null)
    setPhase('recording')
    try {
      const audio = await rec.record({ maxMs })
      setPhase('thinking')
      const heard = await provider.transcribe(audio)
      setResult(matchJapanese(heard, current.forms, { mode }))
    } catch {
      setResult({ match: false, score: 0, heard: '(mic error)', best: current.forms[0] ?? '' })
    } finally {
      setPhase('idle')
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col gap-5">
      <div>
        <div className="mb-1 flex justify-between text-xs text-muted-foreground">
          <span>
            {index + 1} / {total}
          </span>
          <button type="button" className="underline" onClick={onExit}>
            Exit
          </button>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div className="h-full bg-primary transition-all" style={{ width: `${(index / total) * 100}%` }} />
        </div>
      </div>

      <Card>
        <CardContent className="flex flex-col items-center gap-2 py-8 text-center">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Read aloud</p>
          <p className="font-jp text-4xl font-bold">{current.prompt}</p>
          {current.sub && <p className="text-sm text-muted-foreground">{current.sub}</p>}
          <SpeakButton text={current.prompt} size="sm" variant="ghost" label="Hear it" />
        </CardContent>
      </Card>

      <Button size="lg" onClick={record} variant={phase === 'recording' ? 'destructive' : 'default'} disabled={phase === 'thinking'}>
        {phase === 'recording' ? <Square /> : <Mic />}
        {phase === 'recording' ? 'Listening… (tap to stop)' : phase === 'thinking' ? 'Checking…' : 'Record'}
      </Button>

      {result && (
        <div className="flex flex-col items-center gap-2 text-center">
          <p className={result.match ? 'font-medium text-emerald-600' : 'font-medium text-destructive'}>
            {result.match ? '✓ Sounds right!' : '✗ Not quite'}
          </p>
          <p className="text-sm text-muted-foreground">
            Heard: <span className="font-jp">{result.heard || '(nothing)'}</span>
          </p>
          <Button onClick={() => void submit(ratingFor(result), result.match)}>
            {index + 1 === total ? 'Finish' : 'Next'} <ArrowRight />
          </Button>
        </div>
      )}

      {!result && phase === 'idle' && (
        <div className="flex justify-center">
          <Button variant="ghost" size="sm" onClick={() => void submit('again', false)}>
            <SkipForward /> Skip
          </Button>
        </div>
      )}
    </div>
  )
}
