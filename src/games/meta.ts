import type { GameId } from '../types'

/** 게임 목록 (이름·설명은 i18n: g_{id}, gd_{id}) */
export const GAMES: Array<{ id: GameId; emoji: string }> = [
  { id: 'charades', emoji: '🙆' },
  { id: 'drawing', emoji: '🌑' },
  { id: 'pose', emoji: '🧘' },
  { id: 'song', emoji: '🎵' },
]

export function gameMeta(id: GameId) {
  return GAMES.find((g) => g.id === id)!
}
