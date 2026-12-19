import { useNavigate } from 'react-router-dom'
import { hasActiveSession, useSession } from '../store/session'
import { useHistory } from '../store/history'
import { useSettings } from '../store/settings'
import { Btn, Card, Page } from '../components/ui'
import { confirmDialog } from '../components/Dialog'
import { unlockAudio } from '../lib/audio'
import { totals } from '../lib/scoring'

export default function Home() {
  const nav = useNavigate()
  const session = useSession()
  const records = useHistory((s) => s.records)
  const { revealMode, setRevealMode, muted, toggleMute } = useSettings()
  const active = hasActiveSession(session)
  const tot = totals(session.events, session.teams)

  const startNew = async () => {
    unlockAudio()
    if (active) {
      const ok = await confirmDialog({
        title: '새 게임을 시작할까요?',
        message: '진행 중인 게임의 팀과 점수가 사라져요.',
        okText: '새로 시작',
        danger: true,
      })
      if (!ok) return
      session.resetAll()
    }
    nav('/members')
  }

  const resume = () => {
    unlockAudio()
    nav(session.play ? '/play' : '/games')
  }

  return (
    <Page>
      <section className="py-6 text-center sm:py-10">
        <div className="text-7xl sm:text-8xl" aria-hidden>
          🎉
        </div>
        <h1 className="mt-3 bg-gradient-to-r from-neon-pink via-neon-violet to-neon-cyan bg-clip-text text-5xl font-black text-transparent sm:text-7xl">
          파티룸 게임
        </h1>
        <p className="mt-3 text-xl text-muted sm:text-2xl">한 기기를 돌려 가며 팀 대결!</p>
      </section>

      {active && (
        <Card className="mx-auto mb-6 max-w-2xl animate-pop border-neon-cyan">
          <h2 className="text-2xl font-black">▶️ 진행 중인 게임이 있어요</h2>
          <p className="mt-2 text-lg text-muted">
            {session.teams.map((t) => `${t.name} ${tot[t.id]}점`).join(' · ')}
          </p>
          <Btn size="lg" variant="good" className="mt-4 w-full" onClick={resume}>
            이어하기
          </Btn>
        </Card>
      )}

      <div className="mx-auto grid max-w-2xl gap-4">
        <Btn size="xl" onClick={startNew}>
          {active ? '새 게임 시작' : '게임 시작 🚀'}
        </Btn>
        <Btn size="lg" variant="secondary" onClick={() => nav('/history')}>
          📜 기록 보기 {records.length > 0 && <span className="text-muted">({records.length})</span>}
        </Btn>
      </div>

      <Card className="mx-auto mt-8 max-w-2xl">
        <h2 className="mb-3 text-xl font-black">⚙️ 설정</h2>
        <div className="flex flex-col gap-4">
          <div>
            <p className="mb-2 text-lg font-bold">몸으로 말해요 제시어 보기</p>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="제시어 보기 방식">
              {(
                [
                  ['auto', '시작과 동시에 공개'],
                  ['hold', '누르는 동안만 보기'],
                ] as const
              ).map(([k, label]) => (
                <Btn
                  key={k}
                  role="radio"
                  aria-checked={revealMode === k}
                  variant={revealMode === k ? 'primary' : 'secondary'}
                  onClick={() => setRevealMode(k)}
                >
                  {label}
                </Btn>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between">
            <p className="text-lg font-bold">효과음 · 진동</p>
            <Btn variant={muted ? 'secondary' : 'good'} onClick={toggleMute} aria-pressed={!muted}>
              {muted ? '🔇 꺼짐' : '🔊 켜짐'}
            </Btn>
          </div>
        </div>
      </Card>
    </Page>
  )
}
