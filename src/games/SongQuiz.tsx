import { useCallback, useEffect, useRef, useState } from 'react'
import { useSession } from '../store/session'
import { songById } from '../data'
import { ItunesUnavailableError, lookupPreview, type Preview } from '../lib/itunes'
import { playSfx, unlockAudio, vibrate } from '../lib/audio'
import { Btn, TeamBadge } from '../components/ui'
import { toast } from '../components/Dialog'
import { TEAM_INK, teamColor } from '../lib/teamStyle'
import type { SongItem } from '../types'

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
          if (skipped > 0) toast(`재생할 수 없는 곡 ${skipped}개를 건너뛰었어요`)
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
          toast(`재생할 수 없는 곡 ${skipped}개를 건너뛰었어요`)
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
          toast('재생할 수 없는 곡이라 건너뛰어요')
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
        toast('재생이 안 돼요. 다시 눌러 주세요')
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
        <h2 className="text-5xl font-black sm:text-6xl">모든 팀 준비!</h2>
        <p className="max-w-2xl text-2xl text-muted">
          노래를 듣고 먼저 맞힌 팀이 1점! 정답을 외친 팀의 버튼을 눌러 주세요.
          <br />총 {SONGS_PER_ROUND}곡 {done > 0 && `(${done}곡 진행됨)`}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          {teams.map((t, i) => (
            <span key={t.id} className="flex items-center gap-2 rounded-2xl bg-surface px-3 py-2 text-xl font-bold">
              <TeamBadge team={t} index={i} size={30} /> {t.name}
            </span>
          ))}
        </div>
        <Btn size="xl" className="mt-2 min-w-72" onClick={begin}>
          {done > 0 ? '이어서 듣기 ▶' : '시작! ▶'}
        </Btn>
      </div>
    )

  if (status === 'offline')
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-5 py-6 text-center">
        <span className="text-7xl">📡</span>
        <h2 className="text-4xl font-black">노래 서버에 연결할 수 없어요</h2>
        <p className="max-w-xl text-xl text-muted">인터넷 연결을 확인하고 잠시 뒤 다시 시도해 주세요. 지금까지 진행한 곡과 점수는 그대로예요.</p>
        <div className="flex gap-3">
          <Btn size="lg" variant="secondary" onClick={finish}>
            이번 게임 끝내기
          </Btn>
          <Btn size="lg" onClick={() => load(lastStart.current, true)}>
            다시 시도 🔄
          </Btn>
        </div>
      </div>
    )

  if (status === 'empty')
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-5 py-6 text-center">
        <span className="text-7xl">📭</span>
        <h2 className="text-4xl font-black">재생할 수 있는 곡이 더 없어요</h2>
        <p className="text-xl text-muted">이 세션에서 나올 수 있는 곡을 모두 사용했어요.</p>
        <div className="flex gap-3">
          <Btn size="lg" onClick={finish}>
            이번 게임 끝내기
          </Btn>
        </div>
      </div>
    )

  const answered = status === 'answered'
  const winTeam = winner && winner !== 'pass' ? teams.find((t) => t.id === winner) : null

  return (
    <div className="flex flex-1 flex-col gap-4 py-2">
      <div className="flex items-center justify-between text-2xl font-bold">
        <span aria-live="polite">
          🎵 {Math.min(done + 1, SONGS_PER_ROUND)} / {SONGS_PER_ROUND}곡
        </span>
        {song?.hint && !answered && (
          <button
            type="button"
            onClick={() => setHint((v) => !v)}
            className="min-h-12 rounded-2xl border-2 border-line px-4 text-lg font-bold text-muted"
            aria-label="힌트 보기/숨기기"
          >
            {hint ? `💡 ${song.hint}` : '💡 힌트 보기'}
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
              <p className="break-keep text-4xl font-black sm:text-5xl">{song.title}</p>
              <p className="text-2xl font-bold text-muted">{song.artist}</p>
              <p className="text-2xl font-black" style={{ color: winTeam ? teamColor(winTeam.color).bg : undefined }}>
                {winTeam ? `🎉 ${winTeam.name} 팀 정답!` : '패스 — 아무도 못 맞혔어요'}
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
                {status === 'loading' ? '곡 불러오는 중…' : isPlaying ? '재생 중' : '일시정지'}
              </p>
            </>
          )}
          <div className="h-3 w-full overflow-hidden rounded-full bg-surface-2" aria-hidden>
            <div className="h-full bg-neon-cyan transition-[width] duration-200" style={{ width: `${progress * 100}%` }} />
          </div>
          <div className="grid w-full grid-cols-2 gap-3">
            <Btn size="lg" variant="secondary" onClick={togglePlay} disabled={status === 'loading'} aria-label={isPlaying ? '일시정지' : '재생'}>
              {isPlaying ? '⏸ 일시정지' : '▶ 재생'}
            </Btn>
            <Btn size="lg" variant="secondary" onClick={replay} disabled={status === 'loading'} aria-label="처음부터 다시 듣기">
              ⏮ 다시 듣기
            </Btn>
          </div>
          {!answered && (
            <button
              type="button"
              onClick={() => setPeek((v) => !v)}
              className="min-h-12 w-full rounded-2xl border-2 border-dashed border-line px-4 py-2 text-xl font-bold text-muted"
              aria-label="진행자용 정답 보기/숨기기"
            >
              {peek && song ? `🤫 ${song.title} — ${song.artist}` : '🙈 진행자용 정답 보기 (탭)'}
            </button>
          )}
        </div>

        {/* 팀 버튼 */}
        <div className="flex flex-col gap-3">
          {answered ? (
            <Btn size="xl" className="flex-1" onClick={nextSong}>
              {done + 1 >= SONGS_PER_ROUND ? '결과 보기 →' : '다음 곡 →'}
            </Btn>
          ) : (
            <>
              <div className={`grid flex-1 gap-3 ${teams.length > 4 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                {teams.map((t, i) => {
                  const c = teamColor(t.color)
                  return (
                    <button
                      key={t.id}
                      type="button"
                      disabled={status === 'loading'}
                      onClick={() => answer(t.id)}
                      aria-label={`${t.name} 팀 정답, 1점 추가`}
                      className="flex min-h-20 items-center gap-3 rounded-3xl px-4 text-left text-2xl font-black transition active:scale-95 disabled:opacity-40"
                      style={{ background: c.bg, color: TEAM_INK }}
                    >
                      <span className="text-3xl" aria-hidden>
                        {c.symbol}
                        <sub className="text-base">{i + 1}</sub>
                      </span>
                      <span className="min-w-0 flex-1 truncate">{t.name}</span>
                      <span>정답 +1</span>
                    </button>
                  )
                })}
              </div>
              <Btn size="lg" variant="secondary" onClick={() => answer(null)} disabled={status === 'loading'}>
                패스 (정답 공개) ⏭
              </Btn>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
