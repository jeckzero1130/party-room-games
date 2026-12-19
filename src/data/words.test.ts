import { describe, expect, it } from 'vitest'
import { WORDS, pickWord, remainingWords, type WordGame } from './index'

/** 한 게임에서 주제 단어를 끝까지 뽑기 (주제가 바닥나면 다른 주제로 넘어가기 전에 멈춤) */
function drainTopic(game: WordGame, sub: 'apex', used: string[]) {
  const words: string[] = []
  for (;;) {
    const r = pickWord('game', sub, game, used)
    if (!r || r.fallback) break
    words.push(r.word.word)
    used.push(r.word.id)
  }
  return words
}

describe('제시어 사용 기록은 게임별로 독립', () => {
  it('같은 게임 안에서는 같은 제시어(같은 글자 포함)가 다시 나오지 않는다', () => {
    for (const game of ['charades', 'pose', 'drawing'] as WordGame[]) {
      const used: string[] = []
      const seen = new Set<string>()
      for (let i = 0; i < 3000; i++) {
        const r = pickWord('random', null, game, used)
        if (!r) break
        expect(seen.has(r.word.word), `${game} 중복: ${r.word.word}`).toBe(false)
        seen.add(r.word.word)
        used.push(r.word.id)
      }
      expect(seen.size).toBeGreaterThan(100)
    }
  })

  it('몸으로 말해요에서 에이펙스 제시어를 모두 써도 포즈에서는 모두 미사용 상태', () => {
    const charadesUsed: string[] = []
    const poseUsed: string[] = []
    const total = remainingWords('game', 'apex', 'pose', poseUsed)
    const c = drainTopic('charades', 'apex', charadesUsed)
    expect(c.length).toBeGreaterThanOrEqual(100)
    expect(remainingWords('game', 'apex', 'charades', charadesUsed)).toBe(0)
    // 포즈의 사용 기록은 비어 있으므로 그대로
    expect(remainingWords('game', 'apex', 'pose', poseUsed)).toBe(total)
    // 포즈에서도 몸으로 말해요에서 나온 단어들을 다시 출제할 수 있다 (게임 간 중복 허용)
    const p = drainTopic('pose', 'apex', poseUsed)
    expect(new Set(p)).toEqual(new Set(c))
  })

  it('같은 게임 안에서는 다른 주제에 있는 같은 글자의 제시어도 사용된 것으로 본다', () => {
    const ashes = WORDS.filter((x) => x.word === '헤드샷')
    expect(ashes.length).toBeGreaterThan(1)
    for (let i = 0; i < 50; i++) {
      expect(pickWord('game', null, 'charades', [ashes[0].id])?.word.word).not.toBe('헤드샷')
    }
  })
})
