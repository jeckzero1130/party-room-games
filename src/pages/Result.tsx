import { useEffect, useMemo, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useSession } from '../store/session'
import { useHistory } from '../store/history'
import { GAME_LABEL, SCORE_GAMES, breakdown, ranking, revealGroups } from '../lib/scoring'
import { Btn, Page, TeamBadge } from '../components/ui'
import { Confetti } from '../components/Confetti'
import { confirmDialog } from '../components/Dialog'
import { playSfx, unlockAudio, vibrate } from '../lib/audio'
import { teamColor } from '../lib/teamStyle'

const MEDAL = ['🥇', '🥈', '🥉']

export default function Result() {
  const nav = useNavigate()
  const s = useSession()
  const addHistory = useHistory((h) => h.add)
  const rows = useMemo(() => ranking(s.events, s.teams), [s.events, s.teams])
  const groups = useMemo(() => revealGroups(rows), [rows])
  const bd = useMemo(() => breakdown(s.events, s.teams), [s.events, s.teams])
  const [step, setStep] = useState(0)
  const [busy, setBusy] = useState(false)

  // 진행 중 게임 종료 + 기록 저장(같은 세션은 같은 id로 덮어씀)
  useEffect(() => {
    if (s.teams.length === 0) return
    if (s.play) s.endPlay()
    const id = `s-${s.startedAt ?? Date.now()}`
    addHistory({
      id,
      date: Date.now(),
      rounds: s.rounds.length,
      teams: rows.map((r) => ({
        name: r.team.name,
        color: r.team.color,
        members: r.team.members,
        total: r.total,
        rank: r.rank,
        breakdown: bd[r.team.id],
      })),
    })
    if (!s.savedToHistory) s.setSavedToHistory()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (s.teams.length === 0) return <Navigate to="/" replace />

  const allShown = step >= groups.length
  const shownIds = new Set(groups.slice(0, step).flat().map((r) => r.team.id))
  const nextGroup = groups[step]
  const nextIsFirst = nextGroup?.[0].rank === 1

  const revealNext = () => {
    if (busy || allShown) return
    unlockAudio()
    setBusy(true)
    playSfx('drum')
    vibrate([30, 60, 30, 60, 30])
    window.setTimeout(
      () => {
        setStep((v) => v + 1)
        setBusy(false)
        if (nextIsFirst) {
          playSfx('fanfare')
          vibrate([100, 50, 200])
        } else playSfx('reveal')
      },
      nextIsFirst ? 1400 : 800,
    )
  }

  return (
    <Page title="🏆 최종 결과" subtitle={allShown ? '모든 순위가 공개됐어요!' : '꼴등부터 하나씩 공개해요…'}>
      {allShown && rows[0]?.total > 0 && <Confetti />}

      {!allShown && (
        <button
          type="button"
          onClick={revealNext}
          disabled={busy}
          className={`mb-6 flex min-h-40 w-full flex-col items-center justify-center rounded-[2.5rem] border-4 border-dashed border-neon-amber bg-surface text-center transition active:scale-[0.98] ${busy ? 'heartbeat' : ''}`}
          aria-label="탭하여 다음 순위 공개"
        >
          <span className="text-6xl" aria-hidden>
            {busy ? '🥁' : '💓'}
          </span>
          <span className="mt-2 text-3xl font-black sm:text-4xl">
            {busy ? '두근두근…' : `탭하여 ${nextGroup ? `${nextGroup[0].rank}등` : ''} 공개!`}
          </span>
        </button>
      )}

      <ol className="grid gap-4">
        {rows.map((r) => {
          const shown = shownIds.has(r.team.id)
          const c = teamColor(r.team.color)
          if (!shown)
            return (
              <li key={r.team.id} className="flex min-h-24 items-center gap-4 rounded-3xl border-2 border-line bg-surface/60 px-5 text-muted">
                <span className="min-w-16 whitespace-nowrap text-center text-4xl font-black">{r.rank}등</span>
                <span className="text-3xl font-black">❓ ❓ ❓</span>
              </li>
            )
          return (
            <li
              key={r.team.id}
              className={`animate-pop rounded-3xl border-4 bg-surface p-5 ${r.rank === 1 ? 'shadow-[0_0_40px_rgba(251,191,36,0.5)]' : ''}`}
              style={{ borderColor: r.rank === 1 ? '#fbbf24' : c.bg }}
            >
              <div className="flex flex-wrap items-center gap-4">
                <span className={`min-w-16 whitespace-nowrap text-center font-black ${r.rank <= 3 ? 'text-5xl' : 'text-4xl'}`}>
                  {MEDAL[r.rank - 1] ?? `${r.rank}등`}
                </span>
                <TeamBadge team={r.team} index={s.teams.indexOf(r.team)} size={52} />
                <div className="min-w-0 flex-1">
                  <p className="text-3xl font-black sm:text-4xl" style={{ color: c.bg }}>
                    {r.team.name}
                    {r.rank === 1 && (rows.filter((x) => x.rank === 1).length > 1 ? ' 공동 우승!' : ' 우승!')}
                  </p>
                  <p className="text-xl font-bold">{r.team.members.join(' · ')}</p>
                </div>
                <span className="text-5xl font-black tabular-nums sm:text-6xl">{r.total}점</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {SCORE_GAMES.filter((g) => g !== 'manual' || bd[r.team.id].manual !== 0).map((g) => (
                  <span key={g} className="rounded-xl bg-surface-2 px-3 py-1 text-lg">
                    {GAME_LABEL[g]} <b className="tabular-nums">{bd[r.team.id][g]}</b>
                  </span>
                ))}
              </div>
            </li>
          )
        })}
      </ol>

      {allShown && (
        <div className="mt-8 grid animate-fade-up gap-3 sm:grid-cols-3">
          <Btn
            size="lg"
            variant="good"
            onClick={async () => {
              const ok = await confirmDialog({ title: '같은 팀으로 새 게임?', message: '팀은 그대로, 점수는 0점부터 시작해요.', okText: '새 게임' })
              if (!ok) return
              s.restartSameTeams()
              nav('/games')
            }}
          >
            🔁 같은 팀으로 새 게임
          </Btn>
          <Btn
            size="lg"
            onClick={async () => {
              const ok = await confirmDialog({ title: '처음부터 할까요?', message: '멤버 입력부터 다시 시작해요.', okText: '처음부터' })
              if (!ok) return
              s.resetAll()
              nav('/members')
            }}
          >
            🏠 처음부터
          </Btn>
          <Btn size="lg" variant="secondary" onClick={() => nav('/history')}>
            📜 기록 보기
          </Btn>
        </div>
      )}
    </Page>
  )
}
