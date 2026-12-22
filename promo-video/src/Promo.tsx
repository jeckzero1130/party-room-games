import React from 'react'
import { AbsoluteFill, Audio, Easing, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { TransitionSeries, springTiming } from '@remotion/transitions'
import { fade } from '@remotion/transitions/fade'
import { slide } from '@remotion/transitions/slide'
import { wipe } from '@remotion/transitions/wipe'
import { Backdrop, Caption, Cue, fitKeys, Key, LANDSCAPE, OrientCtx, Pop, Pops, PORTRAIT, Screen, Sfx, ShotItem, SplitText, useOrient, ShortsFooter } from './kit'
import { C, H, SANS, TITLE, W } from './theme'

const SHIFT = 340
const TITLE_COLORS = [C.pink, '#e765c9', C.violet, C.violet, '#7fb4f2', C.cyan] // 캡션 공간만큼 화면을 오른쪽으로

/* ───────────── 1. 인트로 ───────────── */
const GAMES = ['🙆', '🌑', '🧘', '🎵']
const Intro: React.FC = () => {
  const f = useCurrentFrame()
  const o = useOrient()
  const { fps } = useVideoConfig()
  const bgS = interpolate(f, [0, 180], [0.62, 0.76])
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
            left: (o.cw - W * bgS) / 2,
            top: (o.ch - H * bgS) / 2 + 60,
            width: W * bgS,
            height: H * bgS,
            borderRadius: 30,
            opacity: 0.28,
            filter: 'blur(6px)',
            transform: `rotateX(${interpolate(f, [0, 180], [24, 14])}deg)`,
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
            fontSize: o.vertical ? 156 : 210,
            lineHeight: 1.1,
            filter: `drop-shadow(0 0 ${30 * glow}px ${C.pink}88)`,
            paddingBottom: 10,
          }}
        >
          <SplitText text="파티룸 게임" colors={TITLE_COLORS} delay={20} stagger={4} from={90} />
        </div>
        <div style={{ marginTop: 18, fontSize: o.vertical ? 46 : 50, maxWidth: 900, textAlign: 'center', lineHeight: 1.4, fontWeight: 800, color: C.ink, opacity: sub, transform: `translateY(${(1 - sub) * 30}px)` }}>
          한 화면으로 다 함께 즐기는{o.vertical ? <br /> : ' '}<span style={{ color: C.amber }}>파티 게임</span>
        </div>
      </AbsoluteFill>
      <Sfx cues={[[6, 'pop', 0.5], [11, 'pop', 0.5], [16, 'pop', 0.5], [21, 'pop', 0.5], [24, 'shimmer', 0.7]]} />
    </AbsoluteFill>
  )
}

/* ───────────── 공통 장면 틀 ───────────── */
const Scene: React.FC<{
  hue?: 'pink' | 'cyan' | 'violet'
  shots: ShotItem[]
  keys: Key[]
  pops?: Pop[]
  sfx?: Cue[]
  caption: React.ComponentProps<typeof Caption>
  extra?: React.ReactNode
  centerX?: boolean
  vMax?: number
}> = ({ hue, shots, keys, pops = [], sfx = [], caption, extra, centerX, vMax }) => {
  const o = useOrient()
  const k = fitKeys(keys, o, centerX, vMax)
  const shift = o.vertical ? 0 : SHIFT
  return (
    <AbsoluteFill>
      <Backdrop hue={hue} />
      <Screen shots={shots} keys={k} shiftX={shift} tilt={[-7, 0]} fadeFrames={7} />
      {extra}
      <Pops pops={pops} keys={k} shiftX={shift} />
      <Caption {...caption} />
      {o.vertical && <AbsoluteFill style={{ background: `linear-gradient(0deg, ${C.bg}f2 0%, ${C.bg}cc 9%, transparent 16%)` }} />}
      {o.vertical && <ShortsFooter active={caption.index.startsWith('GAME') ? Number(caption.index.slice(5)) - 1 : -1} />}
      <Sfx cues={sfx} />
    </AbsoluteFill>
  )
}

const seq = (names: string[], start: number, step: number): ShotItem[] => names.map((name, i) => ({ name, at: start + i * step }))

