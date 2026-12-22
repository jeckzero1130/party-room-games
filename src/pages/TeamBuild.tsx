import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useSession } from '../store/session'
import { useHistory } from '../store/history'
import { Btn, Notice, Page, TeamBadge } from '../components/ui'
import { confirmDialog } from '../components/Dialog'
import { TEAM_SIZES, assignTeamNames, checkTeamPlan, makeTeams, type PlanMsg, type TeamSize } from '../lib/teams'
import { teamColor } from '../lib/teamStyle'
import { playSfx, unlockAudio, vibrate } from '../lib/audio'
import { uid } from '../lib/shuffle'
import { DEFAULT_TEAM_NAMES_BY_LANG, useT } from '../i18n'

const SHUFFLE_MS = 1800

export default function TeamBuild() {
  const nav = useNavigate()
  const members = useSession((s) => s.members)
  const teamSize = useSession((s) => s.teamSize)
  const setTeamSize = useSession((s) => s.setTeamSize)
  const existingTeams = useSession((s) => s.teams)
  const events = useSession((s) => s.events)
  const confirmTeams = useSession((s) => s.confirmTeams)
  const setLastMembers = useHistory((s) => s.setLastMembers)

  const { t, lang } = useT()
  const plan = checkTeamPlan(members.length, teamSize)
  const msg = (list: PlanMsg[]) => list.map((m) => t(m.key, m.vars)).join(' ')
  const [nameInputs, setNameInputs] = useState<string[]>([])
  const [drawn, setDrawn] = useState<string[][] | null>(null)
  const [frame, setFrame] = useState<string[][] | null>(null)
  const timer = useRef<number>(0)

  useEffect(() => () => clearInterval(timer.current), [])

  if (members.length < 2) return <Navigate to="/members" replace />

  const names = assignTeamNames(nameInputs, plan.count, DEFAULT_TEAM_NAMES_BY_LANG[lang])
  const shuffling = frame !== null

  const changeSize = (s: TeamSize) => {
    if (shuffling) return
    setTeamSize(s)
    setDrawn(null)
  }

  const draw = () => {
    if (!plan.ok) return
    unlockAudio()
    playSfx('drum')
    const started = Date.now()
    setDrawn(null)
    setFrame(makeTeams(members, teamSize))
    clearInterval(timer.current)
    timer.current = window.setInterval(() => {
      if (Date.now() - started >= SHUFFLE_MS) {
        clearInterval(timer.current)
        setFrame(null)
        setDrawn(makeTeams(members, teamSize))
        playSfx('fanfare')
        vibrate([40, 40, 80])
        return
      }
      setFrame(makeTeams(members, teamSize))
      playSfx('tick')
    }, 110)
  }

  const confirm = async () => {
    if (!drawn) return
    if (existingTeams.length > 0) {
      const ok = await confirmDialog({
        title: t('confirmTeamsTitle'),
        message: events.length > 0 ? t('confirmTeamsReset') : t('confirmTeamsChange'),
        okText: t('confirm'),
        danger: events.length > 0,
      })
      if (!ok) return
    }
    confirmTeams(drawn.map((m, i) => ({ id: uid(), name: names[i], color: i, members: m })))
    setLastMembers(members)
    nav('/games')
  }

  const shown = frame ?? drawn

  return (
    <Page title={t('teamsTitle')} subtitle={t('teamsSub', { n: members.length })}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" role="radiogroup" aria-label={t('teamModeAria')}>
        {TEAM_SIZES.map((s) => {
          const p = checkTeamPlan(members.length, s)
          return (
            <Btn
              key={s}
              size="lg"
              role="radio"
              aria-checked={teamSize === s}
              variant={teamSize === s ? 'primary' : 'secondary'}
              onClick={() => changeSize(s)}
              disabled={shuffling}
              className="flex-col !gap-0 py-2"
            >
              <span>{t('perTeam', { n: s })}</span>
              <span className="text-base font-semibold opacity-80">{p.ok ? t('teamsCount', { n: p.count }) : t('impossible')}</span>
            </Btn>
          )
        })}
      </div>

      <div className="mt-4 space-y-3">
        {plan.error && <Notice tone="error">{msg(plan.error)}</Notice>}
        {plan.notice && <Notice tone="warn">{msg(plan.notice)}</Notice>}
      </div>

      {plan.ok && (
        <>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {names.map((n, i) => {
              const c = teamColor(i)
              const list = shown?.[i]
              return (
                <div
                  key={i}
                  className={`rounded-3xl border-2 bg-surface p-4 ${shuffling ? 'animate-shake' : drawn ? 'animate-pop' : ''}`}
                  style={{ borderColor: c.bg, animationDelay: drawn && !shuffling ? `${i * 90}ms` : undefined }}
                >
                  <div className="flex items-center gap-2">
                    <TeamBadge team={{ color: i }} index={i} size={40} />
                    <input
                      value={nameInputs[i] ?? ''}
                      placeholder={n}
                      maxLength={10}
                      onChange={(e) => {
                        const next = [...nameInputs]
                        next[i] = e.target.value
                        setNameInputs(next)
                      }}
                      aria-label={t('teamNameAria', { i: i + 1, name: n })}
                      className="min-h-12 min-w-0 flex-1 rounded-2xl border-2 border-line bg-surface-2 px-3 text-xl font-black text-ink placeholder:text-ink/70 focus:border-neon-cyan focus:outline-none"
                    />
                  </div>
                  <ul className="mt-3 flex min-h-[3.5rem] flex-wrap gap-2" aria-live="polite">
                    {list
                      ? list.map((m) => (
                          <li key={m} className="rounded-xl px-3 py-1 text-xl font-bold" style={{ background: `${c.bg}26`, color: '#fff' }}>
                            {m}
                          </li>
                        ))
                      : Array.from({ length: plan.sizes[i] ?? 0 }, (_, k) => (
                          <li key={k} className="rounded-xl bg-surface-2 px-3 py-1 text-xl font-bold text-muted">
                            ?
                          </li>
                        ))}
                  </ul>
                </div>
              )
            })}
          </div>
          <p className="mt-3 text-base text-muted">{t('teamNameHint')}</p>

          <div className="sticky bottom-0 mt-6 grid gap-3 bg-gradient-to-t from-bg via-bg/95 to-transparent pb-[calc(env(safe-area-inset-bottom)+8px)] pt-4 grid-cols-2">
            <Btn size="xl" variant={drawn ? 'secondary' : 'primary'} onClick={draw} disabled={shuffling}>
              {shuffling ? t('shuffling') : drawn ? t('redraw') : t('draw')}
            </Btn>
            <Btn size="xl" variant="good" onClick={confirm} disabled={!drawn || shuffling}>
              {t('confirmTeams')}
            </Btn>
          </div>
        </>
      )}
    </Page>
  )
}
