import type { GameId, ScoreEvent, ScoreGame, Team } from '../types'

export const SCORE_GAMES: ScoreGame[] = ['charades', 'drawing', 'pose', 'song', 'manual']

export const GAME_LABEL: Record<ScoreGame, string> = {
  charades: '몸으로 말해요',
  drawing: '어둠 속 그림',
  pose: '텔레파시 포즈',
  song: '노래 맞추기',
  manual: '수동 조정',
}

export type GameBreakdown = Record<ScoreGame, number>

export function emptyBreakdown(): GameBreakdown {
  return { charades: 0, drawing: 0, pose: 0, song: 0, manual: 0 }
}

/** 팀별 총점 — 이벤트 로그 합산이 유일한 기준 */
export function totals(events: readonly ScoreEvent[], teams: readonly Team[]): Record<string, number> {
  const out: Record<string, number> = {}
  for (const t of teams) out[t.id] = 0
  for (const e of events) if (e.teamId in out) out[e.teamId] += e.delta
  return out
}

/** 팀별 게임별 점수 */
export function breakdown(events: readonly ScoreEvent[], teams: readonly Team[]): Record<string, GameBreakdown> {
  const out: Record<string, GameBreakdown> = {}
  for (const t of teams) out[t.id] = emptyBreakdown()
  for (const e of events) if (out[e.teamId]) out[e.teamId][e.game] += e.delta
  return out
}

/** 특정 시점 이후, 특정 게임의 팀별 점수 (한 라운드 결과 표시용) */
export function roundScores(events: readonly ScoreEvent[], teams: readonly Team[], game: GameId, since: number) {
  return totals(
    events.filter((e) => e.game === game && e.ts >= since),
    teams,
  )
}

export interface RankRow {
  team: Team
  total: number
  rank: number
}

/** 공동 순위 허용(1,1,3 방식). 높은 점수가 앞. */
export function ranking(events: readonly ScoreEvent[], teams: readonly Team[]): RankRow[] {
  const tot = totals(events, teams)
  const rows = teams.map((team) => ({ team, total: tot[team.id] ?? 0, rank: 0 }))
  rows.sort((a, b) => b.total - a.total)
  rows.forEach((r, i) => {
    r.rank = i > 0 && rows[i - 1].total === r.total ? rows[i - 1].rank : i + 1
  })
  return rows
}

/** 선두 팀 id 목록 (점수 0 동점이면 선두 없음) */
export function leaders(events: readonly ScoreEvent[], teams: readonly Team[]): string[] {
  const tot = totals(events, teams)
  const vals = Object.values(tot)
  if (vals.length < 2) return []
  const max = Math.max(...vals)
  const ids = Object.keys(tot).filter((id) => tot[id] === max)
  if (ids.length === vals.length) return []
  return ids
}

/**
 * 최종 결과 공개 순서: 꼴등부터 같은 순위끼리 묶어서.
 * 반환: 공개 단계 배열 (각 단계는 같은 순위의 팀들)
 */
export function revealGroups(rows: readonly RankRow[]): RankRow[][] {
  const groups: RankRow[][] = []
  for (const r of rows) {
    const last = groups[groups.length - 1]
    if (last && last[0].rank === r.rank) last.push(r)
    else groups.push([r])
  }
  return groups.reverse()
}
