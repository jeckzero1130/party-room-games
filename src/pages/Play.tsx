import { Navigate, useNavigate } from 'react-router-dom'
import { useSession } from '../store/session'
import { gameMeta } from '../games/meta'
import { Btn, TeamBadge } from '../components/ui'
import { confirmDialog } from '../components/Dialog'
import { roundScores, totals } from '../lib/scoring'
import { useWakeLock } from '../lib/wakeLock'
import { teamColor } from '../lib/teamStyle'
import Charades from '../games/Charades'
import TelepathyPose from '../games/TelepathyPose'
import DarkDrawing from '../games/DarkDrawing'
import SongQuiz from '../games/SongQuiz'
import { topicLabel, useT } from '../i18n'

export default function Play() {
  const nav = useNavigate()
  const play = useSession((s) => s.play)
  const teams = useSession((s) => s.teams)
  const events = useSession((s) => s.events)
  const updatePlay = useSession((s) => s.updatePlay)
  const endPlay = useSession((s) => s.endPlay)
  useWakeLock(!!play)
  const { t } = useT()

  if (teams.length === 0) return <Navigate to="/members" replace />
  if (!play) return <Navigate to="/games" replace />
  const meta = gameMeta(play.game)

  const quit = async () => {
    const ok = await confirmDialog({
      title: t('confirmQuitTitle'),
      message: t('confirmQuitMsg'),
      okText: t('quitGame'),
    })
    if (ok) updatePlay({ finished: true })
  }

  const header = (
    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <span className="text-4xl" aria-hidden>
          {meta.emoji}
        </span>
        <div>
          <h1 className="text-2xl font-black sm:text-3xl">{t(`g_${meta.id}`)}</h1>
          <p className="text-base text-muted">
            {t('topicLine', { topic: topicLabel(t, play.topic, play.sub) })}
            {play.game !== 'song' && !play.finished && ` · ${t('turnOf', { n: play.turn + 1, total: teams.length })}`}
          </p>
        </div>
      </div>
      {!play.finished && (
        <Btn variant="ghost" onClick={quit}>
          {t('quitGame')}
        </Btn>
      )}
    </div>
  )

  if (play.finished) {
    const round = roundScores(events, teams, play.game, play.startedAt)
    const tot = totals(events, teams)
    const sorted = [...teams].sort((a, b) => round[b.id] - round[a.id])
    const best = Math.max(...Object.values(round))
    return (
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-4 sm:px-6">
        {header}
        <div className="flex flex-1 flex-col items-center justify-center gap-5 py-4">
          <h2 className="text-5xl font-black">{t('gameOver')}</h2>
          <ul className="grid w-full gap-3">
            {sorted.map((tm) => (
              <li
                key={tm.id}
                className="flex animate-fade-up items-center gap-3 rounded-3xl border-2 bg-surface px-4 py-3"
                style={{ borderColor: round[tm.id] === best && best > 0 ? teamColor(tm.color).bg : 'var(--color-line)' }}
              >
                <TeamBadge team={tm} index={teams.indexOf(tm)} size={44} />
                <span className="flex-1 text-2xl font-black">
                  {round[tm.id] === best && best > 0 && '🏅 '}
                  {tm.name}
                </span>
                <span className="text-3xl font-black text-good">+{round[tm.id]}</span>
                <span className="w-24 text-right text-xl text-muted">{t('total', { n: tot[tm.id] })}</span>
              </li>
            ))}
          </ul>
          <div className="grid w-full gap-3 sm:grid-cols-2">
            <Btn
              size="xl"
              onClick={() => {
                endPlay()
                nav('/games')
              }}
            >
              {t('otherGame')}
            </Btn>
            <Btn
              size="xl"
              variant="warn"
              onClick={async () => {
                const ok = await confirmDialog({ title: t('confirmResultTitle'), message: t('confirmResultMsg'), okText: t('revealResult') })
                if (ok) {
                  endPlay()
                  nav('/result')
                }
              }}
            >
              {t('finalResultBtn')}
            </Btn>
          </div>
        </div>
      </main>
    )
  }

  const turnIdx = Math.min(play.turn, teams.length - 1)
  const team = teams[turnIdx]
  const onTurnEnd = () => {
    if (turnIdx + 1 < teams.length) updatePlay({ turn: turnIdx + 1 })
    else updatePlay({ finished: true })
  }
  const props = { teamId: team.id, index: turnIdx, isLast: turnIdx + 1 >= teams.length, onTurnEnd }

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-3 sm:px-6">
      {header}
      {play.game === 'charades' && <Charades key={`${play.startedAt}-${turnIdx}`} {...props} />}
      {play.game === 'pose' && <TelepathyPose key={`${play.startedAt}-${turnIdx}`} {...props} />}
      {play.game === 'drawing' && <DarkDrawing key={`${play.startedAt}-${turnIdx}`} {...props} />}
      {play.game === 'song' && <SongQuiz key={play.startedAt} />}
    </main>
  )
}
