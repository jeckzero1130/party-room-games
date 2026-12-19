import { useCallback, useEffect, useRef, useState } from 'react'
import { useSession } from '../store/session'
import { songById } from '../data'
import { ItunesUnavailableError, lookupPreview, prefetchPreviews, type Preview } from '../lib/itunes'
import { playSfx, unlockAudio, vibrate } from '../lib/audio'
import { Btn, TeamBadge } from '../components/ui'
import { toast } from '../components/Dialog'
import { TEAM_INK, teamColor } from '../lib/teamStyle'
import type { SongItem } from '../types'
import { songText, tNow, useT } from '../i18n'

export const SONGS_PER_ROUND = 10
/** 미리듣기 없는 곡을 연속으로 이만큼 건너뛰면 멈추고 재시도 화면 */
const MAX_SKIPS = 5

type Status = 'intro' | 'loading' | 'ready' | 'answered' | 'empty' | 'offline'

// iOS: 사용자 터치로 한 번 재생된 같은 audio 요소는 이후에도 재생 가능 → 하나를 재사용
let sharedAudio: HTMLAudioElement | null = null
function getAudio() {
  if (!sharedAudio) {
    sharedAudio = new Audio()
    sharedAudio.preload = 'auto'
    ;(sharedAudio as HTMLAudioElement & { playsInline?: boolean }).playsInline = true
  }
  return sharedAudio
}

