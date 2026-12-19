import { useSession } from '../store/session'
import { leaders, totals } from '../lib/scoring'
import { teamColor } from '../lib/teamStyle'
import { useT } from '../i18n'

/** 상단 고정 팀별 점수 바. 누르면 점수 패널 열기. */
export function ScoreBar({ onOpenPanel }: { onOpenPanel: () => void }) {
  const teams = useSession((s) => s.teams)
  const events = useSession((s) => s.events)
  const { t } = useT()
  if (teams.length === 0) return null
  const tot = totals(events, teams)
  const lead = new Set(leaders(events, teams))
  return (
    <div className="flex gap-2 overflow-x-auto px-3 pb-2 [scrollbar-width:none] sm:px-4">
      {teams.map((tm) => {
        const c = teamColor(tm.color)
        return (
        <button
          key={tm.id}
          type="button"
          onClick={onOpenPanel}
          aria-label={t('scoreBarAria', { name: tm.name, n: tot[tm.id], lead: lead.has(tm.id) ? t('leadAria') : '' })}
          className={`flex min-h-12 shrink-0 grow basis-0 items-center gap-1.5 rounded-2xl border-2 bg-surface py-1 pl-2 pr-3 text-left transition active:scale-95 sm:gap-2 ${
            lead.has(tm.id) ? 'border-neon-amber shadow-[0_0_16px_rgba(251,191,36,0.45)]' : 'border-line'
          }`}
          style={{ minWidth: 96, borderLeft: `8px solid ${c.bg}` }}
        >
          <span aria-hidden className="text-lg font-black sm:text-xl" style={{ color: c.bg }}>
            {c.symbol}
          </span>
          <span className="min-w-0 flex-1 truncate text-base font-bold sm:text-lg">
            {lead.has(tm.id) && <span aria-hidden>👑</span>}
            {tm.name}
          </span>
          <span className="text-2xl font-black tabular-nums sm:text-3xl">{tot[tm.id]}</span>
        </button>
        )
      })}
    </div>
  )
}
