import { useEffect, useState, type ReactNode } from 'react'
import type { GameSub, PlayTopic, Team } from '../types'
import { Btn, TeamBadge } from '../components/ui'
import { TEAM_INK, teamColor } from '../lib/teamStyle'
import { topicLabel, useT } from '../i18n'
import { useSession } from '../store/session'
import { TopicGrid } from '../components/TopicGrid'
import { toast } from '../components/Dialog'
import { trackTopicChange } from '../lib/analytics'

/** "○○ 팀 차례!" 큰 안내 */
export function TurnIntro({
  team,
  index,
  info,
  onStart,
  startLabel,
  children,
}: {
  team: Team
  index: number
  info?: ReactNode
  onStart: () => void
  startLabel?: string
  children?: ReactNode
}) {
  const c = teamColor(team.color)
  const { t } = useT()
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 py-6 text-center">
      <div className="animate-pop">
        <TeamBadge team={team} index={index} size={88} />
      </div>
      <h2 className="animate-pop text-5xl font-black sm:text-7xl" style={{ color: c.bg }}>
        {t('turnTitle', { name: team.name })}
      </h2>
      <p className="text-2xl font-bold text-ink sm:text-3xl">{team.members.join(' · ')}</p>
      {info && <div className="max-w-2xl text-xl text-muted sm:text-2xl">{info}</div>}
      {children}
      {index > 0 && <TopicSwitch />}
      <Btn size="xl" className="mt-2 min-w-72" onClick={onStart} style={{ background: c.bg, color: TEAM_INK }}>
        {startLabel ?? t('start')}
      </Btn>
    </div>
  )
}

/** 팀 교대 시: 이전 팀 주제를 그대로 보여 주고, 원하면 시작 전에 바꿀 수 있게 */
function TopicSwitch() {
  const play = useSession((s) => s.play)
  const changeTopic = useSession((s) => s.changeTopic)
  const [open, setOpen] = useState(false)
  const { t } = useT()
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])
  if (!play) return null

  const choose = (topic: PlayTopic | 'random', sub: GameSub | null) => {
    setOpen(false)
    if (topic === play.topic && sub === play.sub) return
    changeTopic(topic as PlayTopic, sub)
    trackTopicChange(play.game, topic, sub)
    toast(t('topicChanged', { topic: topicLabel(t, topic as PlayTopic, sub) }))
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <span className="rounded-2xl bg-surface-2 px-4 py-2 text-xl font-bold">{t('turnTopic', { topic: topicLabel(t, play.topic, play.sub) })}</span>
        <Btn variant="secondary" onClick={() => setOpen(true)}>
          {t('changeTopicBtn')}
        </Btn>
      </div>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-start justify-center overflow-y-auto bg-black/80 p-4 sm:p-8" onClick={() => setOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="topic-switch-title"
            className="w-full max-w-5xl animate-pop rounded-3xl border-2 border-line bg-bg p-5 text-left shadow-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 id="topic-switch-title" className="text-3xl font-black">
                  {t('changeTopicTitle')}
                </h2>
                <p className="mt-1 text-lg text-muted">{t('changeTopicNote')}</p>
              </div>
              <Btn variant="secondary" onClick={() => setOpen(false)}>
                {t('cancel')}
              </Btn>
            </div>
            <TopicGrid game={play.game} onChoose={choose} current={{ topic: play.topic, sub: play.sub }} />
          </div>
        </div>
      )}
    </>
  )
}

/** 남은 시간 큰 숫자 */
export function BigTimer({ seconds, total, warnAt = 5 }: { seconds: number; total: number; warnAt?: number }) {
  const pct = total > 0 ? Math.max(0, Math.min(1, seconds / total)) : 0
  const warn = seconds <= warnAt
  const { t } = useT()
  return (
    <div className="flex items-center gap-4" role="timer" aria-live="off" aria-label={t('timeLeftAria', { n: seconds })}>
      <div className="h-5 flex-1 overflow-hidden rounded-full bg-surface-2">
        <div
          className={`h-full rounded-full transition-[width] duration-200 ${warn ? 'bg-bad' : 'bg-neon-cyan'}`}
          style={{ width: `${pct * 100}%` }}
        />
      </div>
      <span className={`w-28 text-right text-6xl font-black tabular-nums ${warn ? 'animate-pulse text-bad' : ''}`}>{seconds}</span>
    </div>
  )
}

/** 한 팀 차례 결과 */
export function TurnDone({
  team,
  score,
  detail,
  isLast,
  onNext,
  children,
}: {
  team: Team
  score: number
  detail?: ReactNode
  isLast: boolean
  onNext: () => void
  children?: ReactNode
}) {
  const c = teamColor(team.color)
  const { t } = useT()
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 py-6 text-center">
      <p className="text-3xl font-bold text-muted">{t('timeUp')}</p>
      <h2 className="text-4xl font-black sm:text-5xl" style={{ color: c.bg }}>
        {t('teamSuffix', { name: team.name })}
      </h2>
      <p className="animate-pop text-7xl font-black sm:text-8xl">{t('plusPoints', { n: score })}</p>
      {detail && <div className="text-xl text-muted">{detail}</div>}
      {children}
      <Btn size="xl" className="mt-2 min-w-72" onClick={onNext}>
        {isLast ? t('seeResults') : t('nextTeam')}
      </Btn>
    </div>
  )
}

/** 정답/오답 결과 목록 칩 */
export function WordChips({ items }: { items: Array<{ word: string; ok: boolean }> }) {
  if (items.length === 0) return null
  return (
    <ul className="flex max-w-3xl flex-wrap justify-center gap-2">
      {items.map((it, i) => (
        <li
          key={i}
          className={`rounded-xl px-3 py-1 text-lg font-bold ${it.ok ? 'bg-good/20 text-good' : 'bg-surface-2 text-muted line-through'}`}
        >
          {it.ok ? '⭕ ' : '✖ '}
          {it.word}
        </li>
      ))}
    </ul>
  )
}
