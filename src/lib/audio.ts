import { useSettings } from '../store/settings'

// 효과음은 Web Audio 오실레이터로 합성 → 오디오 파일 불필요, 오프라인 동작.
let ctx: AudioContext | null = null

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  return ctx
}

/** iOS 자동재생 제한 해제: 사용자 터치 이벤트 안에서 호출 */
export function unlockAudio() {
  const c = getCtx()
  if (!c) return
  if (c.state === 'suspended') void c.resume()
  // 무음 버퍼 한 번 재생 (구형 iOS)
  try {
    const buf = c.createBuffer(1, 1, 22050)
    const src = c.createBufferSource()
    src.buffer = buf
    src.connect(c.destination)
    src.start(0)
  } catch {
    /* 무시 */
  }
}

// 첫 터치에서 자동으로 해제 시도
if (typeof window !== 'undefined') {
  const once = () => {
    unlockAudio()
    window.removeEventListener('pointerdown', once)
    window.removeEventListener('keydown', once)
  }
  window.addEventListener('pointerdown', once)
  window.addEventListener('keydown', once)
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.25) {
  const c = getCtx()
  if (!c) return
  const t0 = c.currentTime + start
  const osc = c.createOscillator()
  const g = c.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t0)
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(g).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.05)
}

export type Sfx = 'correct' | 'wrong' | 'tick' | 'go' | 'end' | 'reveal' | 'drum' | 'fanfare' | 'pass'

export function playSfx(kind: Sfx) {
  if (useSettings.getState().muted) return
  const c = getCtx()
  if (!c) return
  if (c.state === 'suspended') void c.resume()
  switch (kind) {
    case 'correct':
      tone(880, 0, 0.12, 'triangle')
      tone(1320, 0.1, 0.22, 'triangle')
      break
    case 'wrong':
      tone(220, 0, 0.18, 'sawtooth', 0.15)
      tone(160, 0.15, 0.3, 'sawtooth', 0.15)
      break
    case 'pass':
      tone(520, 0, 0.1, 'sine', 0.15)
      tone(390, 0.08, 0.14, 'sine', 0.15)
      break
    case 'tick':
      tone(1000, 0, 0.09, 'square', 0.12)
      break
    case 'go':
      tone(1500, 0, 0.45, 'square', 0.18)
      break
    case 'end':
      tone(660, 0, 0.18, 'square', 0.16)
      tone(520, 0.2, 0.18, 'square', 0.16)
      tone(390, 0.4, 0.5, 'square', 0.16)
      break
    case 'reveal':
      tone(400, 0, 0.6, 'sine', 0.12)
      tone(800, 0.05, 0.6, 'sine', 0.08)
      break
    case 'drum':
      for (let i = 0; i < 8; i++) tone(110 + i * 8, i * 0.08, 0.07, 'triangle', 0.25)
      break
    case 'fanfare':
      ;[523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.3, 'triangle', 0.2))
      tone(1047, 0.5, 0.7, 'triangle', 0.2)
      break
  }
}

export function vibrate(pattern: number | number[]) {
  if (useSettings.getState().muted) return
  try {
    navigator.vibrate?.(pattern)
  } catch {
    /* 미지원 기기 무시 */
  }
}
