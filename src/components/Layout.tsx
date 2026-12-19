import { useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useSession } from '../store/session'
import { useSettings } from '../store/settings'
import { ScoreBar } from './ScoreBar'
import { ScorePanel } from './ScorePanel'
import { confirmDialog } from './Dialog'

export function Layout() {
  const [panel, setPanel] = useState(false)
  const nav = useNavigate()
  const loc = useLocation()
  const teams = useSession((s) => s.teams)
  const muted = useSettings((s) => s.muted)
  const toggleMute = useSettings((s) => s.toggleMute)
  const onResult = loc.pathname.startsWith('/result')

  const headerBtn =
    'inline-flex min-h-12 min-w-12 items-center justify-center gap-1 rounded-2xl border-2 border-line bg-surface px-3 text-lg font-bold active:scale-95'

  return (
    <div className="app-shell flex flex-col">
      <header className="safe-top sticky top-0 z-40 border-b-2 border-line/60 bg-bg/90 backdrop-blur">
        <div className="flex items-center gap-2 px-3 py-2 sm:px-4">
          <button type="button" className={headerBtn} onClick={() => nav('/')} aria-label="홈으로">
            🏠<span className="hidden sm:inline">홈</span>
          </button>
          <span className="truncate bg-gradient-to-r from-neon-pink to-neon-cyan bg-clip-text text-xl font-black text-transparent sm:text-2xl">
            파티룸 게임
          </span>
          <div className="flex-1" />
          {teams.length > 0 && (
            <button type="button" className={headerBtn} onClick={() => setPanel((v) => !v)} aria-label="점수 패널 열기/닫기" aria-expanded={panel}>
              📊<span className="hidden sm:inline">점수판</span>
            </button>
          )}
          <button type="button" className={headerBtn} onClick={toggleMute} aria-label={muted ? '소리 켜기' : '소리 끄기'} aria-pressed={muted}>
            {muted ? '🔇' : '🔊'}
          </button>
          {teams.length > 0 && !onResult && (
            <button
              type="button"
              className={`${headerBtn} border-neon-amber text-neon-amber`}
              aria-label="최종 결과 보기"
              onClick={async () => {
                const ok = await confirmDialog({
                  title: '최종 결과를 볼까요?',
                  message: '지금까지의 점수로 순위를 공개해요.\n진행 중인 게임은 종료돼요.',
                  okText: '결과 공개',
                })
                if (ok) nav('/result')
              }}
            >
              🏆<span className="hidden sm:inline">최종 결과</span>
            </button>
          )}
        </div>
        <ScoreBar onOpenPanel={() => setPanel(true)} />
      </header>
      <ScorePanel open={panel} onClose={() => setPanel(false)} />
      <div className="flex flex-1 flex-col">
        <Outlet />
      </div>
    </div>
  )
}
