import { useRef, useState } from 'react'
import { useSession } from '../store/session'
import { useCountdown } from '../lib/useCountdown'
import { playSfx, vibrate } from '../lib/audio'
import { BigTimer, TurnDone, TurnIntro, WordChips } from './common'
import { useWordPicker, type TurnProps } from './useWordPicker'
import { Btn } from '../components/ui'
import type { WordItem } from '../types'
import { useT, wordText } from '../i18n'

const DURATION = 60

export default function Charades({ teamId, index, isLast, onTurnEnd }: TurnProps) {
  const team = useSession((s) => s.teams.find((t) => t.id === teamId))!
  const addScore = useSession((s) => s.addScore)
  const { t, lang } = useT()
  const pick = useWordPicker('charades')
  const [phase, setPhase] = useState<'intro' | 'play' | 'done'>('intro')
  const [word, setWord] = useState<WordItem | null>(null)
  const [log, setLog] = useState<Array<{ word: string; ok: boolean }>>([])
  const [flash, setFlash] = useState<'ok' | 'pass' | null>(null)
  const flashTimer = useRef(0)

  const timer = useCountdown(
    DURATION * 1000,
    () => {
      playSfx('end')
      vibrate([200, 100, 200])
      setPhase('done')
    },
    (sec) => {
      if (sec <= 5) playSfx('tick')
    },
  )

  const start = () => {
    setWord(pick())
    setLog([])
    setPhase('play')
    playSfx('go')
    timer.start()
  }

  const next = (ok: boolean) => {
    if (!word) return
    if (ok) {
      addScore(team.id, 'charades', 1, word.word)
      playSfx('correct')
      vibrate(30)
    } else playSfx('pass')
    setLog((l) => [...l, { word: wordText(word, lang), ok }])
    setFlash(ok ? 'ok' : 'pass')
    clearTimeout(flashTimer.current)
    flashTimer.current = window.setTimeout(() => setFlash(null), 350)
    const w = pick()
    setWord(w)
    if (!w) {
      timer.stop()
      setPhase('done')
    }
  }

  if (phase === 'intro')
    return (
      <TurnIntro
        team={team}
        index={index}
        onStart={start}
        info={
          <>
            {t('chInfo1')} <b className="text-ink">{t('seconds', { n: DURATION })}</b>
            <br />
            {t('chInfo2')}
          </>
        }
      />
    )

  if (phase === 'done') {
    const score = log.filter((l) => l.ok).length
    return (
      <TurnDone team={team} score={score} isLast={isLast} onNext={onTurnEnd} detail={t('chDetail', { ok: score, pass: log.length - score })}>
        <WordChips items={log} />
      </TurnDone>
    )
  }

  const correct = log.filter((l) => l.ok).length
  return (
    <div className="flex flex-1 flex-col gap-4 py-2">
      <BigTimer seconds={timer.secondsLeft} total={DURATION} />
      <div className="flex items-center justify-between text-2xl font-bold">
        <span>{t('teamSuffix', { name: team.name })}</span>
        <span className="text-good">{t('correctCount', { n: correct })}</span>
      </div>
      <button
        type="button"
        aria-label={t('wordAria', { word: word ? wordText(word, lang) : '' })}
        className={`relative flex min-h-[26dvh] flex-1 flex-col sm:min-h-[40dvh] items-center justify-center rounded-[2.5rem] border-4 p-6 transition ${
          flash === 'ok' ? 'border-good bg-good/20' : flash === 'pass' ? 'border-muted bg-surface-2' : 'border-neon-pink bg-surface'
        }`}
        onContextMenu={(e) => e.preventDefault()}
      >
        {!word ? (
          <span className="text-4xl font-black">{t('noWord')}</span>
        ) : (
          <>
            <span className="text-7xl sm:text-8xl" aria-hidden>
              {word.emoji}
            </span>
            <span className="mt-4 break-keep text-center text-6xl font-black leading-tight sm:text-8xl">{wordText(word, lang)}</span>
          </>
        )}
      </button>
      <div className="grid grid-cols-2 gap-4">
        <Btn size="xl" variant="secondary" onClick={() => next(false)} aria-label={t('passAria')}>
          {t('pass')}
        </Btn>
        <Btn size="xl" variant="good" onClick={() => next(true)} aria-label={t('correctAria')}>
          {t('correctPlus')}
        </Btn>
      </div>
    </div>
  )
}
