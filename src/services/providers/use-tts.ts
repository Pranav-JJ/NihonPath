import { useCallback, useEffect, useState } from 'react'
import { tts, type TtsVoice } from './tts'
import { useSettingsStore } from '@/stores/settings-store'

export interface UseTtsResult {
  supported: boolean
  /** Japanese voices; may be empty even when speech works (async/undetected). */
  voices: TtsVoice[]
  /** True when TTS is usable and enabled — we DON'T require a detected ja voice. */
  canSpeak: boolean
  /** Whether a Japanese voice was actually detected (for soft hints only). */
  hasJapaneseVoice: boolean
  speaking: boolean
  speak: (text: string) => void
  cancel: () => void
}

/**
 * React binding for the TTS provider. Applies the user's rate/pitch/voice
 * settings, tracks the async voice list, and reports whether speech is usable
 * so callers can gracefully disable UI when no Japanese voice is available.
 */
export function useTts(): UseTtsResult {
  const supported = tts.isSupported()
  const ttsSettings = useSettingsStore((s) => s.tts)
  const [voices, setVoices] = useState<TtsVoice[]>(() => tts.getVoices())
  const [speaking, setSpeaking] = useState(false)

  useEffect(() => {
    setVoices(tts.getVoices())
    return tts.onVoicesChanged(() => setVoices(tts.getVoices()))
  }, [])

  // Don't gate on voices.length: many browsers report an empty/late voice list
  // (or no ja-tagged voice) yet still speak fine with the default ja-JP voice.
  // Gating on it left the button permanently disabled — the reported bug.
  const canSpeak = supported && ttsSettings.enabled
  const hasJapaneseVoice = voices.length > 0

  const speak = useCallback(
    (text: string) => {
      if (!supported || !ttsSettings.enabled) return
      setSpeaking(true)
      tts.speak(text, {
        rate: ttsSettings.rate,
        pitch: ttsSettings.pitch,
        voiceURI: ttsSettings.voiceURI,
        onEnd: () => setSpeaking(false),
        onError: () => setSpeaking(false),
      })
    },
    [supported, ttsSettings.enabled, ttsSettings.rate, ttsSettings.pitch, ttsSettings.voiceURI],
  )

  const cancel = useCallback(() => {
    tts.cancel()
    setSpeaking(false)
  }, [])

  return { supported, voices, canSpeak, hasJapaneseVoice, speaking, speak, cancel }
}
