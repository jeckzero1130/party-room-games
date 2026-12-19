import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { GameBreakdown } from '../lib/scoring'

export const HISTORY_SCHEMA_VERSION = 1
export const HISTORY_LIMIT = 50

export interface HistoryTeam {
  name: string
  color: number
  members: string[]
  total: number
  rank: number
  breakdown: GameBreakdown
}

export interface HistoryRecord {
  id: string
  date: number
  teams: HistoryTeam[]
  rounds: number
}

interface HistoryState {
  schemaVersion: number
  records: HistoryRecord[]
  lastMembers: string[]
  add: (r: HistoryRecord) => void
  remove: (id: string) => void
  clear: () => void
  setLastMembers: (m: string[]) => void
}

export const useHistory = create<HistoryState>()(
  persist(
    (set) => ({
      schemaVersion: HISTORY_SCHEMA_VERSION,
      records: [],
      lastMembers: [],
      add: (r) => set((s) => ({ records: [r, ...s.records.filter((x) => x.id !== r.id)].slice(0, HISTORY_LIMIT) })),
      remove: (id) => set((s) => ({ records: s.records.filter((r) => r.id !== id) })),
      clear: () => set({ records: [] }),
      setLastMembers: (lastMembers) => set({ lastMembers }),
    }),
    {
      name: 'prg-history',
      version: HISTORY_SCHEMA_VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ schemaVersion: s.schemaVersion, records: s.records, lastMembers: s.lastMembers }),
      migrate: (persisted, version) => {
        if (version === HISTORY_SCHEMA_VERSION) return persisted as HistoryState
        return { schemaVersion: HISTORY_SCHEMA_VERSION, records: [], lastMembers: [] } as unknown as HistoryState
      },
    },
  ),
)
