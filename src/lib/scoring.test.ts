import { describe, expect, it } from 'vitest'
import { breakdown, leaders, ranking, revealGroups, roundScores, totals } from './scoring'
import type { ScoreEvent, Team } from '../types'

const teams: Team[] = [
  { id: 'a', name: 'A', color: 0, members: [] },
  { id: 'b', name: 'B', color: 1, members: [] },
  { id: 'c', name: 'C', color: 2, members: [] },
]
let n = 0
const ev = (teamId: string, delta: number, game: ScoreEvent['game'] = 'charades', ts = 100): ScoreEvent => ({
  id: String(n++), teamId, delta, game, reason: '', ts,
})

describe('scoring', () => {
  it('총점은 로그 합산', () => {
    const events = [ev('a', 1), ev('a', 1), ev('b', 1), ev('a', -1, 'manual'), ev('zzz', 5)]
    expect(totals(events, teams)).toEqual({ a: 1, b: 1, c: 0 })
  })
  it('게임별 상세', () => {
    const events = [ev('a', 1, 'song'), ev('a', 2, 'pose'), ev('a', -1, 'manual')]
    const b = breakdown(events, teams)
    expect(b.a).toEqual({ charades: 0, drawing: 0, pose: 2, song: 1, manual: -1 })
  })
  it('라운드 점수는 시작 시각 이후만', () => {
    const events = [ev('a', 1, 'pose', 50), ev('a', 1, 'pose', 150), ev('b', 1, 'song', 150)]
    expect(roundScores(events, teams, 'pose', 100)).toEqual({ a: 1, b: 0, c: 0 })
  })
  it('공동 순위', () => {
    const events = [ev('a', 3), ev('b', 3), ev('c', 1)]
    const r = ranking(events, teams)
    expect(r.map((x) => [x.team.id, x.rank])).toEqual([['a', 1], ['b', 1], ['c', 3]])
    const g = revealGroups(r)
    expect(g.map((grp) => grp.map((x) => x.team.id))).toEqual([['c'], ['a', 'b']])
  })
  it('선두 표시', () => {
    expect(leaders([], teams)).toEqual([])
    expect(leaders([ev('b', 2)], teams)).toEqual(['b'])
  })
})
