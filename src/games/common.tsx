import type { ReactNode } from 'react'
import type { Team } from '../types'
import { Btn, TeamBadge } from '../components/ui'
import { TEAM_INK, teamColor } from '../lib/teamStyle'
import { useT } from '../i18n'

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
      <Btn size="xl" className="mt-2 min-w-72" onClick={onStart} style={{ background: c.bg, color: TEAM_INK }}>
        {startLabel ?? t('start')}
      </Btn>
    </div>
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
