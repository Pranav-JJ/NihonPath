import type { LoadProgress, SpeechProvider } from './types'

// transformers.js is loaded dynamically so it (and onnxruntime) never touch the
// main bundle — only when the user opts into pronunciation practice.
type Transcriber = (
  audio: Float32Array,
  opts: Record<string, unknown>,
) => Promise<{ text: string }>

type Dtype = 'fp32' | 'fp16' | 'q8' | 'q4' | 'int8'
type Device = 'wasm' | 'webgpu'

export interface WhisperOptions {
  /** Swappable: 'Xenova/whisper-tiny' now, whisper-base later. */
  modelId?: string
  /** Undefined = library default precision (safest for correctness). */
  dtype?: Dtype
  /** Undefined = library default device (WASM). */
  device?: Device
}

/**
 * Whisper ASR via @huggingface/transformers, fully on-device (audio never
 * leaves the browser). Model/precision/device are configurable so we can find
 * the best accuracy/speed trade-off and later swap tiny→base.
 */
export class WhisperProvider implements SpeechProvider {
  readonly id = 'whisper'
  private transcriber: Transcriber | null = null
  readonly modelId: string
  private readonly dtype?: Dtype
  private readonly device?: Device

  constructor(opts: WhisperOptions = {}) {
    this.modelId = opts.modelId ?? 'Xenova/whisper-tiny'
    this.dtype = opts.dtype
    this.device = opts.device
  }

  isLoaded(): boolean {
    return this.transcriber !== null
  }

  async load(onProgress?: (p: LoadProgress) => void): Promise<void> {
    if (this.transcriber) return
    const tf = await import('@huggingface/transformers')
    // Load from our self-hosted files (offline, no third-party); remote stays a
    // fallback for any file/model we don't host (e.g. whisper-base).
    const base = import.meta.env.BASE_URL
    tf.env.allowLocalModels = true
    tf.env.localModelPath = `${base}models/`
    if (tf.env.backends?.onnx?.wasm) {
      tf.env.backends.onnx.wasm.wasmPaths = `${base}ort/`
    }
    const { pipeline } = tf
    const transcriber = await pipeline('automatic-speech-recognition', this.modelId, {
      dtype: this.dtype,
      device: this.device,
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
      return_timestamps: false,
      // Guard against the runaway multilingual-repetition failure mode.
      no_repeat_ngram_size: 3,
      temperature: 0,
    })
    return (out.text ?? '').trim()
  }
}
