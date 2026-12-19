import { useCallback } from 'react'
import { useSession } from '../store/session'
import { pickWord, type WordGame } from '../data'
import type { WordItem } from '../types'
import { toast } from '../components/Dialog'

/** 세션 내 중복 없이 제시어 뽑기. 뽑는 즉시 '사용됨' 처리. */
export function useWordPicker(game: WordGame) {
  const markWordUsed = useSession((s) => s.markWordUsed)
  return useCallback((): WordItem | null => {
    const { play, usedWords } = useSession.getState()
    if (!play) return null
    const r = pickWord(play.topic, play.sub, game, usedWords)
    if (!r) {
      toast('제시어를 모두 사용했어요!')
      return null
    }
    if (r.fallback) toast('이 주제 제시어를 다 써서 다른 주제에서 출제해요')
    markWordUsed(r.word.id)
    return r.word
  }, [game, markWordUsed])
}

export interface TurnProps {
  teamId: string
  index: number
  isLast: boolean
  onTurnEnd: () => void
}
