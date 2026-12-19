import { useCallback } from 'react'
import { useSession } from '../store/session'
import { pickWord, type WordGame } from '../data'
import type { TopicChoice, WordItem } from '../types'
import { toast } from '../components/Dialog'
import { tNow } from '../i18n'

/** 같은 게임 안에서 중복 없이 제시어 뽑기 (다른 게임의 사용 기록과는 무관). 뽑는 즉시 '사용됨' 처리. */
export function useWordPicker(game: WordGame) {
  const markWordUsed = useSession((s) => s.markWordUsed)
  return useCallback((): WordItem | null => {
    const { play, usedWords } = useSession.getState()
    if (!play) return null
    const r = pickWord(play.topic as TopicChoice, play.sub, game, usedWords[game])
    if (!r) {
      toast(tNow('wordsExhausted'))
      return null
    }
    if (r.fallback) toast(tNow('wordsFallback'))
    markWordUsed(game, r.word.id)
    return r.word
  }, [game, markWordUsed])
}

export interface TurnProps {
  teamId: string
  index: number
  isLast: boolean
  onTurnEnd: () => void
}
