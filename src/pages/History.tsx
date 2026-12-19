import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useHistory, HISTORY_LIMIT } from '../store/history'
import { GAME_LABEL, SCORE_GAMES } from '../lib/scoring'
import { Btn, Card, Page, TeamBadge } from '../components/ui'
import { confirmDialog } from '../components/Dialog'

const fmt = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeStyle: 'short' })

export default function History() {
  const nav = useNavigate()
  const { records, remove, clear } = useHistory()
  const [open, setOpen] = useState<string | null>(null)

  return (
    <Page
      title="📜 기록"
      subtitle={`이 기기에 저장된 게임 기록 (최대 ${HISTORY_LIMIT}건)`}
      actions={
        <>
          <Btn variant="secondary" onClick={() => nav(-1)}>
            ← 뒤로
          </Btn>
          {records.length > 0 && (
            <Btn
              variant="bad"
              onClick={async () => {
                if (await confirmDialog({ title: '기록을 모두 지울까요?', message: '되돌릴 수 없어요.', okText: '모두 삭제', danger: true })) clear()
              }}
            >
              전체 삭제
            </Btn>
          )}
        </>
      }
    >
      {records.length === 0 ? (
        <Card className="py-12 text-center">
          <p className="text-6xl" aria-hidden>
            🗒️
          </p>
          <p className="mt-3 text-2xl font-bold text-muted">아직 기록이 없어요</p>
        </Card>
      ) : (
        <ul className="grid gap-4">
          {records.map((r) => {
            const winners = r.teams.filter((t) => t.rank === 1)
            const expanded = open === r.id
            return (
              <li key={r.id}>
                <Card>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      className="min-h-12 min-w-0 flex-1 text-left"
                      onClick={() => setOpen(expanded ? null : r.id)}
                      aria-expanded={expanded}
                      aria-label={`${fmt.format(r.date)} 기록 ${expanded ? '접기' : '펼치기'}`}
                    >
                      <p className="text-lg text-muted">
                        {fmt.format(r.date)} · {r.teams.length}팀 · {r.rounds}판
                      </p>
                      <p className="text-2xl font-black">
                        🏆 {winners.map((w) => w.name).join(', ')} <span className="text-muted">({winners[0]?.total ?? 0}점)</span>
                      </p>
                    </button>
                    <Btn variant="secondary" onClick={() => setOpen(expanded ? null : r.id)}>
                      {expanded ? '접기 ▲' : '자세히 ▼'}
                    </Btn>
                    <Btn
                      variant="ghost"
                      aria-label="이 기록 삭제"
                      onClick={async () => {
                        if (await confirmDialog({ title: '이 기록을 지울까요?', okText: '삭제', danger: true })) remove(r.id)
                      }}
                    >
                      🗑️
                    </Btn>
                  </div>
                  {expanded && (
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full min-w-[640px] border-separate border-spacing-y-2 text-left">
                        <thead>
                          <tr className="text-sm text-muted">
                            <th className="px-2">순위</th>
                            <th className="px-2">팀 · 멤버</th>
                            {SCORE_GAMES.map((g) => (
                              <th key={g} className="px-2 text-center">
                                {GAME_LABEL[g]}
                              </th>
                            ))}
                            <th className="px-2 text-center">총점</th>
                          </tr>
                        </thead>
                        <tbody>
                          {r.teams.map((t, i) => (
                            <tr key={i} className="bg-surface-2">
                              <td className="rounded-l-2xl px-2 py-2 text-2xl font-black">{t.rank}등</td>
                              <td className="px-2">
                                <div className="flex items-center gap-2">
                                  <TeamBadge team={t} size={28} />
                                  <span className="text-lg font-bold">{t.name}</span>
                                </div>
                                <p className="text-sm text-muted">{t.members.join(', ')}</p>
                              </td>
                              {SCORE_GAMES.map((g) => (
                                <td key={g} className="px-2 text-center tabular-nums">
                                  {t.breakdown[g]}
                                </td>
                              ))}
                              <td className="rounded-r-2xl px-2 text-center text-2xl font-black tabular-nums">{t.total}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </Card>
              </li>
            )
          })}
        </ul>
      )}
    </Page>
  )
}
