/**
 * Text-to-speech provider abstraction. The MVP implementation uses the browser's
 * Web Speech API (zero cost, no network, no licensing). Keeping this behind an
 * interface means an optional cloud-TTS adapter can be dropped in later without
 * touching callers — satisfying the "external APIs optional & replaceable" rule.
 */

export interface TtsVoice {
  voiceURI: string
  name: string
  lang: string
}

export interface SpeakOptions {
  lang?: string
  rate?: number
  pitch?: number
  voiceURI?: string | null
  onEnd?: () => void
  onError?: () => void
}

export interface TtsProvider {
  readonly id: string
  isSupported(): boolean
  /** Japanese voices available to this provider (may be empty until loaded). */
  getVoices(): TtsVoice[]
  /** Subscribe to voice-list changes; returns an unsubscribe fn. */
  onVoicesChanged(cb: () => void): () => void
  speak(text: string, options?: SpeakOptions): void
  cancel(): void
}

const JA = 'ja'

export class WebSpeechTts implements TtsProvider {
  readonly id = 'web-speech'

  isSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window
  }

  private allVoices(): SpeechSynthesisVoice[] {
    if (!this.isSupported()) return []
    return window.speechSynthesis.getVoices()
  }

  getVoices(): TtsVoice[] {
    return this.allVoices()
      .filter((v) => v.lang.toLowerCase().startsWith(JA))
      .map((v) => ({ voiceURI: v.voiceURI, name: v.name, lang: v.lang }))
  }

  onVoicesChanged(cb: () => void): () => void {
    if (!this.isSupported()) return () => {}
    const synth = window.speechSynthesis
    synth.addEventListener('voiceschanged', cb)
    return () => synth.removeEventListener('voiceschanged', cb)
  }

  speak(text: string, options: SpeakOptions = {}): void {
    if (!this.isSupported() || !text) {
      options.onError?.()
      return
    }
    const synth = window.speechSynthesis
    synth.cancel() // avoid overlapping utterances
    const utter = new SpeechSynthesisUtterance(text)
    utter.lang = options.lang ?? 'ja-JP'
    if (options.rate !== undefined) utter.rate = options.rate
    if (options.pitch !== undefined) utter.pitch = options.pitch

    const voices = this.allVoices()
    const chosen =
      (options.voiceURI && voices.find((v) => v.voiceURI === options.voiceURI)) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(JA))
    if (chosen) utter.voice = chosen

    if (options.onEnd) utter.addEventListener('end', options.onEnd)
    if (options.onError) utter.addEventListener('error', options.onError)
    synth.speak(utter)
  }

  cancel(): void {
    if (this.isSupported()) window.speechSynthesis.cancel()
  }
}

/** App-wide singleton. Swap this for another TtsProvider to change engines. */
export const tts: TtsProvider = new WebSpeechTts()
