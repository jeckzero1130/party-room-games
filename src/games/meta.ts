import type { GameId } from '../types'

export const GAMES: Array<{ id: GameId; title: string; emoji: string; desc: string; rule: string }> = [
  {
    id: 'charades',
    title: '몸으로 말해요',
    emoji: '🙆',
    desc: '팀당 60초, 몸짓만으로 설명하기',
    rule: '한 명이 몸짓으로만 설명하고 나머지 팀원이 맞혀요. 말·소리·입모양 금지!',
  },
  {
    id: 'drawing',
    title: '어둠 속 그림 맞추기',
    emoji: '🌑',
    desc: '안 보이는 캔버스에 10초 그림 × 5번',
    rule: '그리는 동안 선이 보이지 않아요. 10초 뒤 불이 켜지면 팀원이 맞혀요.',
  },
  {
    id: 'pose',
    title: '텔레파시 포즈',
    emoji: '🧘',
    desc: '5초 뒤 STOP! 모두 같은 포즈?',
    rule: '제시어를 보고 5초 뒤 팀원 모두 동시에 포즈! 다른 팀이 같은지 심판해요.',
  },
  {
    id: 'song',
    title: '노래 맞추기',
    emoji: '🎵',
    desc: '모든 팀 동시 참여, 10곡 퀴즈',
    rule: '미리듣기를 듣고 먼저 맞힌 팀이 1점! 정답 팀 버튼을 눌러요.',
  },
]

export function gameMeta(id: GameId) {
  return GAMES.find((g) => g.id === id)!
}
