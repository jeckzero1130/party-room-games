import { useSession } from '../store/session'
import { GAME_SUBS, SONGS, SONG_TOPICS, TOPICS, remainingWords, type WordGame } from '../data'
import type { GameId, GameSub, PlayTopic, TopicChoice } from '../types'
import { subName, topicName, useT } from '../i18n'

/** 주제 타일 목록 (주제 선택 화면 · 팀 교대 시 주제 변경 창에서 공용) */
export function TopicGrid({
  game,
  onChoose,
  current,
}: {
  game: GameId
  onChoose: (topic: PlayTopic | 'random', sub: GameSub | null) => void
  /** 지금 진행 중인 주제 (주제 변경 창에서 표시용) */
  current?: { topic: PlayTopic | 'random'; sub: GameSub | null }
}) {
  const usedWords = useSession((s) => s.usedWords)
  const usedSongs = useSession((s) => s.usedSongs)
  const { t } = useT()
  const isSong = game === 'song'

  const count = (topic: PlayTopic | 'random', sub: GameSub | null) => {
    if (isSong) {
      const u = new Set(usedSongs)
      return SONGS.filter((s) => (topic === 'random' || s.topic === topic) && !u.has(s.id)).length
    }
    return remainingWords(topic as TopicChoice, sub, game as WordGame, usedWords[game as WordGame])
  }

  const tile = (key: string, emoji: string, label: string, topic: PlayTopic | 'random', sub: GameSub | null, big = false) => {
    const n = count(topic, sub)
    const isCurrent = !!current && current.topic === topic && current.sub === sub
    return (
      <button
        key={key}
        type="button"
        onClick={() => onChoose(topic, sub)}
        aria-label={t('topicAria', { label, kind: isSong ? t('kindSong') : t('kindWord'), n })}
        aria-current={isCurrent || undefined}
        className={`flex flex-col items-center justify-center rounded-3xl border-2 bg-surface p-4 transition hover:border-neon-cyan active:scale-95 ${
          isCurrent ? 'border-neon-pink' : 'border-line'
        } ${big ? 'min-h-36' : 'min-h-28'}`}
      >
        <span className={big ? 'text-5xl' : 'text-4xl'} aria-hidden>
          {emoji}
        </span>
        <span className="mt-2 text-2xl font-black">{label}</span>
        <span className="text-base text-muted">
          {isCurrent ? t('currentTopicBadge') : isSong ? t('remainingSongs', { n }) : t('remainingWords', { n })}
        </span>
      </button>
    )
  }

  return (
    <>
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
    </>
  )
}
