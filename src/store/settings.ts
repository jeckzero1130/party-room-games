import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

/** 몸으로 말해요 제시어 공개 방식: 누르는 동안만 보기 / 시작과 동시에 공개 */
export type RevealMode = 'hold' | 'auto'

interface SettingsState {
  schemaVersion: number
  muted: boolean
  revealMode: RevealMode
  toggleMute: () => void
  setRevealMode: (m: RevealMode) => void
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      schemaVersion: 1,
      muted: false,
      revealMode: 'auto',
      toggleMute: () => set((s) => ({ muted: !s.muted })),
      setRevealMode: (revealMode) => set({ revealMode }),
    }),
    {
      name: 'prg-settings',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ schemaVersion: s.schemaVersion, muted: s.muted, revealMode: s.revealMode }),
    },
  ),
)
