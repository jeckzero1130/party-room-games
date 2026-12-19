import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { Lang } from '../i18n'

interface SettingsState {
  schemaVersion: number
  muted: boolean
  lang: Lang
  toggleMute: () => void
  setLang: (l: Lang) => void
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      schemaVersion: 2,
      muted: false,
      lang: 'ko',
      toggleMute: () => set((s) => ({ muted: !s.muted })),
      setLang: (lang) => set({ lang }),
    }),
    {
      name: 'prg-settings',
      version: 2,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ schemaVersion: s.schemaVersion, muted: s.muted, lang: s.lang }),
      // v1 → v2: 제시어 보기 방식(revealMode) 설정 삭제, 언어 추가
      migrate: (persisted) => {
        const p = (persisted ?? {}) as { muted?: boolean; lang?: Lang }
        return { schemaVersion: 2, muted: !!p.muted, lang: p.lang ?? 'ko' } as SettingsState
      },
    },
  ),
)
