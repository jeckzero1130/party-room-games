import { useSession } from '../store/session'
import { GAME_LABEL, SCORE_GAMES, breakdown, totals } from '../lib/scoring'
import { Btn, TeamBadge } from './ui'
import { toast } from './Dialog'
import { playSfx } from '../lib/audio'

/** 접었다 펴는 점수 패널: 수동 ±1, 게임별 상세, 되돌리기 */
export function ScorePanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const teams = useSession((s) => s.teams)
  const events = useSession((s) => s.events)
  const undoId = useSession((s) => s.undoId)
  const addScore = useSession((s) => s.addScore)
  const undo = useSession((s) => s.undo)
  if (!open || teams.length === 0) return null
  const tot = totals(events, teams)
  const bd = breakdown(events, teams)
  const last = undoId ? events.find((e) => e.id === undoId) : null
  const lastTeam = last ? teams.find((t) => t.id === last.teamId) : null

  return (
    <div className="fixed inset-0 z-50 flex flex-col" role="dialog" aria-modal="true" aria-label="점수 패널">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="safe-top relative mx-auto mt-0 max-h-[100dvh] w-full max-w-5xl animate-fade-up overflow-y-auto rounded-b-3xl border-2 border-t-0 border-line bg-surface p-4 shadow-2xl sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-2xl font-black sm:text-3xl">📊 점수 패널</h2>
          <Btn variant="secondary" onClick={onClose} aria-label="점수 패널 닫기">
            닫기 ✕
          </Btn>
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Btn
            variant="warn"
            disabled={!last}
            onClick={() => {
              const e = undo()
              if (e) toast(`되돌림: ${teams.find((t) => t.id === e.teamId)?.name ?? ''} ${e.delta > 0 ? '+' : ''}${e.delta}`)
            }}
            aria-label="마지막 점수 변경 되돌리기"
          >
            ↩️ 되돌리기
          </Btn>
          <span className="text-base text-muted">
            {last && lastTeam
              ? `마지막 변경: ${lastTeam.name} ${last.delta > 0 ? '+' : ''}${last.delta} (${GAME_LABEL[last.game]}${last.reason ? ` · ${last.reason}` : ''})`
              : '되돌릴 변경이 없어요 (1단계까지 가능)'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-separate border-spacing-y-2 text-left">
            <thead>
              <tr className="text-sm text-muted">
                <th className="px-2">팀</th>
                {SCORE_GAMES.map((g) => (
                  <th key={g} className="px-2 text-center">
                    {GAME_LABEL[g]}
                  </th>
                ))}
                <th className="px-2 text-center">총점</th>
                <th className="px-2 text-center">점수 조정</th>
              </tr>
            </thead>
            <tbody>
              {teams.map((t, i) => (
                <tr key={t.id} className="bg-surface-2">
                  <td className="rounded-l-2xl px-2 py-2">
                    <div className="flex items-center gap-2">
                      <TeamBadge team={t} index={i} size={30} />
                      <span className="text-lg font-bold">{t.name}</span>
                    </div>
                  </td>
                  {SCORE_GAMES.map((g) => (
                    <td key={g} className="px-2 text-center text-xl tabular-nums">
                      {bd[t.id][g]}
                    </td>
                  ))}
                  <td className="px-2 text-center text-3xl font-black tabular-nums">{tot[t.id]}</td>
                  <td className="rounded-r-2xl px-2">
                    <div className="flex justify-center gap-2">
                      <Btn
                        variant="secondary"
                        className="w-14"
                        aria-label={`${t.name} 1점 빼기`}
                        onClick={() => {
                          addScore(t.id, 'manual', -1, '')
                          playSfx('pass')
                        }}
                      >
                        −1
                      </Btn>
                      <Btn
                        variant="good"
                        className="w-14"
                        aria-label={`${t.name} 1점 더하기`}
                        onClick={() => {
                          addScore(t.id, 'manual', 1, '')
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
