import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { GameId, GameSub, PlayState, PlayTopic, ScoreEvent, ScoreGame, Team } from '../types'
import type { TeamSize } from '../lib/teams'
import { uid } from '../lib/shuffle'
import type { WordGame } from '../data'

export const SESSION_SCHEMA_VERSION = 2

/** 게임별 사용한 제시어 id. 제시어 데이터는 공유하지만 사용 기록은 게임마다 따로 관리 */
export type UsedWords = Record<WordGame, string[]>
export const emptyUsedWords = (): UsedWords => ({ charades: [], pose: [], drawing: [] })

export interface RoundRecord {
  game: GameId
  topic: PlayTopic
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
  /** 게임별로 이미 나온 제시어 id (같은 게임 안에서만 중복 출제 방지) */
  usedWords: UsedWords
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
  markWordUsed: (game: WordGame, id: string) => void
  markSongUsed: (id: string) => void
  startPlay: (game: GameId, topic: PlayTopic, sub: GameSub | null, extra?: Partial<PlayState>) => void
  updatePlay: (patch: Partial<PlayState>) => void
  /** 팀 교대 시 주제만 바꾸기 (점수·사용 기록·차례·판 수는 그대로) */
  changeTopic: (topic: PlayTopic, sub: GameSub | null) => void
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
  usedWords: emptyUsedWords(),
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
          usedWords: emptyUsedWords(),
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
      markWordUsed: (game, id) =>
        set((s) => (s.usedWords[game].includes(id) ? s : { usedWords: { ...s.usedWords, [game]: [...s.usedWords[game], id] } })),
      markSongUsed: (id) => set((s) => (s.usedSongs.includes(id) ? s : { usedSongs: [...s.usedSongs, id] })),
      startPlay: (game, topic, sub, extra) =>
        set((s) => ({
          play: { game, topic, sub, turn: 0, startedAt: Date.now(), ...extra },
          rounds: [...s.rounds, { game, topic, sub, ts: Date.now() }],
        })),
      updatePlay: (patch) => set((s) => (s.play ? { play: { ...s.play, ...patch } } : s)),
      changeTopic: (topic, sub) => set((s) => (s.play ? { play: { ...s.play, topic, sub } } : s)),
      endPlay: () => set({ play: null }),
      setSavedToHistory: () => set({ savedToHistory: true }),
      restartSameTeams: () =>
        set({
          events: [],
          undoId: null,
          usedWords: emptyUsedWords(),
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
        // 스키마 변경 시 여기서 변환. 알 수 없는 버전이면 초기화.
        if (version === SESSION_SCHEMA_VERSION) return persisted as SessionData
        if (version === 1 && persisted && typeof persisted === 'object') {
          // v1 → v2: 모든 게임 공용이던 사용 기록을 게임별로 분리.
          // 어느 게임에서 나왔는지 알 수 없으므로 진행 중인 게임에만 이어 붙이고 나머지는 미사용으로 시작.
          const old = persisted as Omit<SessionData, 'usedWords'> & { usedWords?: string[] }
          const usedWords = emptyUsedWords()
          const g = old.play?.game
          if (g === 'charades' || g === 'pose' || g === 'drawing') usedWords[g] = old.usedWords ?? []
          return { ...old, schemaVersion: SESSION_SCHEMA_VERSION, usedWords }
        }
        return { ...initial }
      },
    },
  ),
)

/** 이어할 수 있는 세션이 있는지 */
export function hasActiveSession(s: Pick<SessionData, 'teams' | 'savedToHistory'>): boolean {
  return s.teams.length > 0 && !s.savedToHistory
}
