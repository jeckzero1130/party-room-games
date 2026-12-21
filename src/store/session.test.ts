import { describe, expect, it } from 'vitest'
import { useSession } from './session'

describe('팀 교대 시 주제 변경', () => {
  it('주제만 바뀌고 점수·차례·사용 기록·판 수는 그대로', () => {
    const s = useSession.getState()
    s.confirmTeams([
      { id: 'a', name: 'A', color: 0, members: ['1'] },
      { id: 'b', name: 'B', color: 1, members: ['2'] },
    ] as never)
    s.startPlay('charades', 'game', 'apex')
    s.addScore('a', 'charades', 1, 'x')
    s.markWordUsed('charades', 'game-apex-001')
    s.updatePlay({ turn: 1 })
    const before = useSession.getState()
    before.changeTopic('animal', null)
    const after = useSession.getState()
    expect(after.play?.topic).toBe('animal')
    expect(after.play?.sub).toBeNull()
    expect(after.play?.turn).toBe(1)
    expect(after.play?.startedAt).toBe(before.play?.startedAt)
    expect(after.play?.game).toBe('charades')
    expect(after.events).toEqual(before.events)
    expect(after.usedWords).toEqual(before.usedWords)
    expect(after.rounds).toEqual(before.rounds)
  })
})
