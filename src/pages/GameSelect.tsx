import { Navigate, useNavigate } from 'react-router-dom'
import { useSession } from '../store/session'
import { GAMES } from '../games/meta'
import { Btn, Page } from '../components/ui'
import { unlockAudio } from '../lib/audio'
import { useT } from '../i18n'

export default function GameSelect() {
  const nav = useNavigate()
  const teams = useSession((s) => s.teams)
  const rounds = useSession((s) => s.rounds)
  const play = useSession((s) => s.play)
  const { t } = useT()
  if (teams.length === 0) return <Navigate to="/members" replace />

  return (
    <Page
      title={t('gamesTitle')}
      subtitle={rounds.length > 0 ? t('gamesSubPlayed', { n: rounds.length }) : t('gamesSub')}
      actions={
        <Btn variant="secondary" onClick={() => nav('/teams')}>
          {t('rebuildTeams')}
        </Btn>
      }
    >
      {play && !play.finished && (
        <Btn size="lg" variant="good" className="mb-5 w-full" onClick={() => nav('/play')}>
          {t('backToPlaying')}
        </Btn>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {GAMES.map((g, i) => {
          const count = rounds.filter((r) => r.game === g.id).length
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => {
                unlockAudio()
                nav(`/topic/${g.id}`)
              }}
              className="group flex min-h-44 animate-fade-up flex-col items-start rounded-[2rem] border-2 border-line bg-surface p-6 text-left transition hover:border-neon-pink active:scale-[0.98]"
              style={{ animationDelay: `${i * 60}ms` }}
              aria-label={`${t(`g_${g.id}`)}: ${t(`gd_${g.id}`)}`}
            >
              <div className="flex w-full items-start justify-between">
                <span className="text-6xl" aria-hidden>
                  {g.emoji}
                </span>
                {count > 0 && <span className="rounded-full bg-surface-2 px-3 py-1 text-base font-bold text-muted">{t('playedTimes', { n: count })}</span>}
              </div>
              <span className="mt-3 text-3xl font-black">{t(`g_${g.id}`)}</span>
              <span className="mt-1 text-lg text-muted">{t(`gd_${g.id}`)}</span>
            </button>
          )
        })}
      </div>
    </Page>
  )
}
