import { WhisperProvider } from './whisper-provider'
import type { SpeechSettings } from '@/schemas'

/**
 * App-wide Whisper instance, keyed by (model, device) so the model loads once
 * and is reused across pages. Recreated only when the settings change.
 */
let current: { key: string; provider: WhisperProvider } | null = null

const MODEL_IDS: Record<SpeechSettings['model'], string> = {
  tiny: 'Xenova/whisper-tiny',
  base: 'Xenova/whisper-base',
}

/** Rough download size for the opt-in prompt. */
export const MODEL_SIZE_MB: Record<SpeechSettings['model'], number> = {
  tiny: 75,
  base: 145,
}

export function getSpeechProvider(settings: SpeechSettings): WhisperProvider {
  const key = `${settings.model}:${settings.device}`
  if (current?.key !== key) {
    const provider = new WhisperProvider({
      modelId: MODEL_IDS[settings.model],
      ...(settings.device !== 'auto' ? { device: settings.device } : {}),
    })
    current = { key, provider }
  }
  return current.provider
}
