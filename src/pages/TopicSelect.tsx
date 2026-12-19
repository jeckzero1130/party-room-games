import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useSession } from '../store/session'
import { gameMeta } from '../games/meta'
import { GAME_SUBS, SONGS, SONG_TOPICS, TOPICS, buildSongQueue, remainingWords, type WordGame } from '../data'
import { Btn, Page } from '../components/ui'
import type { GameId, GameSub, PlayTopic, SongTopicChoice, TopicChoice } from '../types'
import { unlockAudio } from '../lib/audio'
import { subName, topicName, useT } from '../i18n'

const GAME_IDS: GameId[] = ['charades', 'drawing', 'pose', 'song']

export default function TopicSelect() {
  const { game } = useParams()
  const nav = useNavigate()
  const teams = useSession((s) => s.teams)
  const usedWords = useSession((s) => s.usedWords)
  const usedSongs = useSession((s) => s.usedSongs)
  const startPlay = useSession((s) => s.startPlay)
  const { t } = useT()
  if (teams.length === 0) return <Navigate to="/members" replace />
  if (!GAME_IDS.includes(game as GameId)) return <Navigate to="/games" replace />
  const g = gameMeta(game as GameId)
  const isSong = g.id === 'song'

  const count = (topic: PlayTopic | 'random', sub: GameSub | null) => {
    if (isSong) {
      const u = new Set(usedSongs)
      return SONGS.filter((s) => (topic === 'random' || s.topic === topic) && !u.has(s.id)).length
    }
    return remainingWords(topic as TopicChoice, sub, g.id as WordGame, usedWords[g.id as WordGame])
  }

  const choose = (topic: PlayTopic | 'random', sub: GameSub | null) => {
    unlockAudio()
    if (isSong) {
      startPlay('song', topic, null, { songQueue: buildSongQueue(topic as SongTopicChoice, usedSongs), songPos: 0, songDone: 0 })
    } else {
      startPlay(g.id, topic, sub)
    }
    nav('/play')
  }

  const tile = (key: string, emoji: string, label: string, topic: PlayTopic | 'random', sub: GameSub | null, big = false) => {
    const n = count(topic, sub)
    return (
      <button
        key={key}
        type="button"
        onClick={() => choose(topic, sub)}
        aria-label={t('topicAria', { label, kind: isSong ? t('kindSong') : t('kindWord'), n })}
        className={`flex flex-col items-center justify-center rounded-3xl border-2 border-line bg-surface p-4 transition hover:border-neon-cyan active:scale-95 ${
          big ? 'min-h-36' : 'min-h-28'
        }`}
      >
        <span className={big ? 'text-5xl' : 'text-4xl'} aria-hidden>
          {emoji}
        </span>
        <span className="mt-2 text-2xl font-black">{label}</span>
        <span className="text-base text-muted">
          {isSong ? t('remainingSongs', { n }) : t('remainingWords', { n })}
        </span>
      </button>
    )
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
      {!isSong && (
        <section className="mb-6">
          <h2 className="mb-3 text-2xl font-black">{t('topicGameHeading')}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {tile('game-all', '🎮', t('topicAllGames'), 'game', null)}
            {GAME_SUBS.map((s) => tile(s.key, s.emoji, subName(t, s.key), 'game', s.key))}
          </div>
        </section>
      )}
      <section>
        <h2 className="mb-3 text-2xl font-black">{isSong ? t('songTopicHeading') : t('topicGeneralHeading')}</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {isSong
            ? SONG_TOPICS.map((tp) => tile(tp.key, tp.emoji, topicName(t, tp.key), tp.key, null, true))
            : TOPICS.filter((tp) => tp.key !== 'game').map((tp) => tile(tp.key, tp.emoji, topicName(t, tp.key), tp.key, null, true))}
          {tile('random', '🎲', topicName(t, 'random'), 'random', null, true)}
        </div>
      </section>
      {isSong && <p className="mt-4 text-lg text-muted">{t('songTopicNote')}</p>}
    </Page>
  )
}
