import React from 'react'
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { TransitionSeries, springTiming } from '@remotion/transitions'
import { fade } from '@remotion/transitions/fade'
import { slide } from '@remotion/transitions/slide'
import { wipe } from '@remotion/transitions/wipe'
import { Backdrop, Caption, Key, Pop, Pops, Screen, ShotItem, SplitText } from './kit'
import { C, H, SANS, TITLE, W } from './theme'

const SHIFT = 340
const TITLE_COLORS = [C.pink, '#e765c9', C.violet, C.violet, '#7fb4f2', C.cyan] // 캡션 공간만큼 화면을 오른쪽으로

/* ───────────── 1. 인트로 ───────────── */
const GAMES = ['🙆', '🌑', '🧘', '🎵']
const Intro: React.FC = () => {
  const f = useCurrentFrame()
  const { fps } = useVideoConfig()
  const bgS = interpolate(f, [0, 130], [0.62, 0.74])
  const sub = interpolate(f, [52, 72], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
  const glow = 0.6 + 0.4 * Math.sin(f / 12)
  return (
    <AbsoluteFill>
      <Backdrop hue="pink" />
      {/* 실제 홈 화면을 뒤에 흐리게 */}
      <AbsoluteFill style={{ perspective: 2000 }}>
        <Img
          src={staticFile('shots/home.jpg')}
          style={{
            position: 'absolute',
            left: (W - W * bgS) / 2,
            top: (H - H * bgS) / 2 + 60,
            width: W * bgS,
            height: H * bgS,
            borderRadius: 30,
            opacity: 0.28,
            filter: 'blur(6px)',
            transform: `rotateX(${interpolate(f, [0, 130], [24, 16])}deg)`,
          }}
        />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at center, ${C.bg}88 0%, ${C.bg}ee 70%)` }} />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', fontFamily: SANS }}>
        <div style={{ display: 'flex', gap: 34, marginBottom: 34 }}>
          {GAMES.map((e, i) => {
            const p = spring({ frame: f - 6 - i * 5, fps, config: { damping: 10, stiffness: 160 } })
            const bob = Math.sin((f + i * 20) / 14) * 6
            return (
              <div
                key={e}
                style={{
                  width: 132,
                  height: 132,
                  borderRadius: 36,
                  background: C.surface,
                  border: `3px solid ${[C.pink, C.violet, C.amber, C.cyan][i]}`,
                  boxShadow: `0 0 40px ${[C.pink, C.violet, C.amber, C.cyan][i]}66`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 76,
                  transform: `translateY(${(1 - p) * 120 + bob}px) scale(${p})`,
                }}
              >
                {e}
              </div>
            )
          })}
        </div>
        <div
          style={{
            fontFamily: TITLE,
            fontSize: 210,
            lineHeight: 1.1,
            filter: `drop-shadow(0 0 ${30 * glow}px ${C.pink}88)`,
            paddingBottom: 10,
          }}
        >
          <SplitText text="파티룸 게임" colors={TITLE_COLORS} delay={20} stagger={4} from={90} />
        </div>
        <div style={{ marginTop: 18, fontSize: 50, fontWeight: 800, color: C.ink, opacity: sub, transform: `translateY(${(1 - sub) * 30}px)` }}>
          한 화면으로 다 함께 즐기는 <span style={{ color: C.amber }}>파티 게임</span>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}

/* ───────────── 공통 장면 틀 ───────────── */
const Scene: React.FC<{
  hue?: 'pink' | 'cyan' | 'violet'
  shots: ShotItem[]
  keys: Key[]
  pops?: Pop[]
  caption: React.ComponentProps<typeof Caption>
  extra?: React.ReactNode
}> = ({ hue, shots, keys, pops = [], caption, extra }) => (
  <AbsoluteFill>
    <Backdrop hue={hue} />
    <Screen shots={shots} keys={keys} shiftX={SHIFT} tilt={[-7, 0]} />
    {extra}
    <Pops pops={pops} keys={keys} shiftX={SHIFT} />
    <Caption {...caption} />
  </AbsoluteFill>
)

const seq = (names: string[], start: number, step: number): ShotItem[] => names.map((name, i) => ({ name, at: start + i * step }))

/* ───────────── 2. 준비: 멤버 → 팀 → 게임 선택 ───────────── */
const Setup: React.FC = () => (
  <Scene
    hue="violet"
    shots={[
      { name: 'home', at: 0 },
      { name: 'members', at: 36 },
      { name: 'teams', at: 78 },
      { name: 'games', at: 122 },
    ]}
    keys={[
      [0, 0.5, 0.3, 0.86],
      [30, 0.48, 0.34, 1.02],
      [40, 0.48, 0.3, 0.92],
      [76, 0.47, 0.28, 1.0],
      [120, 0.47, 0.3, 0.98],
      [170, 0.46, 0.3, 1.06],
    ]}
    pops={[{ at: 92, dur: 26, text: '🎲 랜덤 팀!', color: C.cyan, x: 0.5, y: 0.3, dy: -150, dark: true }]}
    caption={{ index: 'READY', emoji: '👥', title: '팀 나누기는 랜덤으로', sub: '멤버 입력 → 랜덤 팀 뽑기\n→ 게임 선택까지 한 번에', accent: C.violet }}
  />
)

/* ───────────── 3. 몸으로 말해요 ───────────── */
const Charades: React.FC = () => (
  <Scene
    hue="pink"
    shots={[
      { name: 'ch-intro', at: 0 },
      ...seq(['ch-0', 'ch-1', 'ch-ok1', 'ch-2', 'ch-pass', 'ch-3', 'ch-ok2', 'ch-4'], 26, 17),
      { name: 'ch-6s', at: 168 },
      { name: 'ch-5s', at: 186 },
      { name: 'ch-4s', at: 202 },
      { name: 'ch-3s', at: 218 },
      { name: 'ch-done', at: 236 },
    ]}
    keys={[
      [0, 0.5, 0.45, 0.9],
      [26, 0.5, 0.55, 1.02],
      [150, 0.5, 0.56, 1.06],
      [180, 0.72, 0.24, 1.75],
      [230, 0.74, 0.23, 1.8],
      [252, 0.5, 0.56, 1.35],
      [270, 0.5, 0.56, 1.4],
    ]}
    pops={[
      { at: 60, dur: 16, text: '⭕ 정답 +1', color: C.good, x: 0.74, y: 0.94, dx: -120, dy: -110, dark: true },
      { at: 94, dur: 16, text: '⏭ 패스', color: C.surface2, x: 0.35, y: 0.94, dy: -110 },
      { at: 128, dur: 16, text: '⭕ 정답 +1', color: C.good, x: 0.74, y: 0.94, dx: -120, dy: -110, dark: true },
      { at: 188, dur: 34, text: '⏰ 5초 남음!', color: C.bad, x: 0.77, y: 0.22, dx: -40, dy: 150, dark: true },
    ]}
    caption={{ index: 'GAME 1', emoji: '🙆', title: '몸으로 말해요', sub: '제시어가 바뀌고, 60초 타이머가\n흐르고, 점수가 쌓여요', accent: C.pink }}
  />
)

/* ───────────── 4. 어둠 속 그림 맞추기 ───────────── */
const Drawing: React.FC = () => {
  const f = useCurrentFrame()
  // 불 끄기: 화면 전체를 살짝 어둡게
  const dark = interpolate(f, [34, 44, 88, 96], [0, 0.35, 0.35, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const flash = interpolate(f, [92, 96, 110], [0, 0.55, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return (
    <Scene
      hue="violet"
      shots={[
        { name: 'dr-word', at: 0 },
        { name: 'dr-dark', at: 36 },
        { name: 'dr-dark2', at: 62 },
        ...seq(['dr-rv01', 'dr-rv02', 'dr-rv03', 'dr-rv04', 'dr-rv05', 'dr-rv06', 'dr-rv07', 'dr-rv08'], 94, 7),
      ]}
      keys={[
        [0, 0.5, 0.5, 1.0],
        [30, 0.5, 0.52, 1.25],
        [92, 0.5, 0.6, 1.15],
        [150, 0.5, 0.62, 1.32],
        [196, 0.5, 0.62, 1.38],
      ]}
      extra={
        <>
          <AbsoluteFill style={{ background: '#000', opacity: dark }} />
          <AbsoluteFill style={{ background: '#fff', opacity: flash, mixBlendMode: 'overlay' }} />
        </>
      }
      pops={[
        { at: 44, dur: 40, text: '🌑 불 끄고 그리기', color: C.surface2, x: 0.5, y: 0.35, dy: -40 },
        { at: 98, dur: 26, text: '💡 불이 켜졌어요!', color: C.amber, x: 0.5, y: 0.3, dy: -30, dark: true },
        { at: 160, dur: 30, text: '🐱 고양이 정답!', color: C.good, x: 0.74, y: 0.94, dx: -120, dy: -120, dark: true },
      ]}
      caption={{ index: 'GAME 2', emoji: '🌑', title: '어둠 속 그림 맞추기', sub: '안 보이는 캔버스에 10초 그림,\n불이 켜지면 공개!', accent: C.violet }}
    />
  )
}

/* ───────────── 5. 텔레파시 포즈 ───────────── */
const Pose: React.FC = () => {
  const f = useCurrentFrame()
  const shake = f >= 120 && f < 136 ? Math.sin(f * 2.4) * (136 - f) * 0.8 : 0
  return (
    <AbsoluteFill style={{ transform: `translateX(${shake}px)` }}>
      <Scene
        hue="cyan"
        shots={[{ name: 'po-hidden', at: 0 }, ...seq(['po-5', 'po-4', 'po-3', 'po-2', 'po-1'], 22, 20), { name: 'po-stop', at: 122 }]}
        keys={[
          [0, 0.5, 0.42, 1.05],
          [22, 0.5, 0.5, 1.3],
          [118, 0.5, 0.5, 1.42],
          [150, 0.5, 0.48, 1.3],
        ]}
        pops={[{ at: 128, dur: 30, text: '🧘 모두 같은 포즈?', color: C.cyan, x: 0.5, y: 0.35, dy: -100, dark: true }]}
        caption={{ index: 'GAME 3', emoji: '🧘', title: '텔레파시 포즈', sub: '제시어 공개, 5초 카운트다운,\nSTOP! 모두 같은 포즈?', accent: C.amber }}
      />
    </AbsoluteFill>
  )
}

/* ───────────── 6. 노래 맞추기 ───────────── */
const Song: React.FC = () => (
  <Scene
    hue="cyan"
    shots={[
      { name: 'so-topics', at: 0 },
      { name: 'so-play', at: 42 },
      { name: 'so-answer', at: 80 },
      { name: 'so-correct', at: 108 },
    ]}
    keys={[
      [0, 0.48, 0.38, 1.0],
      [40, 0.47, 0.38, 1.1],
      [76, 0.45, 0.4, 1.3],
      [104, 0.42, 0.5, 1.5],
      [150, 0.42, 0.5, 1.6],
    ]}
    pops={[
      { at: 84, dur: 20, text: '🙈 진행자용 정답', color: C.surface2, x: 0.35, y: 0.62, dx: 300, dy: -40 },
      { at: 112, dur: 34, text: '🎉 프라울러 팀 +1', color: C.cyan, x: 0.62, y: 0.42, dark: true },
    ]}
    caption={{ index: 'GAME 4', emoji: '🎵', title: '노래 맞추기', sub: '8개 장르, 모든 팀 동시 참여\n먼저 맞힌 팀이 +1', accent: C.cyan }}
  />
)

/* ───────────── 7. 최종 결과 ───────────── */
const Result: React.FC = () => (
  <Scene
    hue="pink"
    shots={[{ name: 're-0', at: 0 }, ...seq(['re-1a', 're-1b', 're-2a', 're-2b', 're-3a', 're-3b'], 18, 18)]}
    keys={[
      [0, 0.5, 0.3, 1.1],
      [100, 0.5, 0.33, 1.2],
      [126, 0.5, 0.3, 1.35],
      [150, 0.5, 0.3, 1.42],
    ]}
    caption={{ index: 'FINAL', emoji: '🏆', title: '두근두근 순위 공개', sub: '게임별 점수를 합산해\n3등부터 차례로 공개!', accent: C.amber }}
  />
)

/* ───────────── 8. 아웃트로 ───────────── */
const URL = 'jeckzero1130.github.io/party-room-games'
const Outro: React.FC = () => {
  const f = useCurrentFrame()
  const { fps } = useVideoConfig()
  const typed = Math.round(interpolate(f, [40, 90], [0, URL.length], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const pill = spring({ frame: f - 32, fps, config: { damping: 15 } })
  const chips = ['🙆 몸으로 말해요', '🌑 어둠 속 그림', '🧘 텔레파시 포즈', '🎵 노래 맞추기']
  const end = interpolate(f, [128, 144], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return (
    <AbsoluteFill style={{ opacity: end }}>
      <Backdrop hue="violet" />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', fontFamily: SANS }}>
        <div style={{ fontSize: 46, fontWeight: 800, color: C.muted, opacity: interpolate(f, [0, 16], [0, 1], { extrapolateRight: 'clamp' }) }}>
          파티가 시작되는 곳
        </div>
        <div
          style={{
            fontFamily: TITLE,
            fontSize: 190,
            lineHeight: 1.15,
            filter: `drop-shadow(0 0 30px ${C.violet}88)`,
          }}
        >
          <SplitText text="파티룸 게임" colors={TITLE_COLORS} delay={4} stagger={3} from={70} />
        </div>
        <div style={{ display: 'flex', gap: 18, marginTop: 18 }}>
          {chips.map((c, i) => {
            const p = spring({ frame: f - 14 - i * 4, fps, config: { damping: 14 } })
            return (
              <span
                key={c}
                style={{
                  fontSize: 32,
                  fontWeight: 800,
                  color: C.ink,
                  background: C.surface,
                  border: `2px solid ${C.line}`,
                  borderRadius: 999,
                  padding: '10px 26px',
                  opacity: p,
                  transform: `translateY(${(1 - p) * 30}px)`,
                }}
              >
                {c}
              </span>
            )
          })}
        </div>
        <div
          style={{
            marginTop: 56,
            transform: `scale(${pill})`,
            fontSize: 48,
            fontWeight: 900,
            color: C.bg,
            background: C.pink,
            borderRadius: 999,
            padding: '20px 54px',
            boxShadow: `0 0 60px ${C.pink}99`,
            minWidth: 960,
            textAlign: 'center',
          }}
        >
          🌐 {URL.slice(0, typed)}
          <span style={{ opacity: Math.floor(f / 15) % 2 && typed < URL.length ? 0 : 1 }}>{typed < URL.length ? '|' : ''}</span>
        </div>
        <div style={{ marginTop: 26, fontSize: 32, fontWeight: 700, color: C.muted, opacity: interpolate(f, [92, 108], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) }}>
          설치 없이 브라우저에서 바로 · 한국어 · English · 日本語
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}

/* ───────────── 타임라인 ───────────── */
const T = 20
const timing = springTiming({ config: { damping: 200 }, durationInFrames: T })
export const SCENES: Array<[React.FC, number]> = [
  [Intro, 130],
  [Setup, 170],
  [Charades, 260],
  [Drawing, 186],
  [Pose, 150],
  [Song, 150],
  [Result, 150],
  [Outro, 144],
]
export const TOTAL = SCENES.reduce((a, [, d]) => a + d, 0) - T * (SCENES.length - 1)

const PRES = [
  fade(),
  slide({ direction: 'from-right' }),
  wipe({ direction: 'from-left' }),
  slide({ direction: 'from-bottom' }),
  wipe({ direction: 'from-right' }),
  slide({ direction: 'from-right' }),
  fade(),
]

export const Promo: React.FC = () => (
  <AbsoluteFill style={{ background: C.bg }}>
    <TransitionSeries>
      {SCENES.flatMap(([Comp, d], i) => {
        const out = [
          <TransitionSeries.Sequence key={`s${i}`} durationInFrames={d}>
            <Comp />
          </TransitionSeries.Sequence>,
        ]
        if (i < SCENES.length - 1)
          out.push(<TransitionSeries.Transition key={`t${i}`} presentation={PRES[i] as ReturnType<typeof fade>} timing={timing} />)
        return out
      })}
    </TransitionSeries>
  </AbsoluteFill>
)
