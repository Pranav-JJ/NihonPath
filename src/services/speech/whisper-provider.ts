import type { LoadProgress, SpeechProvider } from './types'

// transformers.js is loaded dynamically so it (and onnxruntime) never touch the
// main bundle — only when the user opts into pronunciation practice.
type Transcriber = (
  audio: Float32Array,
  opts: Record<string, unknown>,
) => Promise<{ text: string }>

type Dtype = 'q8' | 'fp32' | 'fp16' | 'q4' | 'int8'

export interface WhisperOptions {
  /** Swappable: 'Xenova/whisper-tiny' now, 'Xenova/whisper-base' later. */
  modelId?: string
  /** Quantisation dtype (q8 keeps whisper-tiny small). */
  dtype?: Dtype
}

/**
 * Whisper ASR via @huggingface/transformers, running on WebGPU when available
 * (falls back to WASM). Japanese, fully on-device.
 *
 * SPIKE NOTE: model + ORT wasm currently download from the transformers.js
 * default host on first use. Audio still never leaves the device. Self-hosting
 * those static files (offline, zero third-party) is the next milestone.
 */
export class WhisperProvider implements SpeechProvider {
  readonly id = 'whisper'
  private transcriber: Transcriber | null = null
  private readonly modelId: string
  private readonly dtype: Dtype

  constructor(opts: WhisperOptions = {}) {
    this.modelId = opts.modelId ?? 'Xenova/whisper-tiny'
    this.dtype = opts.dtype ?? 'q8'
  }

  isLoaded(): boolean {
    return this.transcriber !== null
  }

  async load(onProgress?: (p: LoadProgress) => void): Promise<void> {
    if (this.transcriber) return
    const { pipeline } = await import('@huggingface/transformers')
    const device =
      typeof navigator !== 'undefined' && 'gpu' in navigator ? 'webgpu' : 'wasm'
    const transcriber = await pipeline('automatic-speech-recognition', this.modelId, {
      dtype: this.dtype,
      device,
      progress_callback: onProgress as ((p: unknown) => void) | undefined,
    })
    this.transcriber = transcriber as unknown as Transcriber
  }

  async transcribe(audio: Float32Array): Promise<string> {
    if (!this.transcriber) throw new Error('Model not loaded')
    const out = await this.transcriber(audio, {
      language: 'japanese',
      task: 'transcribe',
      chunk_length_s: 30,
    })
    return (out.text ?? '').trim()
  }
}
