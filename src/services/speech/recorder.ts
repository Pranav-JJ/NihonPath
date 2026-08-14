/**
 * Microphone recorder that yields mono 16 kHz PCM (Float32Array) for the ASR
 * model. `record()` resolves when speech is followed by silence (VAD auto-stop)
 * or a hard time cap; `stop()` forces it. The mic stream is released immediately
 * after each capture — audio is held only in memory for transcription.
 */
export interface RecordOptions {
  maxMs?: number
  silenceMs?: number
  minMs?: number
  /** RMS above this counts as speech. */
  threshold?: number
  onLevel?: (rms: number) => void
}

type AudioCtor = typeof AudioContext

export class MicRecorder {
  private stream: MediaStream | null = null
  private ctx: AudioContext | null = null
  private raf = 0
  private finish: (() => void) | null = null
  private finishing = false

  async record(opts: RecordOptions = {}): Promise<Float32Array> {
    const { maxMs = 8000, silenceMs = 1200, minMs = 600, threshold = 0.015, onLevel } = opts
    this.finishing = false
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    const chunks: Blob[] = []
    const recorder = new MediaRecorder(this.stream)
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data)
    }

    const AudioCtx: AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: AudioCtor }).webkitAudioContext
    const ctx = new AudioCtx()
    this.ctx = ctx
    const source = ctx.createMediaStreamSource(this.stream)
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 1024
    source.connect(analyser)
    const buf = new Float32Array(analyser.fftSize)

    return new Promise<Float32Array>((resolve, reject) => {
      const start = performance.now()
      let started = false
      let lastVoice = start

      this.finish = () => {
        if (this.finishing) return
        this.finishing = true
        cancelAnimationFrame(this.raf)
        recorder.onstop = () => {
          const blob = new Blob(chunks, { type: recorder.mimeType })
          this.decode(blob)
            .then(resolve)
            .catch(reject)
            .finally(() => this.cleanup())
        }
        try {
          recorder.stop()
        } catch {
          /* already stopped */
        }
      }

      const tick = () => {
        analyser.getFloatTimeDomainData(buf)
        let sum = 0
        for (let i = 0; i < buf.length; i++) sum += buf[i]! * buf[i]!
        const rms = Math.sqrt(sum / buf.length)
        onLevel?.(rms)
        const now = performance.now()
        if (rms > threshold) {
          started = true
          lastVoice = now
        }
        const elapsed = now - start
        if (elapsed >= maxMs || (started && elapsed >= minMs && now - lastVoice >= silenceMs)) {
          this.finish?.()
          return
        }
        this.raf = requestAnimationFrame(tick)
      }

      recorder.start()
      this.raf = requestAnimationFrame(tick)
    })
  }

  /** Force-stop an in-progress recording (resolves `record()`). */
  stop(): void {
    this.finish?.()
  }

  private async decode(blob: Blob): Promise<Float32Array> {
    const ctx = this.ctx!
    const decoded = await ctx.decodeAudioData(await blob.arrayBuffer())
    const rate = 16000
    const offline = new OfflineAudioContext(1, Math.ceil(decoded.duration * rate), rate)
    const src = offline.createBufferSource()
    src.buffer = decoded
    src.connect(offline.destination)
    src.start()
    const rendered = await offline.startRendering()
    return rendered.getChannelData(0)
  }

  private cleanup() {
    this.stream?.getTracks().forEach((t) => t.stop())
    void this.ctx?.close()
    this.stream = null
    this.ctx = null
    this.finish = null
  }
}
