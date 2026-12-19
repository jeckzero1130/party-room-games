import { useRef, useState } from 'react'
import { useSession } from '../store/session'
import { useCountdown } from '../lib/useCountdown'
import { playSfx, vibrate } from '../lib/audio'
import { TurnDone, TurnIntro, WordChips } from './common'
import { useWordPicker, type TurnProps } from './useWordPicker'
import { Btn } from '../components/ui'
import { DarkCanvas, type Stroke } from './DarkCanvas'
import type { WordItem } from '../types'
import { useT, wordText } from '../i18n'
import { toast } from '../components/Dialog'

const CHANCES = 5
const DRAW_SEC = 10

export default function DarkDrawing({ teamId, index, isLast, onTurnEnd }: TurnProps) {
  const team = useSession((s) => s.teams.find((t) => t.id === teamId))!
  const addScore = useSession((s) => s.addScore)
  const pick = useWordPicker('drawing')
  const { t, lang } = useT()
  const [passUsed, setPassUsed] = useState(false)
  const [phase, setPhase] = useState<'intro' | 'peek' | 'draw' | 'reveal' | 'done'>('intro')
  const [word, setWord] = useState<WordItem | null>(null)
  const [peeked, setPeeked] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [showAnswer, setShowAnswer] = useState(false)
  const [log, setLog] = useState<Array<{ word: string; ok: boolean }>>([])
  const strokes = useRef<Stroke[]>([])

  const timer = useCountdown(
    DRAW_SEC * 1000,
    () => {
      playSfx('reveal')
      vibrate([100, 50, 100])
      setPhase('reveal')
    },
    (sec) => sec <= 3 && playSfx('tick'),
  )

  const nextWord = () => {
    const w = pick()
    if (!w) {
      setPhase('done')
      return
    }
    setWord(w)
    setPeeked(false)
    setRevealed(false)
    setShowAnswer(false)
    strokes.current = []
    setPhase('peek')
  }

  const judge = (ok: boolean) => {
    if (!word) return
    if (ok) {
      addScore(team.id, 'drawing', 1, word.word)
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
            {t('drInfo1', { n: DRAW_SEC })}
            <br />
            {t('drInfo2', { n: CHANCES })}
            <br />
            {t('drInfo3')}
          </>
        }
      />
    )

  if (phase === 'done') {
    const score = log.filter((l) => l.ok).length
    return (
      <TurnDone team={team} score={score} isLast={isLast} onNext={onTurnEnd} detail={t('drDetail', { total: CHANCES, n: score })}>
        <WordChips items={log} />
      </TurnDone>
    )
  }

  const round = log.length + 1
  const header = (
    <div className="flex items-center justify-between gap-3 text-2xl font-bold">
      <span>{t('teamSuffix', { name: team.name })}</span>
      <span>
        {t('roundOf', { n: round, total: CHANCES })} · <span className="text-good">{t('correctCount', { n: log.filter((l) => l.ok).length })}</span>
      </span>
    </div>
  )

  if (phase === 'peek')
    return (
      <div className="flex flex-1 flex-col gap-4 py-2">
        {header}
        <div className="flex flex-1 flex-col items-center justify-center gap-6 rounded-[2.5rem] border-4 border-dashed border-line bg-surface p-6 text-center">
          {!peeked ? (
            <>
              <span className="text-7xl" aria-hidden>
                🤫
              </span>
              <p className="text-3xl font-black sm:text-4xl">{t('drOnlyDrawer')}</p>
              <Btn size="lg" variant="secondary" onClick={() => setPeeked(true)}>
                {t('drTapToSee')}
              </Btn>
            </>
          ) : (
            <>
              <span className="text-7xl" aria-hidden>
                {word?.emoji}
              </span>
              <p className="break-keep text-6xl font-black sm:text-7xl">{word ? wordText(word, lang) : ''}</p>
              <div className="flex flex-wrap justify-center gap-3">
                <Btn size="lg" variant="secondary" onClick={() => setPeeked(false)}>
                  {t('drHideAgain')}
                </Btn>
                <Btn
                  size="lg"
                  variant="secondary"
                  disabled={passUsed}
                  aria-label={t('drPassAria')}
                  onClick={() => {
                    const w = pick()
                    if (!w) return
                    setPassUsed(true)
                    setWord(w)
                    playSfx('pass')
                    toast(t('drPassToast'))
                  }}
                >
                  {passUsed ? t('drPassUsed') : t('drPass')}
                </Btn>
              </div>
            </>
          )}
        </div>
        <Btn
          size="xl"
          disabled={!peeked}
          onClick={() => {
            setPeeked(false)
            strokes.current = []
            setPhase('draw')
            playSfx('go')
            timer.start()
          }}
        >
          {peeked ? t('drStart', { n: DRAW_SEC }) : t('drCheckFirst')}
        </Btn>
      </div>
    )

  return (
    <div className="flex flex-1 flex-col gap-3 py-2">
      {header}
      {phase === 'draw' ? (
        <div className="flex items-center justify-between rounded-2xl bg-surface-2 px-4 py-2">
          <span className="text-xl font-bold text-muted">{t('drDrawing')}</span>
          <span className={`text-5xl font-black tabular-nums ${timer.secondsLeft <= 3 ? 'text-bad' : ''}`} role="timer">
            {timer.secondsLeft}
          </span>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-surface-2 px-4 py-2">
          <span className="text-xl font-bold">{t('drLit')}</span>
          <button
            type="button"
            className="min-h-12 rounded-xl px-3 text-xl font-black underline decoration-dotted"
            onClick={() => setShowAnswer((v) => !v)}
            aria-label={t('drWordToggleAria')}
          >
            {showAnswer ? t('drWordIs', { word: word ? wordText(word, lang) : '' }) : t('drShowWord')}
          </button>
        </div>
      )}
      <div className="relative min-h-[40dvh] flex-1">
        <div className="absolute inset-0">
          <DarkCanvas mode={phase === 'draw' ? 'draw' : 'reveal'} strokesRef={strokes} onRevealDone={() => setRevealed(true)} />
        </div>
      </div>
      {phase === 'reveal' && (
        <div className="grid grid-cols-2 gap-4">
          <Btn size="xl" variant="secondary" onClick={() => judge(false)} disabled={!revealed} aria-label={t('wrongAria')}>
            {t('wrong')}
          </Btn>
          <Btn size="xl" variant="good" onClick={() => judge(true)} disabled={!revealed} aria-label={t('correctAria')}>
            {t('correctPlus')}
          </Btn>
        </div>
      )}
    </div>
  )
}
