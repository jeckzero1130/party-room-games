import React from 'react'
import { AbsoluteFill, Audio, Easing, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { C, H, SANS, W } from './theme'

/* ───────────── 배경 ───────────── */
export const Backdrop: React.FC<{ hue?: 'pink' | 'cyan' | 'violet' }> = ({ hue = 'pink' }) => {
  const f = useCurrentFrame()
  const a = hue === 'pink' ? C.pink : hue === 'cyan' ? C.cyan : C.violet
  const b = hue === 'cyan' ? C.violet : C.cyan
  const x1 = 18 + Math.sin(f / 90) * 6
  const y1 = 10 + Math.cos(f / 110) * 5
  const x2 = 86 + Math.cos(f / 100) * 6
  const y2 = 82 + Math.sin(f / 80) * 6
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: 'hidden' }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(900px 640px at ${x1}% ${y1}%, ${a}38, transparent 65%), radial-gradient(900px 700px at ${x2}% ${y2}%, ${b}30, transparent 65%)`,
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage: `radial-gradient(${C.line}aa 1.4px, transparent 1.6px)`,
          backgroundSize: '44px 44px',
          backgroundPosition: `${(f * 0.25) % 44}px ${(f * 0.4) % 44}px`,
          opacity: 0.35,
          maskImage: 'radial-gradient(ellipse at center, black 30%, transparent 80%)',
          WebkitMaskImage: 'radial-gradient(ellipse at center, black 30%, transparent 80%)',
        }}
      />
    </AbsoluteFill>
  )
}

/* ───────────── 카메라 ───────────── */
/** [프레임, 초점x(0~1), 초점y(0~1), 배율] — 스크린샷의 초점이 화면 중심(+shiftX)에 오도록 이동 */
export type Key = [number, number, number, number]
const ease = Easing.bezier(0.65, 0, 0.35, 1)

export function camAt(keys: Key[], f: number) {
  if (f <= keys[0][0]) return { x: keys[0][1], y: keys[0][2], s: keys[0][3] }
  for (let i = 0; i < keys.length - 1; i++) {
    const [f0, x0, y0, s0] = keys[i]
    const [f1, x1, y1, s1] = keys[i + 1]
    if (f <= f1) {
      const t = ease((f - f0) / (f1 - f0))
      return { x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, s: Math.exp(Math.log(s0) + (Math.log(s1) - Math.log(s0)) * t) }
    }
  }
  const k = keys[keys.length - 1]
  return { x: k[1], y: k[2], s: k[3] }
}

/* 가로(1920×1080) / 세로 쇼츠(1080×1920) 공용 레이아웃 */
export type Orient = { vertical: boolean; cw: number; ch: number; cy: number }
export const LANDSCAPE: Orient = { vertical: false, cw: W, ch: H, cy: H / 2 }
export const PORTRAIT: Orient = { vertical: true, cw: H, ch: W, cy: W * 0.6 }
export const OrientCtx = React.createContext<Orient>(LANDSCAPE)
export const useOrient = () => React.useContext(OrientCtx)

/** 세로 화면에서는 콘텐츠 열(가로 약 58%)이 폭에 맞도록 배율을 줄임 */
const COLUMN_FIT = H / (0.58 * W) // 사이트 콘텐츠 열(가로 58%)이 세로 화면 폭에 꼭 맞는 배율
export const fitKeys = (keys: Key[], o: Orient, centerX = false, maxScale = Infinity): Key[] =>
  o.vertical
    ? keys.map(([f, x, y, s]) => [f, centerX ? 0.5 : x, y, Math.min(maxScale, s <= 1.12 ? COLUMN_FIT : s)] as Key)
    : keys

export function project(keys: Key[], f: number, shiftX: number, px: number, py: number, o: Orient = LANDSCAPE) {
  const { x, y, s } = camAt(keys, f)
  const tx = o.cw / 2 + shiftX - x * W * s
  const ty = o.cy - y * H * s
  return { sx: tx + px * W * s, sy: ty + py * H * s, s, tx, ty }
}

export type ShotItem = { name: string; at: number }

/** 실제 웹사이트 스크린샷을 '떠 있는 화면'으로 배치하고 카메라로 확대·이동 */
export const Screen: React.FC<{ shots: ShotItem[]; keys: Key[]; shiftX?: number; tilt?: [number, number]; fadeFrames?: number }> = ({
  shots,
  keys,
  shiftX = 0,
  tilt = [0, 0],
  fadeFrames = 5,
}) => {
  const f = useCurrentFrame()
  const o = useOrient()
  const { s, tx, ty } = project(keys, f, shiftX, 0, 0, o)
  const rot = interpolate(f, [0, 40], tilt, { extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
  const visible = shots.filter((sh, i) => sh.at <= f && (i === shots.length - 1 || f < shots[i + 1].at + fadeFrames))
  return (
    <AbsoluteFill style={{ perspective: 2600 }}>
      <AbsoluteFill style={{ transform: `rotateY(${rot}deg)`, transformOrigin: '60% 50%' }}>
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: W,
            height: H,
            transformOrigin: '0 0',
            transform: `translate(${tx}px, ${ty}px) scale(${s})`,
            borderRadius: 26,
            overflow: 'hidden',
            boxShadow: `0 0 0 ${2 / s}px ${C.line}, 0 50px 140px rgba(0,0,0,0.65), 0 0 120px ${C.violet}22`,
            background: C.bg,
          }}
        >
          {visible.map((sh) => (
            <Img
              key={sh.name}
              src={staticFile(`shots/${sh.name}.jpg`)}
              style={{
                position: 'absolute',
                inset: 0,
                width: W,
                height: H,
                opacity: interpolate(f, [sh.at, sh.at + fadeFrames], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
              }}
            />
          ))}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}

/* ───────────── 텍스트 애니메이션 ───────────── */
export const SplitText: React.FC<{ text: string; delay?: number; stagger?: number; style?: React.CSSProperties; from?: number; colors?: string[] }> = ({
  text,
  delay = 0,
  stagger = 2,
  style,
  from = 50,
  colors,
}) => {
  const f = useCurrentFrame()
  const { fps } = useVideoConfig()
  return (
    <span style={{ display: 'inline-block', whiteSpace: 'pre', ...style }}>
      {[...text].map((ch, i) => {
        const p = spring({ frame: f - delay - i * stagger, fps, config: { damping: 14, stiffness: 140, mass: 0.7 } })
        return (
          <span
            key={i}
            style={{
              display: 'inline-block',
              transform: `translateY(${(1 - p) * from}px) scale(${0.7 + 0.3 * p})`,
              opacity: Math.min(1, p * 1.4),
              color: colors ? colors[i % colors.length] : undefined,
            }}
          >
            {ch}
          </span>
        )
      })}
    </span>
  )
}

/** 왼쪽 캡션 패널: 번호 칩 + 큰 제목 + 설명 */
export const Caption: React.FC<{ index: string; emoji: string; title: string; sub: string; accent: string; delay?: number }> = ({
  index,
  emoji,
  title,
  sub,
  accent,
  delay = 6,
}) => {
  const f = useCurrentFrame()
  const { fps } = useVideoConfig()
  const o = useOrient()
  const chip = spring({ frame: f - delay, fps, config: { damping: 16 } })
  const line = interpolate(f - delay, [0, 24], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
  const subP = interpolate(f - delay - 18, [0, 20], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <AbsoluteFill
        style={{
          background: o.vertical
            ? `linear-gradient(180deg, ${C.bg}f7 0%, ${C.bg}ee 24%, ${C.bg}99 33%, transparent 40%)`
            : `linear-gradient(90deg, ${C.bg}f7 0%, ${C.bg}ee 28%, ${C.bg}aa 38%, transparent 50%)`,
        }}
      />
      <div
        style={
          o.vertical
            ? { position: 'absolute', left: 80, right: 80, top: 150, display: 'flex', flexDirection: 'column', fontFamily: SANS }
            : { position: 'absolute', left: 110, top: 0, bottom: 0, width: 600, display: 'flex', flexDirection: 'column', justifyContent: 'center', fontFamily: SANS }
        }
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, transform: `translateX(${(1 - chip) * -40}px)`, opacity: chip }}>
          <span
            style={{
              fontSize: 30,
              fontWeight: 900,
              color: C.bg,
              background: accent,
              borderRadius: 999,
              padding: '6px 20px',
              letterSpacing: 2,
              boxShadow: `0 0 30px ${accent}88`,
            }}
          >
            {index}
          </span>
          <span style={{ height: 4, width: 160 * line, background: `linear-gradient(90deg, ${accent}, transparent)`, borderRadius: 4 }} />
        </div>
        <div style={{ marginTop: 26, fontSize: o.vertical ? 96 : 84, lineHeight: 1.12, fontWeight: 900, color: C.ink, letterSpacing: -2 }}>
          <SplitText text={emoji} delay={delay + 2} style={{ marginRight: 18 }} />
          {o.vertical ? null : <br />}
          <SplitText text={title} delay={delay + 6} stagger={2} />
        </div>
        <div
          style={{
            marginTop: 28,
            fontSize: o.vertical ? 42 : 38,
            lineHeight: 1.45,
            fontWeight: 700,
            color: C.muted,
            opacity: subP,
            transform: `translateY(${(1 - subP) * 24}px)`,
            whiteSpace: 'pre-line',
          }}
        >
          {sub}
        </div>
      </div>
    </AbsoluteFill>
  )
}

/** 화면 위 특정 지점(스크린샷 좌표)에 붙는 팝업 배지 */
export type Pop = { at: number; dur: number; text: string; color: string; x: number; y: number; dx?: number; dy?: number; dark?: boolean }
export const Pops: React.FC<{ pops: Pop[]; keys: Key[]; shiftX?: number }> = ({ pops, keys, shiftX = 0 }) => {
  const f = useCurrentFrame()
  const o = useOrient()
  const { fps } = useVideoConfig()
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {pops.map((p, i) => {
        if (f < p.at || f > p.at + p.dur + 12) return null
        const pr = project(keys, f, shiftX, p.x, p.y, o)
        const sx = Math.min(Math.max(pr.sx + (p.dx ?? 0), 250), o.cw - 250) - (p.dx ?? 0)
        const sy = pr.sy
        const inP = spring({ frame: f - p.at, fps, config: { damping: 11, stiffness: 180 } })
        const out = interpolate(f, [p.at + p.dur, p.at + p.dur + 12], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
        const rise = interpolate(f, [p.at, p.at + p.dur + 12], [0, -40])
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: sx + (p.dx ?? 0),
              top: sy + (p.dy ?? 0) + rise,
              transform: `translate(-50%, -50%) scale(${inP}) rotate(${(1 - inP) * -8}deg)`,
              opacity: out,
              fontFamily: SANS,
              fontSize: 54,
              fontWeight: 900,
              color: p.dark ? C.bg : C.ink,
              background: p.color,
              padding: '14px 34px',
              borderRadius: 999,
              whiteSpace: 'nowrap',
              boxShadow: `0 16px 50px rgba(0,0,0,0.5), 0 0 50px ${p.color}aa`,
              border: '4px solid rgba(255,255,255,0.85)',
            }}
          >
            {p.text}
          </div>
        )
      })}
    </AbsoluteFill>
  )
}

/* ───────────── 효과음 ───────────── */
/** [장면 내 프레임, public/audio/{이름}.wav, 볼륨] */
export type Cue = [number, string, number?]
export const Sfx: React.FC<{ cues: Cue[] }> = ({ cues }) => (
  <>
    {cues.map(([at, name, vol = 1], i) => (
      <Sequence key={i} from={at} layout="none">
        <Audio src={staticFile(`audio/${name}.wav`)} volume={vol * 0.55} />
      </Sequence>
    ))}
  </>
)

/** 세로 쇼츠 하단: 4가지 게임 진행 표시 + 주소 */
const FOOT = [
  ['🙆', '몸으로 말해요'],
  ['🌑', '어둠 속 그림'],
  ['🧘', '텔레파시 포즈'],
  ['🎵', '노래 맞추기'],
]
export const ShortsFooter: React.FC<{ active: number }> = ({ active }) => {
  const f = useCurrentFrame()
  const p = interpolate(f, [8, 26], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 70,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 22,
        fontFamily: SANS,
        opacity: p,
        transform: `translateY(${(1 - p) * 30}px)`,
      }}
    >
      <div style={{ display: 'flex', gap: 14 }}>
        {FOOT.map(([e, name], i) => {
          const on = i === active
          return (
            <div
              key={name}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: on ? '12px 24px' : '12px 16px',
                borderRadius: 999,
                fontSize: 30,
                fontWeight: 800,
                color: on ? C.bg : C.muted,
                background: on ? C.amber : `${C.surface}dd`,
                border: `2px solid ${on ? C.amber : C.line}`,
                boxShadow: on ? `0 0 30px ${C.amber}88` : 'none',
              }}
            >
              <span>{e}</span>
              {on && <span>{name}</span>}
            </div>
          )
        })}
      </div>
      <div style={{ fontSize: 28, fontWeight: 700, color: C.muted, letterSpacing: 0.5 }}>🌐 partyroomgames.github.io/party-room-games</div>
    </div>
  )
}
