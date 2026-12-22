import type { GameSub, SongItem, SongTopic, SongTopicChoice, TopicChoice, TopicKey, WordItem } from '../types'
import { shuffle } from '../lib/shuffle'

export const TOPICS: Array<{ key: TopicKey; emoji: string }> = [
  { key: 'game', emoji: '🎮' },
  { key: 'movie', emoji: '🎬' },
  { key: 'idol', emoji: '🎤' },
  { key: 'animal', emoji: '🐾' },
  { key: 'food', emoji: '🍕' },
  { key: 'sports', emoji: '⚽' },
  { key: 'job', emoji: '👩‍🚒' },
]

/** 노래 맞추기 주제 (src/data/songs/{key}.json) */
export const SONG_TOPICS: Array<{ key: SongTopic; emoji: string }> = [
  { key: 'gameost', emoji: '🎮' },
  { key: 'idol', emoji: '🎤' },
  { key: 'ballad', emoji: '🎹' },
  { key: 'ballad7080', emoji: '📻' },
  { key: 'hiphop', emoji: '🎧' },
  { key: 'trot', emoji: '🎺' },
  { key: 'pop', emoji: '🌎' },
  { key: 'jpop', emoji: '🗾' },
  { key: 'anime', emoji: '📺' },
  { key: 'kids', emoji: '🧸' },
]

export const GAME_SUBS: Array<{ key: GameSub; emoji: string }> = [
  { key: 'apex', emoji: '🪂' },
  { key: 'overwatch', emoji: '🛡️' },
  { key: 'lol', emoji: '⚔️' },
  { key: 'valorant', emoji: '🎯' },
  { key: 'general', emoji: '🕹️' },
]

const wordFiles = import.meta.glob<WordItem[]>('./words/*.json', { eager: true, import: 'default' })
const songFiles = import.meta.glob<Array<Omit<SongItem, 'id' | 'topic'>>>('./songs/*.json', { eager: true, import: 'default' })

export const WORDS: WordItem[] = Object.values(wordFiles).flat()

export const SONGS: SongItem[] = Object.entries(songFiles).flatMap(([path, list]) => {
  const topic = path.replace(/^.*\/(\w+)\.json$/, '$1') as SongTopic
  return list.map((s, i) => ({ ...s, topic, id: `${topic}-${String(i + 1).padStart(3, '0')}` }))
})

export type WordGame = 'charades' | 'pose' | 'drawing'

function matches(w: WordItem, topic: TopicChoice, sub: GameSub | null, game: WordGame) {
  if (!w.games.includes(game)) return false
  if (topic === 'random') return true
  if (w.topic !== topic) return false
  return !sub || w.sub === sub
}

const norm = (t: string) => t.toLowerCase().replace(/[\s·.\-()（）]/g, '')
const wordKeys = (w: WordItem) => [norm(w.word), norm(w.en), norm(w.ja)]

/**
 * 이미 나온 제시어인지 판단하는 함수. used에는 '해당 게임'의 사용 기록만 넘긴다 (게임별 독립 관리).
 * id가 달라도 글자가 같은 제시어(다른 주제의 같은 단어)도 같은 게임 안에서는 제외.
 */
export function usedChecker(used: readonly string[]) {
  const ids = new Set(used)
  const keys = new Set<string>()
  for (const w of WORDS) if (ids.has(w.id)) for (const k of wordKeys(w)) keys.add(k)
  return (w: WordItem) => ids.has(w.id) || wordKeys(w).some((k) => keys.has(k))
}

export function remainingWords(topic: TopicChoice, sub: GameSub | null, game: WordGame, used: readonly string[]) {
  const isUsed = usedChecker(used)
  return WORDS.filter((w) => matches(w, topic, sub, game) && !isUsed(w)).length
}

/**
 * 제시어 뽑기. used(이 게임에서 이미 나온 단어)는 제외.
 * 주제 단어가 다 떨어지면 전체 주제에서, 그것도 없으면 null.
 */
export function pickWord(
  topic: TopicChoice,
  sub: GameSub | null,
  game: WordGame,
  used: readonly string[],
): { word: WordItem; fallback: boolean } | null {
  const isUsed = usedChecker(used)
  const pool = WORDS.filter((w) => matches(w, topic, sub, game) && !isUsed(w))
  if (pool.length > 0) return { word: pool[Math.floor(Math.random() * pool.length)], fallback: false }
  const any = WORDS.filter((w) => w.games.includes(game) && !isUsed(w))
  if (any.length > 0) return { word: any[Math.floor(Math.random() * any.length)], fallback: true }
  return null
}

/**
 * 노래 후보 목록: 주제 곡(미사용) 셔플 → 부족하면 다른 주제 곡으로 채움.
 * 재생 불가 곡 자동 스킵에 대비해 넉넉히 반환.
 */
export function buildSongQueue(topic: SongTopicChoice, used: readonly string[]): string[] {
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