/* ───────────── 2. 준비: 홈 → 멤버 → 팀 → 게임 선택 ───────────── */
const Setup: React.FC = () => (
  <Scene
    centerX
    hue="violet"
    shots={[
      { name: 'home', at: 0 },
      { name: 'members', at: 52 },
      { name: 'teams', at: 112 },
      { name: 'games', at: 178 },
    ]}
    keys={[
      [0, 0.5, 0.3, 0.86],
      [46, 0.48, 0.34, 1.02],
      [58, 0.48, 0.3, 0.92],
      [106, 0.47, 0.28, 1.0],
      [172, 0.47, 0.3, 0.98],
      [238, 0.46, 0.3, 1.08],
    ]}
    pops={[{ at: 126, dur: 40, text: '🎲 랜덤 팀!', color: C.cyan, x: 0.5, y: 0.3, dy: -150, dark: true }]}
    sfx={[
      [50, 'click', 0.7],
      [110, 'click', 0.7],
      [126, 'reveal', 0.9],
      [176, 'click', 0.7],
    ]}
    caption={{ index: 'READY', emoji: '👥', title: '팀 나누기는 랜덤으로', sub: '멤버 입력 → 랜덤 팀 뽑기\n→ 게임 선택까지 한 번에', accent: C.violet }}
  />
)

/* ───────────── 3. 몸으로 말해요 ───────────── */
const Charades: React.FC = () => (
  <Scene
    hue="pink"
    shots={[
      { name: 'ch-intro', at: 0 },
      ...seq(['ch-0', 'ch-1', 'ch-ok1', 'ch-2', 'ch-pass', 'ch-3', 'ch-ok2', 'ch-4'], 44, 28),
      { name: 'ch-6s', at: 268 },
      { name: 'ch-5s', at: 290 },
      { name: 'ch-4s', at: 312 },
      { name: 'ch-3s', at: 334 },
      { name: 'ch-done', at: 352 },
    ]}
    keys={[
      [0, 0.5, 0.45, 0.9],
      [44, 0.5, 0.55, 1.02],
      [244, 0.5, 0.56, 1.06],
      [282, 0.72, 0.24, 1.7],
      [340, 0.74, 0.23, 1.75],
      [368, 0.5, 0.56, 1.35],
      [400, 0.5, 0.56, 1.42],
    ]}
    pops={[
      { at: 100, dur: 24, text: '⭕ 정답 +1', color: C.good, x: 0.74, y: 0.94, dx: -120, dy: -110, dark: true },
      { at: 156, dur: 24, text: '⏭ 패스', color: C.surface2, x: 0.35, y: 0.94, dy: -110 },
      { at: 212, dur: 24, text: '⭕ 정답 +1', color: C.good, x: 0.74, y: 0.94, dx: -120, dy: -110, dark: true },
      { at: 292, dur: 44, text: '⏰ 5초 남음!', color: C.bad, x: 0.77, y: 0.22, dx: -40, dy: 150, dark: true },
    ]}
    sfx={[
      [40, 'click', 0.6],
      [44, 'go', 0.5],
      [100, 'correct'],
      [156, 'pass'],
      [212, 'correct'],
      [290, 'tick', 0.7],
      [312, 'tick', 0.7],
      [334, 'tick', 0.7],
      [352, 'end', 0.8],
    ]}
    caption={{ index: 'GAME 1', emoji: '🙆', title: '몸으로 말해요', sub: '제시어가 바뀌고, 60초 타이머가\n흐르고, 점수가 쌓여요', accent: C.pink }}
  />
)

