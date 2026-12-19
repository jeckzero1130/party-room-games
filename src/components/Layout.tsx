import { useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useSession } from '../store/session'
import { useSettings } from '../store/settings'
import { ScoreBar } from './ScoreBar'
import { ScorePanel } from './ScorePanel'
import { confirmDialog } from './Dialog'
import { useT } from '../i18n'

export function Layout() {
  const [panel, setPanel] = useState(false)
  const nav = useNavigate()
  const loc = useLocation()
  const teams = useSession((s) => s.teams)
  const muted = useSettings((s) => s.muted)
  const toggleMute = useSettings((s) => s.toggleMute)
  const { t, lang } = useT()
  useEffect(() => {
    document.documentElement.lang = lang
    document.title = t('appName')
  }, [lang, t])
  const onResult = loc.pathname.startsWith('/result')

  const headerBtn =
    'inline-flex min-h-12 min-w-12 items-center justify-center gap-1 rounded-2xl border-2 border-line bg-surface px-3 text-lg font-bold active:scale-95'

  return (
    <div className="app-shell flex flex-col">
      <header className="safe-top sticky top-0 z-40 border-b-2 border-line/60 bg-bg/90 backdrop-blur">
        <div className="flex items-center gap-2 px-3 py-2 sm:px-4">
          <button type="button" className={headerBtn} onClick={() => nav('/')} aria-label={t('toHome')}>
            🏠<span className="hidden sm:inline">{t('home')}</span>
          </button>
          <span className="truncate bg-gradient-to-r from-neon-pink to-neon-cyan bg-clip-text text-xl font-black text-transparent sm:text-2xl">
            {t('appName')}
          </span>
          <div className="flex-1" />
          {teams.length > 0 && (
            <button type="button" className={headerBtn} onClick={() => setPanel((v) => !v)} aria-label={t('scorePanelToggle')} aria-expanded={panel}>
              📊<span className="hidden sm:inline">{t('scoreboard')}</span>
            </button>
          )}
          <button type="button" className={headerBtn} onClick={toggleMute} aria-label={muted ? t('soundOn') : t('soundOff')} aria-pressed={muted}>
            {muted ? '🔇' : '🔊'}
          </button>
          {teams.length > 0 && !onResult && (
            <button
              type="button"
              className={`${headerBtn} border-neon-amber text-neon-amber`}
              aria-label={t('finalResultAria')}
              onClick={async () => {
                const ok = await confirmDialog({
                  title: t('confirmResultTitle'),
                  message: t('confirmResultMsgPlaying'),
                  okText: t('revealResult'),
                })
                if (ok) nav('/result')
              }}
            >
              🏆<span className="hidden sm:inline">{t('finalResult')}</span>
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
