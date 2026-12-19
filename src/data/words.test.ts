import { describe, expect, it } from 'vitest'
import { WORDS, pickWord, remainingWords, type WordGame } from './index'

describe('제시어 중복 방지', () => {
  it('여러 게임을 섞어 끝까지 뽑아도 같은 제시어(같은 글자 포함)가 다시 나오지 않는다', () => {
    const games: WordGame[] = ['charades', 'pose', 'drawing']
    const used: string[] = []
    const seen = new Set<string>()
    for (let i = 0; i < 5000; i++) {
      const r = pickWord('random', null, games[i % 3], used)
      if (!r) break
      expect(seen.has(r.word.word), `중복: ${r.word.word}`).toBe(false)
      seen.add(r.word.word)
      used.push(r.word.id)
    }
    expect(used.length).toBeGreaterThan(500)
  })

  it('몸으로 말해요에서 나온 제시어는 다른 게임 남은 수에서도 빠진다', () => {
    const w = WORDS.find((x) => x.games.includes('charades') && x.games.includes('pose'))!
    const before = remainingWords(w.topic, w.sub, 'pose', [])
    expect(remainingWords(w.topic, w.sub, 'pose', [w.id])).toBe(before - 1)
  })

  it('다른 주제에 같은 글자의 제시어가 있으면 그것도 사용된 것으로 본다', () => {
    const ashes = WORDS.filter((x) => x.word === '애쉬')
    expect(ashes.length).toBeGreaterThan(1)
    for (let i = 0; i < 50; i++) {
      const r = pickWord('game', null, 'charades', [ashes[0].id])
      expect(r?.word.word).not.toBe('애쉬')
    }
  })
})
