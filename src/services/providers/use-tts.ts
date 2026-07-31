import { useCallback, useEffect, useState } from 'react'
import { tts, type TtsVoice } from './tts'
import { useSettingsStore } from '@/stores/settings-store'

export interface UseTtsResult {
  supported: boolean
  /** Japanese voices; empty if none are installed on the device. */
  voices: TtsVoice[]
  /** True when TTS is usable AND enabled in settings AND a ja voice exists. */
  canSpeak: boolean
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

  const canSpeak = supported && ttsSettings.enabled && voices.length > 0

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

  return { supported, voices, canSpeak, speaking, speak, cancel }
}
