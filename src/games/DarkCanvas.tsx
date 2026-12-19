import { useEffect, useRef, type MutableRefObject } from 'react'
import { useT } from '../i18n'

export type Pt = [number, number]
export type Stroke = Pt[]

/**
 * 어둠 속 캔버스.
 * - draw: 검은 배경에 검은 선(=안 보임). 좌표는 0~1로 정규화해 저장.
 * - reveal: 배경이 흰색으로 밝아지고 저장한 획을 검은 선으로 다시 그리는 애니메이션.
 */
export function DarkCanvas({
  mode,
  strokesRef,
  onRevealDone,
}: {
  mode: 'draw' | 'reveal' | 'idle'
  strokesRef: MutableRefObject<Stroke[]>
  onRevealDone?: () => void
}) {
  const { t } = useT()
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const progressRef = useRef(mode === 'reveal' ? 0 : 1)
  const modeRef = useRef(mode)
  modeRef.current = mode
  const doneRef = useRef(onRevealDone)
  doneRef.current = onRevealDone

  /** 현재 진행률만큼 획 그리기 (progress 0~1, 점 개수 기준) */
  const render = () => {
    const c = canvasRef.current
    if (!c) return
    const ctx = c.getContext('2d')!
    ctx.clearRect(0, 0, c.width, c.height)
    const w = c.width
    const h = c.height
    const lw = Math.max(4, Math.min(w, h) * 0.014)
    const isReveal = modeRef.current === 'reveal'
    // draw 모드에서는 배경과 같은 검은색 선 → 보이지 않음
    ctx.strokeStyle = isReveal ? '#111111' : '#000000'
    ctx.fillStyle = ctx.strokeStyle
    ctx.lineWidth = lw
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    const strokes = strokesRef.current
    const totalPts = strokes.reduce((a, s) => a + s.length, 0)
    let budget = isReveal ? Math.floor(totalPts * progressRef.current) : totalPts
    for (const s of strokes) {
      if (budget <= 0) break
      const n = Math.min(s.length, budget)
      budget -= n
      if (n === 1) {
        ctx.beginPath()
        ctx.arc(s[0][0] * w, s[0][1] * h, lw / 2, 0, Math.PI * 2)
        ctx.fill()
        continue
      }
      ctx.beginPath()
      ctx.moveTo(s[0][0] * w, s[0][1] * h)
      for (let i = 1; i < n; i++) ctx.lineTo(s[i][0] * w, s[i][1] * h)
      ctx.stroke()
    }
  }

  // 크기 맞추기 (고해상도 대응)
  useEffect(() => {
    const wrap = wrapRef.current
    const c = canvasRef.current
    if (!wrap || !c) return
    const ro = new ResizeObserver(() => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const r = wrap.getBoundingClientRect()
      c.width = Math.max(1, Math.round(r.width * dpr))
      c.height = Math.max(1, Math.round(r.height * dpr))
      render()
    })
    ro.observe(wrap)
    return () => ro.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 그리기 입력 (Pointer Events: 손가락/Apple Pencil/마우스)
  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    const active = new Map<number, Stroke>()
    const toPt = (e: PointerEvent): Pt => {
      const r = c.getBoundingClientRect()
      return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))]
    }
    const down = (e: PointerEvent) => {
      if (modeRef.current !== 'draw') return
      e.preventDefault()
      c.setPointerCapture?.(e.pointerId)
      const s: Stroke = [toPt(e)]
      active.set(e.pointerId, s)
      strokesRef.current.push(s)
    }
    const move = (e: PointerEvent) => {
      const s = active.get(e.pointerId)
      if (!s || modeRef.current !== 'draw') return
      e.preventDefault()
      const evs = e.getCoalescedEvents?.() ?? [e]
      for (const ev of evs.length ? evs : [e]) s.push(toPt(ev))
    }
    const up = (e: PointerEvent) => {
      active.delete(e.pointerId)
    }
    c.addEventListener('pointerdown', down)
    c.addEventListener('pointermove', move)
    c.addEventListener('pointerup', up)
    c.addEventListener('pointercancel', up)
    return () => {
      c.removeEventListener('pointerdown', down)
      c.removeEventListener('pointermove', move)
      c.removeEventListener('pointerup', up)
      c.removeEventListener('pointercancel', up)
    }
  }, [strokesRef])

  // 공개 애니메이션
  useEffect(() => {
    if (mode !== 'reveal') {
      progressRef.current = mode === 'idle' ? 1 : 0
      render()
      return
    }
    progressRef.current = 0
    const DELAY = 700 // 배경이 밝아진 뒤 획이 그려짐
    const DUR = 1600
    const t0 = performance.now()
    let raf = 0
    const step = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - t0 - DELAY) / DUR))
      progressRef.current = p
      render()
      if (p < 1) raf = requestAnimationFrame(step)
      else doneRef.current?.()
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode])

  const lit = mode !== 'draw'
  return (
    <div
      ref={wrapRef}
      className="relative h-full w-full overflow-hidden rounded-[2rem] border-4 border-line"
      style={{ background: lit ? '#ffffff' : '#000000', transition: 'background-color 700ms ease-out' }}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full"
        style={{ touchAction: 'none' }}
        aria-label={mode === 'draw' ? t('canvasDrawAria') : t('canvasRevealAria')}
        role="img"
      />
    </div>
  )
}
