import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Date.now() 기준 카운트다운. 탭 전환/백그라운드에서도 종료 시각이 어긋나지 않음.
 * start() 호출 시 시작, 0이 되면 onEnd 한 번 호출.
 */
export function useCountdown(durationMs: number, onEnd?: () => void, onSecond?: (secLeft: number) => void) {
  const [endAt, setEndAt] = useState<number | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const endRef = useRef(onEnd)
  const secRef = useRef(onSecond)
  const lastSec = useRef<number | null>(null)
  endRef.current = onEnd
  secRef.current = onSecond

  useEffect(() => {
    if (endAt === null) return
    let done = false
    const tick = () => {
      if (done) return
      const t = Date.now()
      setNow(t)
      const left = endAt - t
      const sec = Math.ceil(left / 1000)
      if (sec !== lastSec.current && left > 0) {
        lastSec.current = sec
        secRef.current?.(sec)
      }
      if (left <= 0) {
        done = true
        clearInterval(timer)
        setEndAt(null)
        endRef.current?.()
      }
    }
    // 남은 시간은 항상 (종료 시각 - 현재 시각)으로 계산하므로 interval이 밀려도 오차가 쌓이지 않음
    const timer = window.setInterval(tick, 100)
    tick()
    const onVis = () => document.visibilityState === 'visible' && tick()
    document.addEventListener('visibilitychange', onVis)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [endAt])

  const start = useCallback(() => {
    lastSec.current = null
    const t = Date.now()
    setNow(t)
    setEndAt(t + durationMs)
  }, [durationMs])
  const stop = useCallback(() => setEndAt(null), [])

  const remainingMs = endAt === null ? 0 : Math.max(0, endAt - now)
  return { running: endAt !== null, remainingMs, secondsLeft: Math.ceil(remainingMs / 1000), start, stop }
}
