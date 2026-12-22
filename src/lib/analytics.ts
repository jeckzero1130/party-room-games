/**
 * Google Analytics 4 (방문 통계 — 관리자만 GA 대시보드에서 확인, 화면에는 표시하지 않음)
 *
 * - 측정 ID는 GitHub 저장소 변수 GA_MEASUREMENT_ID → 빌드 시 VITE_GA_ID로 주입. (코드에 하드코딩하지 않음)
 *   측정 ID는 비밀 값이 아니지만(페이지 소스에 항상 보임), 저장소에는 넣지 않고 설정으로만 관리합니다.
 * - ID가 없거나 로컬 개발/미리보기 빌드면 아무것도 하지 않습니다.
 * - 개인정보 최소화: 광고 신호·광고 개인화 끔. 멤버 이름·팀 이름·곡 제목 등 입력값은 절대 보내지 않고
 *   게임 종류/주제 키(예: 'song', 'ballad7080')만 보냅니다. (GA4는 IP 주소를 저장하지 않음)
 */
import type { GameId, GameSub, PlayTopic } from '../types'

type Gtag = (...args: unknown[]) => void
declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: Gtag
  }
}

const ID = (import.meta.env.VITE_GA_ID ?? '').trim()
const VALID_ID = /^G-[A-Z0-9]{4,16}$/

export function initAnalytics(): void {
  if (!import.meta.env.PROD || !VALID_ID.test(ID) || typeof window === 'undefined' || window.gtag) return
  if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') return
  window.dataLayer = window.dataLayer || []
  window.gtag = function gtag() {
    // gtag.js는 arguments 객체 그대로를 기대함
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments)
  }
  window.gtag('js', new Date())
  window.gtag('config', ID, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  })
  const s = document.createElement('script')
  s.async = true
  s.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`
  document.head.appendChild(s)
}

function track(name: string, params: Record<string, string>): void {
  window.gtag?.('event', name, params)
}

const params = (game: GameId, topic: PlayTopic | 'random', sub: GameSub | null) => ({
  game_name: game,
  topic: sub ? `${topic}:${sub}` : topic,
})

/** 미니게임 시작 (= 플레이 횟수 + 처음 고른 주제) */
export function trackGameStart(game: GameId, topic: PlayTopic | 'random', sub: GameSub | null): void {
  track('game_start', params(game, topic, sub))
}

/** 게임 도중 차례에 주제를 바꿈 */
export function trackTopicChange(game: GameId, topic: PlayTopic | 'random', sub: GameSub | null): void {
  track('topic_change', params(game, topic, sub))
}
