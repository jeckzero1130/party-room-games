import { useState } from 'react'
import { useSession } from '../store/session'
import { useCountdown } from '../lib/useCountdown'
import { playSfx, vibrate } from '../lib/audio'
import { TurnDone, TurnIntro, WordChips } from './common'
import { useWordPicker, type TurnProps } from './useWordPicker'
import { Btn } from '../components/ui'
import type { WordItem } from '../types'
import { useT, wordText } from '../i18n'

const CHANCES = 5
const COUNT = 5

export default function TelepathyPose({ teamId, index, isLast, onTurnEnd }: TurnProps) {
  const team = useSession((s) => s.teams.find((t) => t.id === teamId))!
  const addScore = useSession((s) => s.addScore)
  const pick = useWordPicker('pose')
  const { t, lang } = useT()
  const [phase, setPhase] = useState<'intro' | 'word' | 'count' | 'stop' | 'done'>('intro')
  const [word, setWord] = useState<WordItem | null>(null)
  const [log, setLog] = useState<Array<{ word: string; ok: boolean }>>([])

  const timer = useCountdown(
    COUNT * 1000,
    () => {
      playSfx('go')
      vibrate([300])
      setPhase('stop')
    },
    () => playSfx('tick'),
  )

  const nextWord = () => {
    const w = pick()
    if (!w) {
      setPhase('done')
      return
    }
    setWord(w)
    setPhase('word')
  }

  const judge = (ok: boolean) => {
    if (!word) return
    if (ok) {
      addScore(team.id, 'pose', 1, word.word)
      playSfx('correct')
    } else playSfx('wrong')
    const l = [...log, { word: wordText(word, lang), ok }]
    setLog(l)
    if (l.length >= CHANCES) {
      playSfx('end')
      setPhase('done')
    } else nextWord()
  }

  if (phase === 'intro')
    return (
      <TurnIntro
        team={team}
        index={index}
        onStart={nextWord}
        info={
          <>
            {t('poseInfo1', { n: COUNT })}
            <br />
            {t('poseInfo2', { n: CHANCES })}
          </>
        }
      />
    )

  if (phase === 'done') {
    const score = log.filter((l) => l.ok).length
    return (
      <TurnDone team={team} score={score} isLast={isLast} onNext={onTurnEnd} detail={t('poseDetail', { total: CHANCES, n: score })}>
        <WordChips items={log} />
      </TurnDone>
    )
  }

  const round = log.length + 1
  return (
    <div className="flex flex-1 flex-col gap-4 py-2">
      <div className="flex items-center justify-between text-2xl font-bold">
        <span>{t('teamSuffix', { name: team.name })}</span>
        <span>
          {t('roundOf', { n: round, total: CHANCES })} · <span className="text-good">{t('successCount', { n: log.filter((l) => l.ok).length })}</span>
        </span>
      </div>
      <div className="flex min-h-[22dvh] flex-col items-center justify-center rounded-[2.5rem] border-4 border-neon-violet sm:min-h-[30dvh] bg-surface p-6 text-center">
        {word && phase === 'word' && (
          <>
            <span className="text-6xl sm:text-7xl" aria-hidden>
              🙈
            </span>
            <span className="mt-3 break-keep text-3xl font-black text-muted sm:text-4xl">{t('poseHidden')}</span>
          </>
        )}
        {word && phase !== 'word' && (
          <>
            <span className="animate-pop text-6xl sm:text-7xl" aria-hidden>
              {word.emoji}
            </span>
            <span className="mt-3 break-keep text-5xl font-black sm:text-7xl">{wordText(word, lang)}</span>
          </>
        )}
      </div>

      {phase === 'word' && (
        <Btn
          size="xl"
          onClick={() => {
            playSfx('tick')
            timer.start()
            setPhase('count')
          }}
        >
          {t('poseStart')}
        </Btn>
      )}
      {phase === 'count' && (
        <div className="flex flex-1 items-center justify-center" aria-live="assertive">
          <span key={timer.secondsLeft} className="animate-pop text-[10rem] font-black leading-none text-neon-amber sm:text-[14rem]">
            {timer.secondsLeft}
          </span>
        </div>
      )}
      {phase === 'stop' && (
        <>
          <div className="flex animate-pop items-center justify-center" aria-live="assertive">
            <span className="text-8xl font-black text-bad sm:text-9xl">STOP!</span>
          </div>
          <p className="text-center text-xl text-muted">{t('poseJudge')}</p>
          <div className="grid grid-cols-2 gap-4">
            <Btn size="xl" variant="secondary" onClick={() => judge(false)} aria-label={t('differentAria')}>
              {t('different')}
            </Btn>
            <Btn size="xl" variant="good" onClick={() => judge(true)} aria-label={t('sameAria')}>
              {t('same')}
            </Btn>
          </div>
        </>
      )}
    </div>
  )
}