/* ───────────── 4. 어둠 속 그림 맞추기 ───────────── */
const Drawing: React.FC = () => {
  const f = useCurrentFrame()
  // 불 끄기: 화면 전체를 살짝 어둡게
  const dark = interpolate(f, [60, 72, 142, 150], [0, 0.35, 0.35, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const flash = interpolate(f, [146, 150, 168], [0, 0.55, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return (
    <Scene
      hue="violet"
      shots={[
        { name: 'dr-word', at: 0 },
        { name: 'dr-dark', at: 62 },
        { name: 'dr-dark2', at: 100 },
        ...seq(['dr-rv01', 'dr-rv02', 'dr-rv03', 'dr-rv04', 'dr-rv05', 'dr-rv06', 'dr-rv07', 'dr-rv08'], 150, 9),
      ]}
      keys={[
        [0, 0.5, 0.5, 1.0],
        [52, 0.5, 0.52, 1.25],
        [146, 0.5, 0.6, 1.15],
        [222, 0.5, 0.62, 1.32],
        [280, 0.5, 0.62, 1.4],
      ]}
      extra={
        <>
          <AbsoluteFill style={{ background: '#000', opacity: dark }} />
          <AbsoluteFill style={{ background: '#fff', opacity: flash, mixBlendMode: 'overlay' }} />
        </>
      }
      pops={[
        { at: 72, dur: 60, text: '🌑 불 끄고 그리기', color: C.surface2, x: 0.5, y: 0.35, dy: -40 },
        { at: 156, dur: 40, text: '💡 불이 켜졌어요!', color: C.amber, x: 0.5, y: 0.3, dy: -30, dark: true },
        { at: 226, dur: 46, text: '🐱 고양이 정답!', color: C.good, x: 0.74, y: 0.94, dx: -120, dy: -120, dark: true },
      ]}
      sfx={[
        [60, 'lights-off'],
        [146, 'lights-on'],
        [150, 'reveal', 0.7],
        [226, 'correct'],
      ]}
      caption={{ index: 'GAME 2', emoji: '🌑', title: '어둠 속 그림 맞추기', sub: '안 보이는 캔버스에 10초 그림,\n불이 켜지면 공개!', accent: C.violet }}
    />
  )
}

/* ───────────── 5. 텔레파시 포즈 ───────────── */
const Pose: React.FC = () => {
  const f = useCurrentFrame()
  const shake = f >= 190 && f < 206 ? Math.sin(f * 2.4) * (206 - f) * 0.8 : 0
  return (
    <AbsoluteFill style={{ transform: `translateX(${shake}px)` }}>
      <Scene
        hue="cyan"
        shots={[{ name: 'po-hidden', at: 0 }, ...seq(['po-5', 'po-4', 'po-3', 'po-2', 'po-1'], 40, 30), { name: 'po-stop', at: 190 }]}
        keys={[
          [0, 0.5, 0.42, 1.05],
          [40, 0.5, 0.5, 1.3],
          [186, 0.5, 0.5, 1.42],
          [230, 0.5, 0.48, 1.3],
        ]}
        pops={[{ at: 198, dur: 34, text: '🧘 모두 같은 포즈?', color: C.cyan, x: 0.5, y: 0.35, dy: -100, dark: true }]}
        sfx={[
          [36, 'click', 0.6],
          [40, 'tick', 0.7],
          [70, 'tick', 0.7],
          [100, 'tick', 0.7],
          [130, 'tick', 0.7],
          [160, 'tick', 0.7],
          [190, 'go', 0.6],
          [198, 'pop', 0.6],
        ]}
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
      { name: 'so-play', at: 66 },
      { name: 'so-answer', at: 126 },
      { name: 'so-correct', at: 176 },
    ]}
    keys={[
      [0, 0.48, 0.38, 1.0],
      [60, 0.47, 0.38, 1.1],
      [120, 0.45, 0.4, 1.3],
      [170, 0.42, 0.5, 1.5],
      [240, 0.42, 0.5, 1.6],
    ]}
    pops={[
      { at: 132, dur: 36, text: '🙈 진행자용 정답', color: C.surface2, x: 0.35, y: 0.62, dx: 300, dy: -40 },
      { at: 180, dur: 50, text: '🎉 프라울러 팀 +1', color: C.cyan, x: 0.62, y: 0.42, dark: true },
    ]}
    sfx={[
      [62, 'click', 0.7],
      [126, 'click', 0.6],
      [132, 'pop', 0.6],
      [178, 'correct'],
    ]}
    caption={{ index: 'GAME 4', emoji: '🎵', title: '노래 맞추기', sub: '8개 장르, 모든 팀 동시 참여\n먼저 맞힌 팀이 +1', accent: C.cyan }}
  />
)

/* ───────────── 7. 최종 결과 ───────────── */
const Result: React.FC = () => (
  <Scene
    vMax={1.0}
    hue="pink"
    shots={[
      { name: 're-0', at: 0 },
      { name: 're-1a', at: 30 },
      { name: 're-1b', at: 66 },
      { name: 're-2a', at: 94 },
      { name: 're-2b', at: 130 },
      { name: 're-3a', at: 156 },
      { name: 're-3b', at: 196 },
    ]}
    keys={[
      [0, 0.5, 0.3, 1.1],
      [160, 0.5, 0.33, 1.2],
      [196, 0.5, 0.3, 1.35],
      [240, 0.5, 0.3, 1.44],
    ]}
    sfx={[
      [30, 'drum', 0.9],
      [66, 'reveal'],
      [94, 'drum', 0.9],
      [130, 'reveal'],
      [156, 'drum', 0.9],
      [176, 'drum', 0.9],
      [196, 'fanfare'],
    ]}
    caption={{ index: 'FINAL', emoji: '🏆', title: '두근두근 순위 공개', sub: '게임별 점수를 합산해\n3등부터 차례로 공개!', accent: C.amber }}
  />
)

/* ───────────── 8. 아웃트로 ───────────── */
const URL = 'partyroomgames.github.io/party-room-games'
const Outro: React.FC = () => {
  const f = useCurrentFrame()
  const o = useOrient()
  const { fps } = useVideoConfig()
  const typed = Math.round(interpolate(f, [50, 110], [0, URL.length], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const pill = spring({ frame: f - 40, fps, config: { damping: 15 } })
  const chips = ['🙆 몸으로 말해요', '🌑 어둠 속 그림', '🧘 텔레파시 포즈', '🎵 노래 맞추기']
  const end = interpolate(f, [160, 180], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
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
            fontSize: o.vertical ? 150 : 190,
            lineHeight: 1.15,
            filter: `drop-shadow(0 0 30px ${C.violet}88)`,
          }}
        >
          <SplitText text="파티룸 게임" colors={TITLE_COLORS} delay={4} stagger={3} from={70} />
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 18, marginTop: 18, maxWidth: o.vertical ? 820 : undefined }}>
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
            fontSize: o.vertical ? 34 : 48,
            fontWeight: 900,
            color: C.bg,
            background: C.pink,
            borderRadius: 999,
            boxShadow: `0 0 60px ${C.pink}99`,
            minWidth: o.vertical ? 0 : 960,
            width: o.vertical ? 960 : undefined,
            padding: o.vertical ? '20px 0' : '20px 54px',
            textAlign: 'center',
          }}
        >
          🌐 {URL.slice(0, typed)}
          <span style={{ opacity: Math.floor(f / 15) % 2 && typed < URL.length ? 0 : 1 }}>{typed < URL.length ? '|' : ''}</span>
        </div>
        <div style={{ marginTop: 26, fontSize: 32, maxWidth: 900, textAlign: 'center', lineHeight: 1.5, fontWeight: 700, color: C.muted, opacity: interpolate(f, [116, 132], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) }}>
          설치 없이 브라우저에서 바로{o.vertical ? <br /> : ' · '}한국어 · English · 日本語
        </div>
      </AbsoluteFill>
      <Sfx cues={[[4, 'shimmer', 0.6], [40, 'pop', 0.6], [50, 'typing', 0.5], [110, 'correct', 0.6]]} />
    </AbsoluteFill>
  )
}

/* ───────────── 타임라인 ───────────── */
const T = 24
const timing = springTiming({ config: { damping: 200 }, durationInFrames: T })
export const SCENES: Array<[React.FC, number]> = [
  [Intro, 170],
  [Setup, 228],
  [Charades, 400],
  [Drawing, 280],
  [Pose, 230],
  [Song, 240],
  [Result, 240],
  [Outro, 180],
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

export const Promo: React.FC<{ vertical?: boolean }> = ({ vertical = false }) => (
  <OrientCtx.Provider value={vertical ? PORTRAIT : LANDSCAPE}>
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
    {/* 배경음악: 오리지널 합성 트랙 (scripts/make-audio.py) */}
    <Audio src={staticFile('audio/bgm.wav')} volume={0.36} />
    {/* 장면 전환마다 휙 소리 */}
    {SCENES.slice(0, -1).map(([, d], i) => {
      const start = SCENES.slice(0, i).reduce((a, [, dd]) => a + dd - T, 0)
      return (
        <Sequence key={`w${i}`} from={start + d - T - 8} layout="none">
          <Audio src={staticFile('audio/whoosh.wav')} volume={0.55} />
        </Sequence>
      )
    })}
  </AbsoluteFill>
  </OrientCtx.Provider>
)
