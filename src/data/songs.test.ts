import { describe, expect, it } from 'vitest'
import { SONGS, SONG_TOPICS, buildSongQueue, songKey } from './index'

describe('노래 데이터', () => {
  it('노래 주제마다 30곡 이상, 다른 주제 파일은 없음', () => {
    const keys = new Set(SONG_TOPICS.map((t) => t.key))
    for (const s of SONGS) expect(keys.has(s.topic), `알 수 없는 주제: ${s.topic}`).toBe(true)
    for (const t of SONG_TOPICS) expect(SONGS.filter((s) => s.topic === t.key).length, t.key).toBeGreaterThanOrEqual(30)
  })

  it('모든 곡에 검색어와 trackId가 있고 같은 곡이 중복되지 않음', () => {
    const seen = new Set<string>()
    const ids = new Set<number>()
    for (const s of SONGS) {
      expect(s.itunesQuery.trim().length).toBeGreaterThan(0)
      expect(typeof s.trackId, s.title).toBe('number')
      expect(seen.has(songKey(s)), `중복: ${s.title}`).toBe(false)
      expect(ids.has(s.trackId!), `trackId 중복: ${s.title}`).toBe(false)
      seen.add(songKey(s))
      ids.add(s.trackId!)
    }
  })

  it('주제를 고르면 그 주제 곡부터 나옴', () => {
    const q = buildSongQueue('trot', [])
    const first = SONGS.filter((s) => s.topic === 'trot').length
    expect(q.slice(0, first).every((id) => id.startsWith('trot-'))).toBe(true)
  })
})
