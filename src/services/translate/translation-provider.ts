import type { LoadProgress } from '@/services/speech/types'
import { configureTransformersEnv } from '@/services/ml/configure-env'

/**
 * On-device Japanese→English translation via transformers.js (Opus-MT / MarianMT).
 * Self-hosted like the speech model: loads from our own origin, no third-party at
 * runtime, offline after first load. Text never leaves the device.
 */
type Translator = (
  text: string,
  opts?: Record<string, unknown>,
) => Promise<Array<{ translation_text: string }>>

const MODEL_ID = 'Xenova/opus-mt-ja-en'

let instance: TranslationProvider | null = null
export function getTranslator(): TranslationProvider {
  if (!instance) instance = new TranslationProvider()
  return instance
}

/** Approx download size for the opt-in prompt (q8 encoder + decoder). */
export const TRANSLATION_MODEL_MB = 109

export class TranslationProvider {
  private translator: Translator | null = null

  isLoaded(): boolean {
    return this.translator !== null
  }

  async load(onProgress?: (p: LoadProgress) => void): Promise<void> {
    if (this.translator) return
    const tf = await import('@huggingface/transformers')
    configureTransformersEnv(tf)
    // q8 on WASM: reliable + self-hostable (fp16 decoder exceeds GitHub's 100 MB limit).
    const translator = await tf.pipeline('translation', MODEL_ID, {
      dtype: 'q8',
      device: 'wasm',
      progress_callback: onProgress as ((p: unknown) => void) | undefined,
    })
    this.translator = translator as unknown as Translator
  }

  async translate(text: string): Promise<string> {
    if (!this.translator) throw new Error('Model not loaded')
    const trimmed = text.trim()
    if (!trimmed) return ''
    // Beam search + repetition guard noticeably improve Opus-MT output quality.
    const out = await this.translator(trimmed, {
      max_new_tokens: 200,
      num_beams: 5,
      no_repeat_ngram_size: 3,
      length_penalty: 1,
    })
    return out[0]?.translation_text?.trim() ?? ''
  }
}
