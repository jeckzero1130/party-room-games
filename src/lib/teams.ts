import { shuffle } from './shuffle'

export const MIN_MEMBERS = 2
export const MAX_MEMBERS = 32
export const MAX_TEAMS = 8
export type TeamSize = 2 | 3 | 4
export const TEAM_SIZES: TeamSize[] = [2, 3, 4]

export const DEFAULT_TEAM_NAMES = ['네시', '프라울러', '마빈', '에코', '뉴트', '플라이어', '틱', '아르투르']

/** 팀 수 계산: 나누어떨어지지 않으면 남는 인원은 기존 팀에 합류하므로 floor. 최소 1팀. */
export function teamCount(memberCount: number, size: TeamSize): number {
  return Math.max(1, Math.floor(memberCount / size))
}

/** 각 팀 인원 수 (예: 7명 2인조 → [3,2,2]) */
export function teamSizes(memberCount: number, size: TeamSize): number[] {
  const n = teamCount(memberCount, size)
  const sizes = Array.from({ length: n }, () => Math.floor(memberCount / n))
  // 남는 인원을 앞 팀부터 한 명씩
  let rest = memberCount - sizes.reduce((a, b) => a + b, 0)
  for (let i = 0; rest > 0; i = (i + 1) % n, rest--) sizes[i]++
  // 기본 조 크기 기준 표시용: 큰 팀이 뒤로 가도록 정렬하면 "2/2/3"처럼 보임
  return sizes.sort((a, b) => a - b)
}

export interface TeamPlanCheck {
  ok: boolean
  count: number
  sizes: number[]
  /** 화면 안내 문구 */
  notice: string | null
  error: string | null
}

export function checkTeamPlan(memberCount: number, size: TeamSize): TeamPlanCheck {
  if (memberCount < MIN_MEMBERS) {
    return { ok: false, count: 0, sizes: [], notice: null, error: `최소 ${MIN_MEMBERS}명이 필요해요.` }
  }
  const raw = Math.floor(memberCount / size)
  if (raw > MAX_TEAMS) {
    const better = TEAM_SIZES.find((s) => Math.floor(memberCount / s) <= MAX_TEAMS)
    return {
      ok: false,
      count: raw,
      sizes: [],
      notice: null,
      error: `팀이 ${raw}개가 되어 최대 ${MAX_TEAMS}팀을 넘어요.${better ? ` ${better}인 1조를 선택해 주세요.` : ''}`,
    }
  }
  const sizes = teamSizes(memberCount, size)
  const rest = memberCount % size
  let notice: string | null = null
  if (memberCount < size) {
    notice = `인원이 ${size}명보다 적어서 ${memberCount}명이 한 팀이 돼요.`
  } else if (rest > 0) {
    notice = `${size}명씩 나누고 남는 ${rest}명은 다른 팀에 한 명씩 합류해요. (${sizes.join(' / ')})`
  }
  if (sizes.length === 1) {
    notice = (notice ? notice + ' ' : '') + '팀이 1개뿐이에요. 대결하려면 더 작은 조를 골라 보세요.'
  }
  return { ok: true, count: sizes.length, sizes, notice, error: null }
}

/**
 * 멤버를 셔플해 팀으로 나눔. 남는 인원은 앞 팀부터 한 명씩 합류.
 * 반환되는 팀 순서는 셔플 결과 그대로.
 */
export function makeTeams(members: readonly string[], size: TeamSize, rand: () => number = Math.random): string[][] {
  const shuffled = shuffle(members, rand)
  const n = teamCount(shuffled.length, size)
  const teams: string[][] = Array.from({ length: n }, () => [])
  let idx = 0
  for (let t = 0; t < n; t++) {
    for (let k = 0; k < size && idx < shuffled.length; k++) teams[t].push(shuffled[idx++])
  }
  // 남는 인원: 뒤 팀부터 한 명씩 (예: 7명 2인조 → 2/2/3)
  let t = n - 1
  while (idx < shuffled.length) {
    teams[t].push(shuffled[idx++])
    t = t === 0 ? n - 1 : t - 1
  }
  return teams
}

/**
 * 팀 이름 결정: 입력한 이름은 그대로, 빈 칸에는 기본 이름을 순서대로.
 * 이미 쓰인 이름(직접 입력과 겹치는 기본 이름)은 건너뜀.
 */
export function assignTeamNames(inputs: readonly string[], count: number): string[] {
  const typed = Array.from({ length: count }, (_, i) => (inputs[i] ?? '').trim())
  const used = new Set(typed.filter(Boolean))
  const pool = DEFAULT_TEAM_NAMES.filter((n) => !used.has(n))
  let p = 0
  let extra = 1
  return typed.map((name) => {
    if (name) return name
    if (p < pool.length) {
      const n = pool[p++]
      used.add(n)
      return n
    }
    // 기본 이름이 모자랄 일은 없지만(최대 8팀) 대비
    let n = `팀 ${extra++}`
    while (used.has(n)) n = `팀 ${extra++}`
    used.add(n)
    return n
  })
}

export function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, ' ')
}
