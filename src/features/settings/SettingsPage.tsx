import { useRef, useState } from 'react'
import { Download, Play, RotateCcw, Upload } from 'lucide-react'
import type { Theme } from '@/schemas'
import { useTheme } from '@/app/theme-provider'
import { useSettingsStore } from '@/stores/settings-store'
import { useTts } from '@/services/providers/use-tts'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { exportUserData, importUserData, resetAllData } from './backup'

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <div>
        <p className="text-sm font-medium">{label}</p>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </div>
  )
}

function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function SettingsPage() {
  const { theme, setTheme } = useTheme()
  const settings = useSettingsStore()
  const { voices, canSpeak, speak } = useTts()
  const fileRef = useRef<HTMLInputElement>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const onImportFile = async (file: File) => {
    try {
      const text = await file.text()
      await importUserData(JSON.parse(text))
      setMessage('Backup imported. Reloading…')
      setTimeout(() => window.location.reload(), 800)
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Import failed.')
    }
  }

  const onReset = async () => {
    if (!confirmReset) {
      setConfirmReset(true)
      return
    }
    await resetAllData()
    window.location.reload()
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">
          Settings <span className="font-jp text-muted-foreground">設定</span>
        </h1>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Appearance &amp; display</CardTitle>
        </CardHeader>
        <CardContent className="divide-y">
          <Row label="Theme">
            <select
              className="rounded-md border bg-background px-2 py-1 text-sm"
              value={theme}
              onChange={(e) => setTheme(e.target.value as Theme)}
            >
              <option value="system">System</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </Row>
          <Row label="Show romaji" hint="Display romanized readings where available">
            <input
              type="checkbox"
              className="h-5 w-5"
              checked={settings.showRomaji}
              onChange={(e) => settings.setShowRomaji(e.target.checked)}
            />
          </Row>
          <Row label="Show furigana" hint="Reading hints above kanji in reading passages">
            <input
              type="checkbox"
              className="h-5 w-5"
              checked={settings.showFurigana}
              onChange={(e) => settings.setShowFurigana(e.target.checked)}
            />
          </Row>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Audio (text-to-speech)</CardTitle>
        </CardHeader>
        <CardContent className="divide-y">
          <Row label="Enable pronunciation">
            <input
              type="checkbox"
              className="h-5 w-5"
              checked={settings.tts.enabled}
              onChange={(e) => settings.setTts({ enabled: e.target.checked })}
            />
          </Row>
          <Row label="Voice" hint={canSpeak ? undefined : 'No Japanese voice detected on this device'}>
            <select
              className="max-w-[12rem] rounded-md border bg-background px-2 py-1 text-sm"
              value={settings.tts.voiceURI ?? ''}
              onChange={(e) => settings.setTts({ voiceURI: e.target.value || null })}
              disabled={voices.length === 0}
            >
              <option value="">Auto</option>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name}
                </option>
              ))}
            </select>
          </Row>
          <Row label={`Speed (${settings.tts.rate.toFixed(1)}×)`}>
            <input
              type="range"
              min={0.5}
              max={2}
              step={0.1}
              value={settings.tts.rate}
              onChange={(e) => settings.setTts({ rate: Number(e.target.value) })}
            />
          </Row>
          <Row label={`Pitch (${settings.tts.pitch.toFixed(1)})`}>
            <input
              type="range"
              min={0}
              max={2}
              step={0.1}
              value={settings.tts.pitch}
              onChange={(e) => settings.setTts({ pitch: Number(e.target.value) })}
            />
          </Row>
          <Row label="Test voice">
            <Button size="sm" variant="outline" disabled={!canSpeak} onClick={() => speak('こんにちは')}>
              <Play /> こんにちは
            </Button>
          </Row>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Handwriting</CardTitle>
        </CardHeader>
        <CardContent className="divide-y">
          <Row label="Show outline guide" hint="Faint character to trace while writing">
            <input
              type="checkbox"
              className="h-5 w-5"
              checked={settings.handwriting.showOutline}
              onChange={(e) => settings.setHandwriting({ showOutline: e.target.checked })}
            />
          </Row>
          <Row
            label={`Leniency (${settings.handwriting.leniency.toFixed(1)})`}
            hint="Higher = more forgiving stroke checking"
          >
            <input
              type="range"
              min={0.5}
              max={3}
              step={0.1}
              value={settings.handwriting.leniency}
              onChange={(e) => settings.setHandwriting({ leniency: Number(e.target.value) })}
            />
          </Row>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Pronunciation (speech)</CardTitle>
        </CardHeader>
        <CardContent className="divide-y">
          <Row
            label="Enable"
            hint="On-device only — audio is never uploaded. Downloads a model on first use."
          >
            <input
              type="checkbox"
              className="h-5 w-5"
              checked={settings.speech.enabled}
              onChange={(e) => settings.setSpeech({ enabled: e.target.checked })}
            />
          </Row>
          <Row label="Model" hint="tiny = faster & smaller · base = more accurate & larger">
            <select
              className="rounded-md border bg-background px-2 py-1 text-sm"
              value={settings.speech.model}
              onChange={(e) => settings.setSpeech({ model: e.target.value as 'tiny' | 'base' })}
            >
              <option value="tiny">Whisper tiny</option>
              <option value="base">Whisper base</option>
            </select>
          </Row>
          <Row label="Device" hint="auto uses WebGPU when available, else WASM">
            <select
              className="rounded-md border bg-background px-2 py-1 text-sm"
              value={settings.speech.device}
              onChange={(e) =>
                settings.setSpeech({ device: e.target.value as 'auto' | 'webgpu' | 'wasm' })
              }
            >
              <option value="auto">Auto</option>
              <option value="webgpu">WebGPU</option>
              <option value="wasm">WASM</option>
            </select>
          </Row>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Study goals</CardTitle>
        </CardHeader>
        <CardContent className="divide-y">
          <Row label="Daily goal" hint="Cards to study per day">
            <input
              type="number"
              min={1}
              className="w-20 rounded-md border bg-background px-2 py-1 text-sm"
              value={settings.dailyGoal}
              onChange={(e) => settings.setDailyGoal(Math.max(1, Number(e.target.value) || 1))}
            />
          </Row>
          <Row label="Reviews per session" hint="Max cards in one review sitting">
            <input
              type="number"
              min={1}
              className="w-20 rounded-md border bg-background px-2 py-1 text-sm"
              value={settings.reviewsPerSession}
              onChange={(e) => settings.setReviewsPerSession(Math.max(1, Number(e.target.value) || 1))}
            />
          </Row>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Your data</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <p className="text-xs text-muted-foreground">
            All progress is stored only in this browser. Export a backup to keep it safe or move it
            to another device.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={async () => downloadJson('jlh-backup.json', await exportUserData())}
            >
              <Download /> Export backup
            </Button>
            <Button variant="outline" onClick={() => fileRef.current?.click()}>
              <Upload /> Import backup
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) void onImportFile(file)
                e.target.value = ''
              }}
            />
            <Button variant="destructive" onClick={onReset}>
              <RotateCcw /> {confirmReset ? 'Click again to confirm' : 'Reset all data'}
            </Button>
          </div>
          {message && <p className="text-sm text-muted-foreground">{message}</p>}
        </CardContent>
      </Card>
    </div>
  )
}
