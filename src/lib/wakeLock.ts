import { useEffect } from 'react'

type Sentinel = { release: () => Promise<void>; released: boolean }

/** 화면 꺼짐 방지. 미지원 브라우저는 조용히 무시. */
export function useWakeLock(active = true) {
  useEffect(() => {
    if (!active) return
    const wl = (navigator as unknown as { wakeLock?: { request: (t: 'screen') => Promise<Sentinel> } }).wakeLock
    if (!wl) return
    let sentinel: Sentinel | null = null
    let cancelled = false
    const request = async () => {
      try {
        const s = await wl.request('screen')
        if (cancelled) void s.release()
        else sentinel = s
      } catch {
        /* 권한 거부/미지원 무시 */
      }
    }
    const onVis = () => {
      if (document.visibilityState === 'visible' && (!sentinel || sentinel.released)) void request()
    }
    void request()
    document.addEventListener('visibilitychange', onVis)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVis)
      void sentinel?.release().catch(() => {})
    }
  }, [active])
}
