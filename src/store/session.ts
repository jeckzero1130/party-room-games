import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { GameId, GameSub, PlayState, ScoreEvent, ScoreGame, Team, TopicChoice } from '../types'
import type { TeamSize } from '../lib/teams'
import { uid } from '../lib/shuffle'

export const SESSION_SCHEMA_VERSION = 1

export interface RoundRecord {
  game: GameId
  topic: TopicChoice
  sub: GameSub | null
  ts: number
}

interface SessionData {
  schemaVersion: number
  /** 세션 시작 시각 (팀 확정 시) */
  startedAt: number | null
  members: string[]
  teamSize: TeamSize
  teams: Team[]
  events: ScoreEvent[]
  /** 되돌리기 가능한 마지막 이벤트 id (1단계) */
  undoId: string | null
  /** 이미 나온 제시어 id */
  usedWords: string[]
  /** 이미 나온 곡 id */
  usedSongs: string[]
  play: PlayState | null
  rounds: RoundRecord[]
  /** 최종 결과를 기록에 저장했는지 */
  savedToHistory: boolean
}

interface SessionActions {
  setMembers: (members: string[]) => void
  setTeamSize: (s: TeamSize) => void
  /** 팀 확정: 점수/사용 기록 초기화 */
  confirmTeams: (teams: Team[]) => void
  addScore: (teamId: string, game: ScoreGame, delta: number, reason: string) => void
  undo: () => ScoreEvent | null
  markWordUsed: (id: string) => void
  markSongUsed: (id: string) => void
  startPlay: (game: GameId, topic: TopicChoice, sub: GameSub | null, extra?: Partial<PlayState>) => void
  updatePlay: (patch: Partial<PlayState>) => void
  endPlay: () => void
  setSavedToHistory: () => void
  /** 같은 팀으로 새 게임 */
  restartSameTeams: () => void
  /** 처음부터 (멤버 목록만 남김) */
  resetAll: () => void
}

const initial: SessionData = {
  schemaVersion: SESSION_SCHEMA_VERSION,
  startedAt: null,
  members: [],
  teamSize: 2,
  teams: [],
  events: [],
  undoId: null,
  usedWords: [],
  usedSongs: [],
  play: null,
  rounds: [],
  savedToHistory: false,
}

export const useSession = create<SessionData & SessionActions>()(
  persist(
    (set, get) => ({
      ...initial,
      setMembers: (members) => set({ members }),
      setTeamSize: (teamSize) => set({ teamSize }),
      confirmTeams: (teams) =>
        set({
          teams,
          events: [],
          undoId: null,
          usedWords: [],
          usedSongs: [],
          play: null,
          rounds: [],
          startedAt: Date.now(),
          savedToHistory: false,
        }),
      addScore: (teamId, game, delta, reason) => {
        const e: ScoreEvent = { id: uid(), teamId, game, delta, reason, ts: Date.now() }
        set((s) => ({ events: [...s.events, e], undoId: e.id }))
      },
      undo: () => {
        const { undoId, events } = get()
        if (!undoId) return null
        const target = events.find((e) => e.id === undoId) ?? null
        set({ events: events.filter((e) => e.id !== undoId), undoId: null })
        return target
      },
      markWordUsed: (id) => set((s) => (s.usedWords.includes(id) ? s : { usedWords: [...s.usedWords, id] })),
      markSongUsed: (id) => set((s) => (s.usedSongs.includes(id) ? s : { usedSongs: [...s.usedSongs, id] })),
      startPlay: (game, topic, sub, extra) =>
        set((s) => ({
          play: { game, topic, sub, turn: 0, startedAt: Date.now(), ...extra },
          rounds: [...s.rounds, { game, topic, sub, ts: Date.now() }],
        })),
      updatePlay: (patch) => set((s) => (s.play ? { play: { ...s.play, ...patch } } : s)),
      endPlay: () => set({ play: null }),
      setSavedToHistory: () => set({ savedToHistory: true }),
      restartSameTeams: () =>
        set({
          events: [],
          undoId: null,
          usedWords: [],
          usedSongs: [],
          play: null,
          rounds: [],
          startedAt: Date.now(),
          savedToHistory: false,
        }),
      resetAll: () => set((s) => ({ ...initial, members: s.members, teamSize: s.teamSize })),
    }),
    {
      name: 'prg-session',
      version: SESSION_SCHEMA_VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => {
        // 함수 제외하고 데이터만 저장
        const { schemaVersion, startedAt, members, teamSize, teams, events, undoId, usedWords, usedSongs, play, rounds, savedToHistory } = s
        return { schemaVersion, startedAt, members, teamSize, teams, events, undoId, usedWords, usedSongs, play, rounds, savedToHistory }
      },
      migrate: (persisted, version) => {
        // 향후 스키마 변경 시 여기서 변환. 알 수 없는 버전이면 초기화.
        if (version === SESSION_SCHEMA_VERSION) return persisted as SessionData
        return { ...initial }
      },
    },
  ),
)

/** 이어할 수 있는 세션이 있는지 */
export function hasActiveSession(s: Pick<SessionData, 'teams' | 'savedToHistory'>): boolean {
  return s.teams.length > 0 && !s.savedToHistory
}
