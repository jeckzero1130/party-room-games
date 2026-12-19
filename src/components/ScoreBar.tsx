import { useSession } from '../store/session'
import { leaders, totals } from '../lib/scoring'
import { TeamBadge } from './ui'

/** 상단 고정 팀별 점수 바. 누르면 점수 패널 열기. */
export function ScoreBar({ onOpenPanel }: { onOpenPanel: () => void }) {
  const teams = useSession((s) => s.teams)
  const events = useSession((s) => s.events)
  if (teams.length === 0) return null
  const tot = totals(events, teams)
  const lead = new Set(leaders(events, teams))
  return (
    <div className="flex gap-2 overflow-x-auto px-3 pb-2 [scrollbar-width:none] sm:px-4">
      {teams.map((t, i) => (
        <button
          key={t.id}
          type="button"
          onClick={onOpenPanel}
          aria-label={`${t.name} 팀 ${tot[t.id]}점${lead.has(t.id) ? ', 선두' : ''}. 점수 패널 열기`}
          className={`flex min-h-12 shrink-0 grow basis-0 items-center gap-2 rounded-2xl border-2 bg-surface px-3 py-1 text-left transition active:scale-95 ${
            lead.has(t.id) ? 'border-neon-amber shadow-[0_0_16px_rgba(251,191,36,0.45)]' : 'border-line'
          }`}
          style={{ minWidth: 120 }}
        >
          <TeamBadge team={t} index={i} size={32} />
          <span className="min-w-0 flex-1 truncate text-base font-bold sm:text-lg">
            {lead.has(t.id) && <span aria-hidden>👑 </span>}
            {t.name}
          </span>
          <span className="text-2xl font-black tabular-nums sm:text-3xl">{tot[t.id]}</span>
        </button>
      ))}
    </div>
  )
}