export default function SongQuiz() {
  const teams = useSession((s) => s.teams)
  const play = useSession((s) => s.play)!
  const updatePlay = useSession((s) => s.updatePlay)
  const addScore = useSession((s) => s.addScore)
  const markSongUsed = useSession((s) => s.markSongUsed)
  const queue = play.songQueue ?? []
  const pos = play.songPos ?? 0
  const done = play.songDone ?? 0
  const { t, lang } = useT()

  const [status, setStatus] = useState<Status>('intro')
  const [song, setSong] = useState<SongItem | null>(null)
  const [preview, setPreview] = useState<Preview | null>(null)
  const [peek, setPeek] = useState(false)
  const [hint, setHint] = useState(false)
  const [winner, setWinner] = useState<string | null>(null)
  const [progress, setProgress] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const loadSeq = useRef(0)
  const preloadRef = useRef<HTMLAudioElement | null>(null)
  const lastStart = useRef(pos)

  const finish = useCallback(() => {
    getAudio().pause()
    updatePlay({ finished: true })
  }, [updatePlay])

  /** pos 위치 곡을 조회하고, 재생 불가면 자동으로 다음 후보로 */
  const load = useCallback(
    async (startPos: number, autoplay: boolean) => {
      const seq = ++loadSeq.current
      lastStart.current = startPos
      const audio = getAudio()
      audio.pause()
      setStatus('loading')
      setPeek(false)
      setHint(false)
      setWinner(null)
      setProgress(0)
      if (!navigator.onLine) {
        setSong(null)
        setStatus('offline')
        return
      }
      let p = startPos
      let skipped = 0
      while (p < queue.length) {
        // 앞으로 나올 곡들을 한 번의 요청으로 미리 조회 (이미 조회한 곡은 건너뜀)
        void prefetchPreviews(queue.slice(p, p + 25).flatMap((id) => songById(id) ?? []))
        const s = songById(queue[p])
        let pv: Preview | null = null
        try {
          pv = s ? await lookupPreview(s.itunesQuery) : null
        } catch (e) {
          if (seq !== loadSeq.current) return
          // 연결 실패: 곡을 건너뛰지 않고 이 위치에서 멈춤 → 재시도
          if (e instanceof ItunesUnavailableError) {
            if (p !== startPos) updatePlay({ songPos: p })
            lastStart.current = p
            setSong(null)
            setStatus('offline')
            return
          }
          throw e
        }
        if (seq !== loadSeq.current) return
        if (s && pv) {
          if (p !== startPos) updatePlay({ songPos: p })
          setSong(s)
          setPreview(pv)
          audio.src = pv.previewUrl
          audio.currentTime = 0
          if (skipped > 0) toast(tNow('songSkipped', { n: skipped }))
          setStatus('ready')
          if (autoplay) await audio.play().catch(() => {})
          // 다음 곡 미리 조회 + 미리 버퍼링
          const nextId = queue[p + 1]
          const ns = nextId ? songById(nextId) : null
          if (ns)
            void lookupPreview(ns.itunesQuery).catch(() => null).then((npv) => {
              if (!npv) return
              const pre = preloadRef.current ?? new Audio()
              pre.preload = 'auto'
              pre.src = npv.previewUrl
              preloadRef.current = pre
            })
          return
        }
        skipped++
        p++
        if (skipped >= MAX_SKIPS) {
          updatePlay({ songPos: p })
          lastStart.current = p
          setSong(null)
          setStatus('offline')
          toast(tNow('songSkipped', { n: skipped }))
          return
        }
      }
      // 후보가 바닥남 (다시 시도는 처음 시작 위치부터)
      setSong(null)
      setStatus('empty')
    },
    [queue, updatePlay],
  )

  // 오디오 이벤트
  useEffect(() => {
    const audio = getAudio()
    const onTime = () => setProgress(audio.duration ? audio.currentTime / audio.duration : 0)
    const onPlay = () => setIsPlaying(true)
    const onPause = () => setIsPlaying(false)
    const onError = () => {
      // 미리듣기 URL이 깨진 경우 → 다음 후보로 자동 스킵
      if (!audio.src || audio.src === location.href) return
      setStatus((s) => {
        if (s === 'ready') {
          toast(tNow('songSkipOne'))
          const cur = useSession.getState().play?.songPos ?? 0
          updatePlay({ songPos: cur + 1 })
          void load(cur + 1, true)
          return 'loading'
        }
        return s
      })
    }
    audio.addEventListener('timeupdate', onTime)
    audio.addEventListener('play', onPlay)
    audio.addEventListener('pause', onPause)
    audio.addEventListener('ended', onPause)
    audio.addEventListener('error', onError)
    return () => {
      audio.removeEventListener('timeupdate', onTime)
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
      audio.removeEventListener('ended', onPause)
      audio.removeEventListener('error', onError)
      audio.pause()
    }
  }, [load, updatePlay])

  const begin = () => {
    unlockAudio()
    // 사용자 터치 안에서 audio 요소 잠금 해제
    const audio = getAudio()
    audio.muted = true
    void audio.play().catch(() => {}).finally(() => {
      audio.pause()
      audio.muted = false
    })
    void load(pos, true)
  }

  const togglePlay = async () => {
    const audio = getAudio()
    if (isPlaying) {
      audio.pause()
    } else {
      try {
        await audio.play()
      } catch {
        toast(tNow('playFailed'))
      }
    }
  }

  const replay = async () => {
    const audio = getAudio()
    audio.currentTime = 0
    try {
      await audio.play()
    } catch {
      /* 무시 */
    }
  }

  const answer = (teamId: string | null) => {
    if (!song) return
    markSongUsed(song.id)
    if (teamId) {
      addScore(teamId, 'song', 1, song.title)
      playSfx('correct')
      vibrate(40)
    } else playSfx('pass')
    setWinner(teamId ?? 'pass')
    setStatus('answered')
  }

  const nextSong = () => {
    const nd = done + 1
    if (nd >= SONGS_PER_ROUND) {
      updatePlay({ songDone: nd })
      playSfx('end')
      finish()
      return
    }
    updatePlay({ songDone: nd, songPos: pos + 1 })
    void load(pos + 1, true)
  }

  if (status === 'intro')
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-5 py-6 text-center">
        <span className="text-8xl" aria-hidden>
          🎵
        </span>
        <h2 className="text-5xl font-black sm:text-6xl">{t('songReady')}</h2>
        <p className="max-w-2xl text-2xl text-muted">
          {t('songIntro1')}
          <br />
          {t('songIntro2', { n: SONGS_PER_ROUND })} {done > 0 && t('songIntroDone', { n: done })}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          {teams.map((tm, i) => (
            <span key={tm.id} className="flex items-center gap-2 rounded-2xl bg-surface px-3 py-2 text-xl font-bold">
              <TeamBadge team={tm} index={i} size={30} /> {tm.name}
            </span>
          ))}
        </div>
        <Btn size="xl" className="mt-2 min-w-72" onClick={begin}>
          {done > 0 ? t('songContinue') : t('songStart')}
        </Btn>
      </div>
    )

  if (status === 'offline')
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-5 py-6 text-center">
        <span className="text-7xl">📡</span>
        <h2 className="text-4xl font-black">{t('songOfflineTitle')}</h2>
        <p className="max-w-xl text-xl text-muted">{t('songOfflineMsg')}</p>
        <div className="flex gap-3">
          <Btn size="lg" variant="secondary" onClick={finish}>
            {t('songEndRound')}
          </Btn>
          <Btn size="lg" onClick={() => load(lastStart.current, true)}>
            {t('retry')}
          </Btn>
        </div>
      </div>
    )

  if (status === 'empty')
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-5 py-6 text-center">
        <span className="text-7xl">📭</span>
        <h2 className="text-4xl font-black">{t('songEmptyTitle')}</h2>
        <p className="text-xl text-muted">{t('songEmptyMsg')}</p>
        <div className="flex gap-3">
          <Btn size="lg" onClick={finish}>
            {t('songEndRound')}
          </Btn>
        </div>
      </div>
    )

  const answered = status === 'answered'
  const st = song ? songText(song, lang) : null
  const winTeam = winner && winner !== 'pass' ? teams.find((tm) => tm.id === winner) : null

  return (
    <div className="flex flex-1 flex-col gap-4 py-2">
      <div className="flex items-center justify-between text-2xl font-bold">
        <span aria-live="polite">
          {t('songProgress', { n: Math.min(done + 1, SONGS_PER_ROUND), total: SONGS_PER_ROUND })}
        </span>
        {song?.hint && !answered && (
          <button
            type="button"
            onClick={() => setHint((v) => !v)}
            className="min-h-12 rounded-2xl border-2 border-line px-4 text-lg font-bold text-muted"
            aria-label={t('hintAria')}
          >
            {hint ? `💡 ${st?.hint}` : t('hintShow')}
          </button>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        {/* 재생 영역 */}
        <div className="flex flex-col items-center justify-center gap-4 rounded-[2.5rem] border-4 border-neon-cyan bg-surface p-5">
          {answered && song ? (
            <div className="flex animate-pop flex-col items-center gap-3 text-center">
              {preview?.artworkUrl ? (
                <img src={preview.artworkUrl} alt="" className="h-40 w-40 rounded-2xl object-cover shadow-xl sm:h-52 sm:w-52" />
              ) : (
                <span className="text-8xl">💿</span>
              )}
              <p className="break-keep text-4xl font-black sm:text-5xl">{st?.title}</p>
              <p className="text-2xl font-bold text-muted">{st?.artist}</p>
              <p className="text-2xl font-black" style={{ color: winTeam ? teamColor(winTeam.color).bg : undefined }}>
                {winTeam ? t('songTeamCorrect', { name: winTeam.name }) : t('songNobody')}
              </p>
            </div>
          ) : (
            <>
              <div
                className={`flex h-36 w-36 items-center justify-center rounded-full bg-surface-2 text-7xl sm:h-44 sm:w-44 ${
                  isPlaying ? 'animate-[spin_3s_linear_infinite]' : ''
                }`}
                aria-hidden
              >
                {status === 'loading' ? '⏳' : '💿'}
              </div>
              <p className="text-2xl font-bold text-muted">
                {status === 'loading' ? t('songLoading') : isPlaying ? t('songPlaying') : t('songPaused')}
              </p>
            </>
          )}
          <div className="h-3 w-full overflow-hidden rounded-full bg-surface-2" aria-hidden>
            <div className="h-full bg-neon-cyan transition-[width] duration-200" style={{ width: `${progress * 100}%` }} />
          </div>
          <div className="grid w-full grid-cols-2 gap-3">
            <Btn size="lg" variant="secondary" onClick={togglePlay} disabled={status === 'loading'} aria-label={isPlaying ? t('pauseAria') : t('playAria')}>
              {isPlaying ? t('pauseBtn') : t('playBtn')}
            </Btn>
            <Btn size="lg" variant="secondary" onClick={replay} disabled={status === 'loading'} aria-label={t('replayAria')}>
              {t('replayBtn')}
            </Btn>
          </div>
          {!answered && (
            <button
              type="button"
              onClick={() => setPeek((v) => !v)}
              className="min-h-12 w-full rounded-2xl border-2 border-dashed border-line px-4 py-2 text-xl font-bold text-muted"
              aria-label={t('hostAnswerAria')}
            >
              {peek && st ? `🤫 ${st.title} — ${st.artist}` : t('hostAnswer')}
            </button>
          )}
        </div>

        {/* 팀 버튼 */}
        <div className="flex flex-col gap-3">
          {answered ? (
            <Btn size="xl" className="flex-1" onClick={nextSong}>
              {done + 1 >= SONGS_PER_ROUND ? t('seeResults') : t('nextSong')}
            </Btn>
          ) : (
            <>
              <div className={`grid flex-1 gap-3 ${teams.length > 4 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                {teams.map((tm, i) => {
                  const c = teamColor(tm.color)
                  return (
                    <button
                      key={tm.id}
                      type="button"
                      disabled={status === 'loading'}
                      onClick={() => answer(tm.id)}
                      aria-label={t('teamCorrectAria', { name: tm.name })}
                      className="flex min-h-20 items-center gap-3 rounded-3xl px-4 text-left text-2xl font-black transition active:scale-95 disabled:opacity-40"
                      style={{ background: c.bg, color: TEAM_INK }}
                    >
                      <span className="text-3xl" aria-hidden>
                        {c.symbol}
                        <sub className="text-base">{i + 1}</sub>
                      </span>
                      <span className="min-w-0 flex-1 truncate">{tm.name}</span>
                      <span>{t('teamCorrectBtn')}</span>
                    </button>
                  )
                })}
              </div>
              <Btn size="lg" variant="secondary" onClick={() => answer(null)} disabled={status === 'loading'}>
                {t('songPass')}
              </Btn>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
