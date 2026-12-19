import type { GameSub, SongItem, TopicChoice, TopicKey, WordItem } from '../types'
import { shuffle } from '../lib/shuffle'

export const TOPICS: Array<{ key: TopicKey; label: string; emoji: string }> = [
  { key: 'game', label: '게임', emoji: '🎮' },
  { key: 'movie', label: '영화', emoji: '🎬' },
  { key: 'idol', label: '아이돌', emoji: '🎤' },
  { key: 'animal', label: '동물', emoji: '🐾' },
  { key: 'food', label: '음식', emoji: '🍕' },
  { key: 'sports', label: '스포츠', emoji: '⚽' },
  { key: 'job', label: '직업', emoji: '👩‍🚒' },
]

export const GAME_SUBS: Array<{ key: GameSub; label: string; emoji: string }> = [
  { key: 'apex', label: '에이펙스', emoji: '🪂' },
  { key: 'overwatch', label: '오버워치', emoji: '🛡️' },
  { key: 'lol', label: '롤', emoji: '⚔️' },
  { key: 'valorant', label: '발로란트', emoji: '🎯' },
  { key: 'general', label: '일반 게임', emoji: '🕹️' },
]

export function topicLabel(topic: TopicChoice, sub: GameSub | null): string {
  if (topic === 'random') return '랜덤'
  const t = TOPICS.find((x) => x.key === topic)?.label ?? topic
  if (sub) return `${t} · ${GAME_SUBS.find((s) => s.key === sub)?.label ?? sub}`
  return t
}

const wordFiles = import.meta.glob<WordItem[]>('./words/*.json', { eager: true, import: 'default' })
const songFiles = import.meta.glob<Array<Omit<SongItem, 'id' | 'topic'>>>('./songs/*.json', { eager: true, import: 'default' })

export const WORDS: WordItem[] = Object.values(wordFiles).flat()

export const SONGS: SongItem[] = Object.entries(songFiles).flatMap(([path, list]) => {
  const topic = path.replace(/^.*\/(\w+)\.json$/, '$1') as TopicKey
  return list.map((s, i) => ({ ...s, topic, id: `${topic}-${String(i + 1).padStart(3, '0')}` }))
})

export type WordGame = 'charades' | 'pose' | 'drawing'

function matches(w: WordItem, topic: TopicChoice, sub: GameSub | null, game: WordGame) {
  if (!w.games.includes(game)) return false
  if (topic === 'random') return true
  if (w.topic !== topic) return false
  return !sub || w.sub === sub
}

export function remainingWords(topic: TopicChoice, sub: GameSub | null, game: WordGame, used: readonly string[]) {
  const u = new Set(used)
  return WORDS.filter((w) => matches(w, topic, sub, game) && !u.has(w.id)).length
}

/**
 * 제시어 뽑기. 이미 나온 단어는 제외.
 * 주제 단어가 다 떨어지면 전체 주제에서, 그것도 없으면 null.
 */
export function pickWord(
  topic: TopicChoice,
  sub: GameSub | null,
  game: WordGame,
  used: readonly string[],
): { word: WordItem; fallback: boolean } | null {
  const u = new Set(used)
  const pool = WORDS.filter((w) => matches(w, topic, sub, game) && !u.has(w.id))
  if (pool.length > 0) return { word: pool[Math.floor(Math.random() * pool.length)], fallback: false }
  const any = WORDS.filter((w) => w.games.includes(game) && !u.has(w.id))
  if (any.length > 0) return { word: any[Math.floor(Math.random() * any.length)], fallback: true }
  return null
}

/**
 * 노래 후보 목록: 주제 곡(미사용) 셔플 → 부족하면 다른 주제 곡으로 채움.
 * 재생 불가 곡 자동 스킵에 대비해 넉넉히 반환.
 */
export function buildSongQueue(topic: TopicChoice, used: readonly string[]): string[] {
  // 같은 곡이 여러 주제에 있을 수 있으므로 제목+가수 기준으로 중복 제거
  const usedKeys = new Set(used.map((id) => songById(id)).filter(Boolean).map((s) => songKey(s!)))
  const fresh = SONGS.filter((s) => !usedKeys.has(songKey(s)))
  const ordered =
    topic === 'random'
      ? shuffle(fresh)
      : [...shuffle(fresh.filter((s) => s.topic === topic)), ...shuffle(fresh.filter((s) => s.topic !== topic))]
  const seen = new Set<string>()
  return ordered.filter((s) => (seen.has(songKey(s)) ? false : (seen.add(songKey(s)), true))).map((s) => s.id)
}

export function songKey(s: Pick<SongItem, 'title' | 'artist'>): string {
  return `${s.title}|${s.artist}`.toLowerCase()
}

export function songById(id: string): SongItem | undefined {
  return SONGS.find((s) => s.id === id)
}
