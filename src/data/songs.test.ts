import { describe, expect, it } from 'vitest'
import { SONGS, SONG_TOPICS, buildSongQueue, songKey } from './index'
import { songText } from '../i18n'

describe('노래 데이터', () => {
  it('노래 주제마다 50곡 이상, 다른 주제 파일은 없음', () => {
    const keys = new Set(SONG_TOPICS.map((t) => t.key))
    for (const s of SONGS) expect(keys.has(s.topic), `알 수 없는 주제: ${s.topic}`).toBe(true)
    for (const t of SONG_TOPICS) expect(SONGS.filter((s) => s.topic === t.key).length, t.key).toBeGreaterThanOrEqual(50)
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

  it('일본어(가나·한자) 제목에는 한국어 발음이 있고, 한국어 화면에서 괄호로 함께 표시', () => {
    const jp = /[\u3040-\u30ff\u4e00-\u9fff]/
    const hangul = /[\uac00-\ud7a3]/
    for (const s of SONGS) {
      if (jp.test(s.title) && !hangul.test(s.title)) expect(s.ko?.title, `한국어 발음 없음: ${s.title}`).toBeTruthy()
    }
    const s = SONGS.find((x) => x.title === '紅蓮華')!
    expect(songText(s, 'ko').title).toBe('紅蓮華 (구렌게)')
    expect(songText(s, 'ja').title).toBe('紅蓮華')
    const plain = SONGS.find((x) => x.title === 'Lemon')!
    expect(songText(plain, 'ko').title).toBe('Lemon')
  })

  it('주제를 고르면 그 주제 곡부터 나옴', () => {
    const q = buildSongQueue('trot', [])
    const first = SONGS.filter((s) => s.topic === 'trot').length
    expect(q.slice(0, first).every((id) => id.startsWith('trot-'))).toBe(true)
  })
})
