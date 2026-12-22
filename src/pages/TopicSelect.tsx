import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useSession } from '../store/session'
import { gameMeta } from '../games/meta'
import { buildSongQueue } from '../data'
import { Btn, Page } from '../components/ui'
import type { GameId, GameSub, PlayTopic, SongTopicChoice } from '../types'
import { unlockAudio } from '../lib/audio'
import { useT } from '../i18n'
import { TopicGrid } from '../components/TopicGrid'
import { trackGameStart } from '../lib/analytics'

const GAME_IDS: GameId[] = ['charades', 'drawing', 'pose', 'song']

export default function TopicSelect() {
  const { game } = useParams()
  const nav = useNavigate()
  const teams = useSession((s) => s.teams)
  const usedSongs = useSession((s) => s.usedSongs)
  const startPlay = useSession((s) => s.startPlay)
  const { t } = useT()
  if (teams.length === 0) return <Navigate to="/members" replace />
  if (!GAME_IDS.includes(game as GameId)) return <Navigate to="/games" replace />
  const g = gameMeta(game as GameId)
  const isSong = g.id === 'song'

  const choose = (topic: PlayTopic | 'random', sub: GameSub | null) => {
    unlockAudio()
    if (isSong) {
      startPlay('song', topic, null, { songQueue: buildSongQueue(topic as SongTopicChoice, usedSongs), songPos: 0, songDone: 0 })
    } else {
      startPlay(g.id, topic, sub)
    }
    trackGameStart(g.id, topic, isSong ? null : sub)
    nav('/play')
  }

  return (
    <Page
      title={
        <>
          {g.emoji} {t(`g_${g.id}`)}
        </>
      }
      subtitle={t('topicSub')}
      actions={
        <Btn variant="secondary" onClick={() => nav('/games')}>
          {t('backToGames')}
        </Btn>
      }
    >
      <TopicGrid game={g.id} onChoose={choose} />
      {isSong && <p className="mt-4 text-lg text-muted">{t('songTopicNote')}</p>}
    </Page>
  )
}
