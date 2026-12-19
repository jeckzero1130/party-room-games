import { useRef, useState } from 'react'
import { useSession } from '../store/session'
import { useSettings } from '../store/settings'
import { useCountdown } from '../lib/useCountdown'
import { playSfx, vibrate } from '../lib/audio'
import { BigTimer, TurnDone, TurnIntro, WordChips } from './common'
import { useWordPicker, type TurnProps } from './useWordPicker'
import { Btn } from '../components/ui'
import type { WordItem } from '../types'

const DURATION = 60

export default function Charades({ teamId, index, isLast, onTurnEnd }: TurnProps) {
  const team = useSession((s) => s.teams.find((t) => t.id === teamId))!
  const addScore = useSession((s) => s.addScore)
  const revealMode = useSettings((s) => s.revealMode)
  const pick = useWordPicker('charades')
  const [phase, setPhase] = useState<'intro' | 'play' | 'done'>('intro')
  const [word, setWord] = useState<WordItem | null>(null)
  const [log, setLog] = useState<Array<{ word: string; ok: boolean }>>([])
  const [holding, setHolding] = useState(false)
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
    setLog((l) => [...l, { word: word.word, ok }])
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
            설명할 사람 한 명이 화면을 들고, 나머지는 맞혀요. <b className="text-ink">{DURATION}초!</b>
            <br />
            {revealMode === 'hold' ? '제시어는 설명하는 사람이 화면을 누르고 있는 동안만 보여요.' : '시작하면 바로 제시어가 공개돼요.'}
          </>
        }
      />
    )

  if (phase === 'done') {
    const score = log.filter((l) => l.ok).length
    return (
      <TurnDone team={team} score={score} isLast={isLast} onNext={onTurnEnd} detail={`정답 ${score}개 · 패스 ${log.length - score}개`}>
        <WordChips items={log} />
      </TurnDone>
    )
  }

  const visible = revealMode === 'auto' || holding
  const correct = log.filter((l) => l.ok).length
  return (
    <div className="flex flex-1 flex-col gap-4 py-2">
      <BigTimer seconds={timer.secondsLeft} total={DURATION} />
      <div className="flex items-center justify-between text-2xl font-bold">
        <span>{team.name} 팀</span>
        <span className="text-good">정답 {correct}</span>
      </div>
      <button
        type="button"
        aria-label={visible ? `제시어 ${word?.word ?? ''}` : '누르고 있는 동안 제시어 보기'}
        className={`relative flex min-h-[26dvh] flex-1 flex-col sm:min-h-[40dvh] items-center justify-center rounded-[2.5rem] border-4 p-6 transition ${
          flash === 'ok' ? 'border-good bg-good/20' : flash === 'pass' ? 'border-muted bg-surface-2' : 'border-neon-pink bg-surface'
        }`}
        onPointerDown={() => setHolding(true)}
        onPointerUp={() => setHolding(false)}
        onPointerLeave={() => setHolding(false)}
        onPointerCancel={() => setHolding(false)}
        onContextMenu={(e) => e.preventDefault()}
      >
        {!word ? (
          <span className="text-4xl font-black">제시어가 없어요</span>
        ) : visible ? (
          <>
            <span className="text-7xl sm:text-8xl" aria-hidden>
              {word.emoji}
            </span>
            <span className="mt-4 break-keep text-center text-6xl font-black leading-tight sm:text-8xl">{word.word}</span>
          </>
        ) : (
          <>
            <span className="text-7xl" aria-hidden>
              🙈
            </span>
            <span className="mt-4 text-4xl font-black text-muted">누르고 있는 동안 보기</span>
          </>
        )}
      </button>
      <div className="grid grid-cols-2 gap-4">
        <Btn size="xl" variant="secondary" onClick={() => next(false)} aria-label="패스, 다음 제시어">
          패스 ⏭
        </Btn>
        <Btn size="xl" variant="good" onClick={() => next(true)} aria-label="정답, 1점 추가">
          정답 +1 ⭕
        </Btn>
      </div>
    </div>
  )
}
