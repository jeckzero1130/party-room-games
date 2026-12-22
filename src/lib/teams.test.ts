import { describe, expect, it } from 'vitest'
import { assignTeamNames, checkTeamPlan, makeTeams, teamSizes, DEFAULT_TEAM_NAMES } from './teams'
import { shuffle } from './shuffle'

const names = (n: number) => Array.from({ length: n }, (_, i) => `멤버${i + 1}`)

describe('shuffle', () => {
  it('원소를 잃거나 바꾸지 않는다', () => {
    const src = names(20)
    const out = shuffle(src)
    expect(out).toHaveLength(20)
    expect([...out].sort()).toEqual([...src].sort())
    expect(src).toEqual(names(20)) // 원본 유지
  })
})

describe('makeTeams', () => {
  it('7명 2인조 → 2/2/3', () => {
    const teams = makeTeams(names(7), 2)
    expect(teams.map((t) => t.length).sort()).toEqual([2, 2, 3])
    expect(teams.flat().sort()).toEqual(names(7).sort())
  })
  it('딱 나누어떨어지는 경우', () => {
    expect(makeTeams(names(12), 3).map((t) => t.length)).toEqual([3, 3, 3, 3])
    expect(makeTeams(names(32), 4)).toHaveLength(8)
  })
  it('10명 4인조 → 5/5', () => {
    expect(makeTeams(names(10), 4).map((t) => t.length).sort()).toEqual([5, 5])
  })
  it('11명 3인조 → 3/4/4', () => {
    expect(makeTeams(names(11), 3).map((t) => t.length).sort()).toEqual([3, 4, 4])
  })
  it('인원이 조 크기보다 적으면 한 팀', () => {
    expect(makeTeams(names(3), 4)).toEqual([expect.any(Array)])
    expect(makeTeams(names(3), 4)[0]).toHaveLength(3)
  })
  it('모든 경우에 중복/누락 없음', () => {
    for (let n = 2; n <= 32; n++) {
      for (const s of [1, 2, 3, 4] as const) {
        if (s === 1 && n > 8) continue
        const teams = makeTeams(names(n), s)
        expect(teams.flat().sort()).toEqual(names(n).sort())
        const sizes = teams.map((t) => t.length)
        expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(n < s * 2 ? n : s)
        expect(teamSizes(n, s)).toEqual([...sizes].sort((a, b) => a - b))
      }
    }
  })
})

describe('1인 1조 (개인전)', () => {
  it('한 명씩 각자 팀, 8명까지 가능', () => {
    expect(makeTeams(names(5), 1).map((t) => t.length)).toEqual([1, 1, 1, 1, 1])
    expect(checkTeamPlan(8, 1)).toMatchObject({ ok: true, count: 8, notice: null })
  })
  it('9명 이상이면 불가 + 2인조 권유', () => {
    const r = checkTeamPlan(9, 1)
    expect(r.ok).toBe(false)
    expect(r.error?.[1]).toEqual({ key: 'planTooManyHint', vars: { size: 2 } })
  })
})

describe('checkTeamPlan', () => {
  it('2명 미만은 불가', () => {
    expect(checkTeamPlan(1, 2).ok).toBe(false)
  })
  it('8팀 초과는 불가 + 큰 조 권유', () => {
    const r = checkTeamPlan(18, 2)
    expect(r.ok).toBe(false)
    expect(r.error).toEqual([
      { key: 'planTooMany', vars: { n: 9, max: 8 } },
      { key: 'planTooManyHint', vars: { size: 3 } },
    ])
    expect(checkTeamPlan(17, 2).ok).toBe(true)
    expect(checkTeamPlan(32, 4).ok).toBe(true)
  })
  it('나머지가 있으면 안내 문구', () => {
    const r = checkTeamPlan(7, 2)
    expect(r.ok).toBe(true)
    expect(r.count).toBe(3)
    expect(r.notice).toEqual([{ key: 'planRest', vars: { size: 2, rest: 1, sizes: '2 / 2 / 3' } }])
  })
  it('나누어떨어지면 안내 없음', () => {
    expect(checkTeamPlan(8, 2).notice).toBeNull()
  })
})

describe('assignTeamNames', () => {
  it('모두 비우면 기본 순서', () => {
    expect(assignTeamNames([], 3)).toEqual(['네시', '프라울러', '마빈'])
    expect(assignTeamNames([], 8)).toEqual(DEFAULT_TEAM_NAMES)
  })
  it('일부만 입력하면 빈 팀에만 기본 이름', () => {
    expect(assignTeamNames(['', '불꽃', ''], 3)).toEqual(['네시', '불꽃', '프라울러'])
  })
  it('언어별 기본 이름 목록 사용', () => {
    expect(assignTeamNames(['', 'Fire'], 2, ['Nessie', 'Prowler'])).toEqual(['Nessie', 'Fire'])
  })
  it('이미 쓰인 기본 이름은 건너뜀', () => {
    expect(assignTeamNames(['', '네시', ''], 3)).toEqual(['프라울러', '네시', '마빈'])
    expect(assignTeamNames(['마빈', '', '  '], 3)).toEqual(['마빈', '네시', '프라울러'])
  })
})
