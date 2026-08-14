import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import {
  defaultSettings,
  parseSettings,
  type HandwritingSettings,
  type Settings,
  type SpeechSettings,
  type Theme,
  type TtsSettings,
} from '@/schemas'

/**
 * Global user settings, persisted to localStorage (per locked decision).
 * This is the single source of truth for settings, including theme — the
 * ThemeProvider reads `theme` from here.
 */
interface SettingsStore extends Settings {
  setTheme: (theme: Theme) => void
  setShowRomaji: (value: boolean) => void
  setShowFurigana: (value: boolean) => void
  setTts: (patch: Partial<TtsSettings>) => void
  setHandwriting: (patch: Partial<HandwritingSettings>) => void
  setSpeech: (patch: Partial<SpeechSettings>) => void
  setDailyGoal: (value: number) => void
  setReviewsPerSession: (value: number) => void
  /** Replace all settings (used by import in M13). */
  replaceAll: (settings: Settings) => void
  reset: () => void
}

const STORAGE_KEY = 'jlh-settings'

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set, get) => ({
      ...defaultSettings,
      setTheme: (theme) => set({ theme }),
      setShowRomaji: (showRomaji) => set({ showRomaji }),
      setShowFurigana: (showFurigana) => set({ showFurigana }),
      setTts: (patch) => set({ tts: { ...get().tts, ...patch } }),
      setHandwriting: (patch) => set({ handwriting: { ...get().handwriting, ...patch } }),
      setSpeech: (patch) => set({ speech: { ...get().speech, ...patch } }),
      setDailyGoal: (dailyGoal) => set({ dailyGoal }),
      setReviewsPerSession: (reviewsPerSession) => set({ reviewsPerSession }),
      replaceAll: (settings) => set({ ...settings }),
      reset: () => set({ ...defaultSettings }),
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      // Persist only data fields, not action functions.
      partialize: (state): Settings => ({
        theme: state.theme,
        showRomaji: state.showRomaji,
        showFurigana: state.showFurigana,
        tts: state.tts,
        handwriting: state.handwriting,
        speech: state.speech,
        dailyGoal: state.dailyGoal,
        reviewsPerSession: state.reviewsPerSession,
      }),
      // Validate/repair persisted data on load, filling any missing defaults.
      merge: (persisted, current) => ({ ...current, ...parseSettings(persisted) }),
    },
  ),
)

/** Non-reactive snapshot of just the settings data (handy outside React). */
export function getSettingsSnapshot(): Settings {
  return parseSettings(useSettingsStore.getState())
}
