export type GameId = 'charades' | 'drawing' | 'pose' | 'song'
export type ScoreGame = GameId | 'manual'

/** 제시어 주제 키 (데이터 파일 이름과 같음) */
export type TopicKey = 'game' | 'movie' | 'idol' | 'animal' | 'food' | 'sports' | 'job'
/** 게임 주제의 세부 분류 */
export type GameSub = 'apex' | 'overwatch' | 'lol' | 'valorant' | 'general'
/** 사용자가 고르는 주제: 고정 주제 또는 랜덤 */
export type TopicChoice = TopicKey | 'random'
/** 노래 맞추기 주제 (노래 데이터 파일 이름과 같음) */
export type SongTopic = 'gameost' | 'idol' | 'ballad' | 'ballad7080' | 'hiphop' | 'trot' | 'pop' | 'jpop' | 'anime' | 'kids'
export type SongTopicChoice = SongTopic | 'random'
/** 진행 중 라운드의 주제: 제시어 게임은 TopicChoice, 노래 맞추기는 SongTopicChoice */
export type PlayTopic = TopicChoice | SongTopic

export interface Team {
  id: string
  name: string
  /** 0~7, 색상/아이콘 인덱스 */
  color: number
  members: string[]
}

export interface ScoreEvent {
  id: string
  teamId: string
  game: ScoreGame
  delta: number
  reason: string
  ts: number
}

export interface WordItem {
  id: string
  topic: TopicKey
  sub: GameSub | null
  /** 한국어 */
  word: string
  /** 영어 */
  en: string
  /** 일본어 */
  ja: string
  emoji: string
  games: Array<'charades' | 'pose' | 'drawing'>
  difficulty: 1 | 2 | 3
}

export interface SongText {
  title?: string
  artist?: string
  hint?: string
}

export interface SongItem {
  id: string
  topic: SongTopic
  title: string
  artist: string
  hint?: string
  itunesQuery: string
  /** iTunes 곡 id (있으면 여러 곡을 한 번의 lookup 요청으로 조회) */
  trackId?: number
  /** 한국어 화면에서 일본어 제목 옆 괄호에 붙일 한국어 발음 — 예: 紅蓮華 (구렌게) */
  ko?: Pick<SongText, 'title'>
  /** 영어/일본어 표시용 (없으면 기본값) */
  en?: SongText
  ja?: SongText
}

/** 현재 진행 중인 게임 라운드 */
export interface PlayState {
  game: GameId
  topic: PlayTopic
  sub: GameSub | null
  /** 지금 차례인 팀의 순서(팀 배열 인덱스) — 노래 맞추기는 사용 안 함 */
  turn: number
  /** 이번 라운드 시작 시각 (이번 라운드 점수 집계용) */
  startedAt: number
  /** 노래 맞추기: 후보 곡 id 목록 / 현재 위치 / 끝낸 곡 수 */
  songQueue?: string[]
  songPos?: number
  songDone?: number
  finished?: boolean
}
