import { useNavigate } from 'react-router-dom'
import { hasActiveSession, useSession } from '../store/session'
import { useHistory } from '../store/history'
import { useSettings } from '../store/settings'
import { Btn, Card, Page } from '../components/ui'
import { confirmDialog } from '../components/Dialog'
import { unlockAudio } from '../lib/audio'
import { totals } from '../lib/scoring'
import { LANGS, langName, useT } from '../i18n'

export default function Home() {
  const nav = useNavigate()
  const session = useSession()
  const records = useHistory((s) => s.records)
  const { muted, toggleMute, lang, setLang } = useSettings()
  const { t } = useT()
  const active = hasActiveSession(session)
  const tot = totals(session.events, session.teams)

  const startNew = async () => {
    unlockAudio()
    if (active) {
      const ok = await confirmDialog({
        title: t('confirmNewTitle'),
        message: t('confirmNewMsg'),
        okText: t('startNew'),
        danger: true,
      })
      if (!ok) return
    }
    session.resetAll()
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
          {t('appName')}
        </h1>
        <p className="mt-3 text-xl text-muted sm:text-2xl">{t('homeTagline')}</p>
      </section>

      {active && (
        <Card className="mx-auto mb-6 max-w-2xl animate-pop border-neon-cyan">
          <h2 className="text-2xl font-black">{t('resumeTitle')}</h2>
          <p className="mt-2 text-lg text-muted">
            {session.teams.map((tm) => `${tm.name} ${t('points', { n: tot[tm.id] })}`).join(' · ')}
          </p>
          <Btn size="lg" variant="good" className="mt-4 w-full" onClick={resume}>
            {t('resume')}
          </Btn>
        </Card>
      )}

      <div className="mx-auto grid max-w-2xl gap-4">
        <Btn size="xl" onClick={startNew}>
          {active ? t('newGame') : t('startGame')}
        </Btn>
        <Btn size="lg" variant="secondary" onClick={() => nav('/history')}>
          {t('viewHistory')} {records.length > 0 && <span className="text-muted">({records.length})</span>}
        </Btn>
      </div>

      <Card className="mx-auto mt-8 max-w-2xl">
        <h2 className="mb-3 text-xl font-black">{t('settings')}</h2>
        <div className="flex flex-col gap-4">
          <div>
            <p className="mb-2 text-lg font-bold">🌐 {t('language')}</p>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t('language')}>
              {LANGS.map((l) => (
                <Btn
                  key={l}
                  role="radio"
                  lang={l}
                  aria-checked={lang === l}
                  variant={lang === l ? 'primary' : 'secondary'}
                  onClick={() => setLang(l)}
                >
                  {langName(l)}
                </Btn>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between">
            <p className="text-lg font-bold">{t('soundVibration')}</p>
            <Btn variant={muted ? 'secondary' : 'good'} onClick={toggleMute} aria-pressed={!muted}>
              {muted ? t('off') : t('on')}
            </Btn>
          </div>
        </div>
      </Card>
    </Page>
  )
}
