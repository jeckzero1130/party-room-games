import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useSession } from '../store/session'
import { gameMeta } from '../games/meta'
import { GAME_SUBS, SONGS, TOPICS, buildSongQueue, remainingWords, type WordGame } from '../data'
import { Btn, Page } from '../components/ui'
import type { GameId, GameSub, TopicChoice } from '../types'
import { unlockAudio } from '../lib/audio'

const GAME_IDS: GameId[] = ['charades', 'drawing', 'pose', 'song']

export default function TopicSelect() {
  const { game } = useParams()
  const nav = useNavigate()
  const teams = useSession((s) => s.teams)
  const usedWords = useSession((s) => s.usedWords)
  const usedSongs = useSession((s) => s.usedSongs)
  const startPlay = useSession((s) => s.startPlay)
  if (teams.length === 0) return <Navigate to="/members" replace />
  if (!GAME_IDS.includes(game as GameId)) return <Navigate to="/games" replace />
  const g = gameMeta(game as GameId)
  const isSong = g.id === 'song'

  const count = (topic: TopicChoice, sub: GameSub | null) => {
    if (isSong) {
      const u = new Set(usedSongs)
      return SONGS.filter((s) => (topic === 'random' || s.topic === topic) && !u.has(s.id)).length
    }
    return remainingWords(topic, sub, g.id as WordGame, usedWords)
  }

  const choose = (topic: TopicChoice, sub: GameSub | null) => {
    unlockAudio()
    if (isSong) {
      startPlay('song', topic, null, { songQueue: buildSongQueue(topic, usedSongs), songPos: 0, songDone: 0 })
    } else {
      startPlay(g.id, topic, sub)
    }
    nav('/play')
  }

  const tile = (key: string, emoji: string, label: string, topic: TopicChoice, sub: GameSub | null, big = false) => {
    const n = count(topic, sub)
    return (
      <button
        key={key}
        type="button"
        onClick={() => choose(topic, sub)}
        aria-label={`${label} 주제, 남은 ${isSong ? '곡' : '제시어'} ${n}개`}
        className={`flex flex-col items-center justify-center rounded-3xl border-2 border-line bg-surface p-4 transition hover:border-neon-cyan active:scale-95 ${
          big ? 'min-h-36' : 'min-h-28'
        }`}
      >
        <span className={big ? 'text-5xl' : 'text-4xl'} aria-hidden>
          {emoji}
        </span>
        <span className="mt-2 text-2xl font-black">{label}</span>
        <span className="text-base text-muted">
          남은 {isSong ? '곡' : '제시어'} {n}
        </span>
      </button>
    )
  }

  return (
    <Page
      title={
        <>
          {g.emoji} {g.title}
        </>
      }
      subtitle="4. 주제를 고르세요"
      actions={
        <Btn variant="secondary" onClick={() => nav('/games')}>
          ← 게임 선택
        </Btn>
      }
    >
      {!isSong && (
        <section className="mb-6">
          <h2 className="mb-3 text-2xl font-black">🎮 게임</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {tile('game-all', '🎮', '게임 전체', 'game', null)}
            {GAME_SUBS.map((s) => tile(s.key, s.emoji, s.label, 'game', s.key))}
          </div>
        </section>
      )}
      <section>
        <h2 className="mb-3 text-2xl font-black">주제</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {TOPICS.filter((t) => isSong || t.key !== 'game').map((t) => tile(t.key, t.emoji, isSong && t.key === 'game' ? '게임 OST' : t.label, t.key, null, true))}
          {tile('random', '🎲', '랜덤', 'random', null, true)}
        </div>
      </section>
      {isSong && <p className="mt-4 text-lg text-muted">게임 → 게임 OST, 영화 → 영화 OST, 아이돌 → 히트곡, 그 외 → 그 단어가 제목·가사의 핵심인 노래예요.</p>}
    </Page>
  )
}
