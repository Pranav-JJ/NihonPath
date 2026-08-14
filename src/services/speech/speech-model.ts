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
  // Resolve 'auto', then pick a device-appropriate precision that we self-host:
  // WebGPU → fp16, WASM → q8. (fp32 can't be self-hosted; see fetch script.)
  const wantGpu =
    settings.device === 'webgpu' ||
    (settings.device === 'auto' && typeof navigator !== 'undefined' && 'gpu' in navigator)
  const device = wantGpu ? 'webgpu' : 'wasm'
  const dtype = wantGpu ? 'fp16' : 'q8'

  const key = `${settings.model}:${device}:${dtype}`
  if (current?.key !== key) {
    current = {
      key,
      provider: new WhisperProvider({ modelId: MODEL_IDS[settings.model], device, dtype }),
    }
  }
  return current.provider
}
