import { useRef, useState } from 'react'
import { useSession } from '../store/session'
import { useCountdown } from '../lib/useCountdown'
import { playSfx, vibrate } from '../lib/audio'
import { TurnDone, TurnIntro, WordChips } from './common'
import { useWordPicker, type TurnProps } from './useWordPicker'
import { Btn } from '../components/ui'
import { DarkCanvas, type Stroke } from './DarkCanvas'
import type { WordItem } from '../types'

const CHANCES = 5
const DRAW_SEC = 10

export default function DarkDrawing({ teamId, index, isLast, onTurnEnd }: TurnProps) {
  const team = useSession((s) => s.teams.find((t) => t.id === teamId))!
  const addScore = useSession((s) => s.addScore)
  const pick = useWordPicker('drawing')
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
    const l = [...log, { word: word.word, ok }]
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
            그리는 사람 한 명이 제시어를 몰래 보고 <b className="text-ink">{DRAW_SEC}초</b> 동안 그려요.
            <br />
            어둠 속이라 선이 보이지 않아요! 기회는 {CHANCES}번.
          </>
        }
      />
    )

  if (phase === 'done') {
    const score = log.filter((l) => l.ok).length
    return (
      <TurnDone team={team} score={score} isLast={isLast} onNext={onTurnEnd} detail={`${CHANCES}번 중 ${score}번 정답`}>
        <WordChips items={log} />
      </TurnDone>
    )
  }

  const round = log.length + 1
  const header = (
    <div className="flex items-center justify-between gap-3 text-2xl font-bold">
      <span>{team.name} 팀</span>
      <span>
        {round} / {CHANCES}번째 · <span className="text-good">정답 {log.filter((l) => l.ok).length}</span>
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
              <p className="text-3xl font-black sm:text-4xl">그리는 사람만 보세요!</p>
              <Btn size="lg" variant="secondary" onClick={() => setPeeked(true)}>
                👀 탭하여 제시어 보기
              </Btn>
            </>
          ) : (
            <>
              <span className="text-7xl" aria-hidden>
                {word?.emoji}
              </span>
              <p className="break-keep text-6xl font-black sm:text-7xl">{word?.word}</p>
              <Btn size="lg" variant="secondary" onClick={() => setPeeked(false)}>
                🙈 다시 가리기
              </Btn>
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
          {peeked ? `불 끄고 그리기 시작 (${DRAW_SEC}초) 🌑` : '먼저 제시어를 확인하세요'}
        </Btn>
      </div>
    )

  return (
    <div className="flex flex-1 flex-col gap-3 py-2">
      {header}
      {phase === 'draw' ? (
        <div className="flex items-center justify-between rounded-2xl bg-surface-2 px-4 py-2">
          <span className="text-xl font-bold text-muted">🌑 어둠 속에서 그리는 중…</span>
          <span className={`text-5xl font-black tabular-nums ${timer.secondsLeft <= 3 ? 'text-bad' : ''}`} role="timer">
            {timer.secondsLeft}
          </span>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-surface-2 px-4 py-2">
          <span className="text-xl font-bold">💡 불이 켜졌어요! 무엇일까요?</span>
          <button
            type="button"
            className="min-h-12 rounded-xl px-3 text-xl font-black underline decoration-dotted"
            onClick={() => setShowAnswer((v) => !v)}
            aria-label="제시어 보기/숨기기"
          >
            {showAnswer ? `제시어: ${word?.word}` : '제시어 보기 👆'}
          </button>
        </div>
      )}
      <div className="relative min-h-[45dvh] flex-1">
        <div className="absolute inset-0">
          <DarkCanvas mode={phase === 'draw' ? 'draw' : 'reveal'} strokesRef={strokes} onRevealDone={() => setRevealed(true)} />
        </div>
      </div>
      {phase === 'reveal' && (
        <div className="grid grid-cols-2 gap-4">
          <Btn size="xl" variant="secondary" onClick={() => judge(false)} disabled={!revealed} aria-label="오답">
            오답 ✖
          </Btn>
          <Btn size="xl" variant="good" onClick={() => judge(true)} disabled={!revealed} aria-label="정답, 1점 추가">
            정답 +1 ⭕
          </Btn>
        </div>
      )}
    </div>
  )
}
