/** 팀 색상 8가지 + 색약 대비용 기호. 배경색 위 글자는 어두운 색(대비 4.5:1 이상). */
export const TEAM_COLORS = [
  { bg: '#ff5fa8', name: '핑크', symbol: '★' },
  { bg: '#22d3ee', name: '하늘', symbol: '●' },
  { bg: '#a3e635', name: '라임', symbol: '▲' },
  { bg: '#fbbf24', name: '노랑', symbol: '■' },
  { bg: '#b69cff', name: '보라', symbol: '◆' },
  { bg: '#fb923c', name: '주황', symbol: '♥' },
  { bg: '#34d399', name: '초록', symbol: '✚' },
  { bg: '#7fb2ff', name: '파랑', symbol: '⬢' },
] as const

export const TEAM_INK = '#0b0a1a'

export function teamColor(i: number) {
  return TEAM_COLORS[((i % 8) + 8) % 8]
}
