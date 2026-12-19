import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useHistory, HISTORY_LIMIT } from '../store/history'
import { SCORE_GAMES } from '../lib/scoring'
import { Btn, Card, Page, TeamBadge } from '../components/ui'
import { confirmDialog } from '../components/Dialog'
import { LOCALE, gameLabel, useT } from '../i18n'


export default function History() {
  const nav = useNavigate()
  const { records, remove, clear } = useHistory()
  const [open, setOpen] = useState<string | null>(null)
  const { t, lang } = useT()
  const fmt = useMemo(() => new Intl.DateTimeFormat(LOCALE[lang], { dateStyle: 'medium', timeStyle: 'short' }), [lang])

  return (
    <Page
      title={t('historyTitle')}
      subtitle={t('historySub', { n: HISTORY_LIMIT })}
      actions={
        <>
          <Btn variant="secondary" onClick={() => nav(-1)}>
            {t('back')}
          </Btn>
          {records.length > 0 && (
            <Btn
              variant="bad"
              onClick={async () => {
                if (await confirmDialog({ title: t('deleteAllTitle'), message: t('deleteAllMsg'), okText: t('deleteAllOk'), danger: true })) clear()
              }}
            >
              {t('deleteAll')}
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
          <p className="mt-3 text-2xl font-bold text-muted">{t('noHistory')}</p>
        </Card>
      ) : (
        <ul className="grid gap-4">
          {records.map((r) => {
            const winners = r.teams.filter((tm) => tm.rank === 1)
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
                      aria-label={t('historyToggleAria', { date: fmt.format(r.date), action: expanded ? t('collapse') : t('expand') })}
                    >
                      <p className="text-lg text-muted">
                        {t('historyMeta', { date: fmt.format(r.date), teams: r.teams.length, rounds: r.rounds })}
                      </p>
                      <p className="text-2xl font-black">
                        🏆 {winners.map((w) => w.name).join(', ')} <span className="text-muted">({t('points', { n: winners[0]?.total ?? 0 })})</span>
                      </p>
                    </button>
                    <Btn variant="secondary" onClick={() => setOpen(expanded ? null : r.id)}>
                      {expanded ? t('collapseBtn') : t('expandBtn')}
                    </Btn>
                    <Btn
                      variant="ghost"
                      aria-label={t('deleteRecordAria')}
                      onClick={async () => {
                        if (await confirmDialog({ title: t('deleteRecordTitle'), okText: t('delete'), danger: true })) remove(r.id)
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
                            <th className="px-2">{t('colRank')}</th>
                            <th className="px-2">{t('colTeamMembers')}</th>
                            {SCORE_GAMES.map((g) => (
                              <th key={g} className="px-2 text-center">
                                {gameLabel(t, g)}
                              </th>
                            ))}
                            <th className="px-2 text-center">{t('colTotal')}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {r.teams.map((tm, i) => (
                            <tr key={i} className="bg-surface-2">
                              <td className="rounded-l-2xl px-2 py-2 text-2xl font-black">{t('rankN', { n: tm.rank })}</td>
                              <td className="px-2">
                                <div className="flex items-center gap-2">
                                  <TeamBadge team={tm} size={28} />
                                  <span className="text-lg font-bold">{tm.name}</span>
                                </div>
                                <p className="text-sm text-muted">{tm.members.join(', ')}</p>
                              </td>
                              {SCORE_GAMES.map((g) => (
                                <td key={g} className="px-2 text-center tabular-nums">
                                  {tm.breakdown[g]}
                                </td>
                              ))}
                              <td className="rounded-r-2xl px-2 text-center text-2xl font-black tabular-nums">{tm.total}</td>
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
