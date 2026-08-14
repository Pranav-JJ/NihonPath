import { z } from 'zod'

/**
 * User settings — lightweight, persisted in localStorage (per locked decision).
 * `theme` is included so export/import (M13) captures it; the ThemeProvider will
 * be reconciled with this store in M13.
 */

export const themeSchema = z.enum(['light', 'dark', 'system'])
export type Theme = z.infer<typeof themeSchema>

export const ttsSettingsSchema = z.object({
  enabled: z.boolean().default(true),
  /** SpeechSynthesis voiceURI; null = auto-pick a ja-JP voice. */
  voiceURI: z.string().nullable().default(null),
  rate: z.number().min(0.5).max(2).default(1),
  pitch: z.number().min(0).max(2).default(1),
})
export type TtsSettings = z.infer<typeof ttsSettingsSchema>

export const handwritingSettingsSchema = z.object({
  /** hanzi-writer leniency; higher = more forgiving stroke checking. */
  leniency: z.number().min(0.5).max(3).default(1.5),
  /** Show a faint outline to trace while writing. */
  showOutline: z.boolean().default(true),
})
export type HandwritingSettings = z.infer<typeof handwritingSettingsSchema>

export const speechSettingsSchema = z.object({
  /** Opt-in: pronunciation practice downloads an on-device model on first use. */
  enabled: z.boolean().default(false),
  model: z.enum(['tiny', 'base']).default('tiny'),
  device: z.enum(['auto', 'webgpu', 'wasm']).default('auto'),
})
export type SpeechSettings = z.infer<typeof speechSettingsSchema>

export const settingsSchema = z.object({
  theme: themeSchema.default('system'),
  showRomaji: z.boolean().default(true),
  showFurigana: z.boolean().default(true),
  tts: ttsSettingsSchema.default({}),
  handwriting: handwritingSettingsSchema.default({}),
  speech: speechSettingsSchema.default({}),
  dailyGoal: z.number().int().positive().default(20),
  reviewsPerSession: z.number().int().positive().default(20),
})
export type Settings = z.infer<typeof settingsSchema>

/** Fully-defaulted settings object (also acts as an import-time self-check). */
export const defaultSettings: Settings = settingsSchema.parse({})

/** Parse persisted settings, tolerating partial/older shapes by filling defaults. */
export function parseSettings(input: unknown): Settings {
  const result = settingsSchema.safeParse(input ?? {})
  return result.success ? result.data : defaultSettings
}
