/**
 * On-device speech-recognition provider. Audio is transcribed entirely in the
 * browser — nothing is uploaded. Kept behind an interface so the model (tiny →
 * base) or engine (Whisper → Vosk) can change without touching callers.
 */
export interface LoadProgress {
  status: string
  /** 0–1 when downloading a file. */
  progress?: number
  file?: string
}

export interface SpeechProvider {
  readonly id: string
  isLoaded(): boolean
  /** Download + initialise the model (opt-in; cached by the browser afterwards). */
  load(onProgress?: (p: LoadProgress) => void): Promise<void>
  /** Transcribe mono 16 kHz PCM samples to Japanese text. */
  transcribe(audio: Float32Array): Promise<string>
}
