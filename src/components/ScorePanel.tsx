import { useSession } from '../store/session'
import { SCORE_GAMES, breakdown, totals } from '../lib/scoring'
import { Btn, TeamBadge } from './ui'
import { toast } from './Dialog'
import { playSfx } from '../lib/audio'
import { gameLabel, useT } from '../i18n'

/** 접었다 펴는 점수 패널: 수동 ±1, 게임별 상세, 되돌리기 */
export function ScorePanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const teams = useSession((s) => s.teams)
  const events = useSession((s) => s.events)
  const undoId = useSession((s) => s.undoId)
  const addScore = useSession((s) => s.addScore)
  const undo = useSession((s) => s.undo)
  const { t } = useT()
  if (!open || teams.length === 0) return null
  const tot = totals(events, teams)
  const bd = breakdown(events, teams)
  const last = undoId ? events.find((e) => e.id === undoId) : null
  const lastTeam = last ? teams.find((tm) => tm.id === last.teamId) : null

  return (
    <div className="fixed inset-0 z-50 flex flex-col" role="dialog" aria-modal="true" aria-label={t('scorePanelAria')}>
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="safe-top relative mx-auto mt-0 max-h-[100dvh] w-full max-w-5xl animate-fade-up overflow-y-auto rounded-b-3xl border-2 border-t-0 border-line bg-surface p-4 shadow-2xl sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-2xl font-black sm:text-3xl">{t('scorePanelTitle')}</h2>
          <Btn variant="secondary" onClick={onClose} aria-label={t('closePanelAria')}>
            {t('close')}
          </Btn>
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Btn
            variant="warn"
            disabled={!last}
            onClick={() => {
              const e = undo()
              if (e) toast(t('undoDone', { name: teams.find((tm) => tm.id === e.teamId)?.name ?? '', delta: `${e.delta > 0 ? '+' : ''}${e.delta}` }))
            }}
            aria-label={t('undoAria')}
          >
            {t('undo')}
          </Btn>
          <span className="text-base text-muted">
            {last && lastTeam
              ? t('lastChange', {
                  name: lastTeam.name,
                  delta: `${last.delta > 0 ? '+' : ''}${last.delta}`,
                  game: gameLabel(t, last.game),
                  reason: last.reason ? ` · ${last.reason}` : '',
                })
              : t('noUndo')}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-separate border-spacing-y-2 text-left">
            <thead>
              <tr className="text-sm text-muted">
                <th className="px-2">{t('colTeam')}</th>
                {SCORE_GAMES.map((g) => (
                  <th key={g} className="px-2 text-center">
                    {gameLabel(t, g)}
                  </th>
                ))}
                <th className="px-2 text-center">{t('colTotal')}</th>
                <th className="px-2 text-center">{t('colAdjust')}</th>
              </tr>
            </thead>
            <tbody>
              {teams.map((tm, i) => (
                <tr key={tm.id} className="bg-surface-2">
                  <td className="rounded-l-2xl px-2 py-2">
                    <div className="flex items-center gap-2">
                      <TeamBadge team={tm} index={i} size={30} />
                      <span className="text-lg font-bold">{tm.name}</span>
                    </div>
                  </td>
                  {SCORE_GAMES.map((g) => (
                    <td key={g} className="px-2 text-center text-xl tabular-nums">
                      {bd[tm.id][g]}
                    </td>
                  ))}
                  <td className="px-2 text-center text-3xl font-black tabular-nums">{tot[tm.id]}</td>
                  <td className="rounded-r-2xl px-2">
                    <div className="flex justify-center gap-2">
                      <Btn
                        variant="secondary"
                        className="w-14"
                        aria-label={t('minusAria', { name: tm.name })}
                        onClick={() => {
                          addScore(tm.id, 'manual', -1, '')
                          playSfx('pass')
                        }}
                      >
                        −1
                      </Btn>
                      <Btn
                        variant="good"
                        className="w-14"
                        aria-label={t('plusAria', { name: tm.name })}
                        onClick={() => {
                          addScore(tm.id, 'manual', 1, '')
                          playSfx('correct')
                        }}
                      >
                        +1
                      </Btn>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
