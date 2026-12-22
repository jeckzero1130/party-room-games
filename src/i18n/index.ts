import { useCallback } from 'react'
import { useSettings } from '../store/settings'
import { ko, type Dict, type StringKey } from './strings'
import { en } from './en'
import { ja } from './ja'
import type { GameSub, PlayTopic, ScoreGame, SongItem, WordItem } from '../types'

export type Lang = 'ko' | 'en' | 'ja'
export const LANGS: Lang[] = ['ko', 'en', 'ja']
const DICTS: Record<Lang, Dict> = { ko, en, ja }
export const LOCALE: Record<Lang, string> = { ko: 'ko-KR', en: 'en-US', ja: 'ja-JP' }

export type Vars = Record<string, string | number>
export type T = (key: StringKey, vars?: Vars) => string

export function translate(lang: Lang, key: StringKey, vars?: Vars): string {
  const s = DICTS[lang]?.[key] ?? ko[key]
  return vars ? s.replace(/\{(\w+)\}/g, (_, k: string) => (k in vars ? String(vars[k]) : `{${k}}`)) : s
}

export function langName(lang: Lang) {
  return DICTS[lang].langName
}

/** 현재 언어의 번역 함수 */
export function useT(): { t: T; lang: Lang } {
  const lang = useSettings((s) => s.lang)
  const t = useCallback<T>((key, vars) => translate(lang, key, vars), [lang])
  return { t, lang }
}

/** 컴포넌트 밖(토스트 등)에서 쓰는 번역 */
export function tNow(key: StringKey, vars?: Vars) {
  return translate(useSettings.getState().lang, key, vars)
}

/** 제시어를 현재 언어로 */
export function wordText(w: Pick<WordItem, 'word' | 'en' | 'ja'>, lang: Lang): string {
  return lang === 'en' ? w.en : lang === 'ja' ? w.ja : w.word
}

/** 곡 정보를 현재 언어로 (번역이 없으면 원래 값) */
export function songText(s: SongItem, lang: Lang): { title: string; artist: string; hint?: string } {
  const tr = lang === 'en' ? s.en : lang === 'ja' ? (s.ja ?? s.en) : undefined
  // 한국어 화면: 일본어 제목 옆에 한국어 발음을 괄호로 (한자를 못 읽는 사람용)
  const koTitle = lang === 'ko' && s.ko?.title ? `${s.title} (${s.ko.title})` : undefined
  return { title: tr?.title ?? koTitle ?? s.title, artist: tr?.artist ?? s.artist, hint: s.hint ? (tr?.hint ?? s.hint) : undefined }
}

export function topicName(t: T, topic: PlayTopic | 'random'): string {
  return t(`t_${topic}` as StringKey)
}

export function subName(t: T, sub: GameSub): string {
  return t(`s_${sub}` as StringKey)
}

export function topicLabel(t: T, topic: PlayTopic, sub: GameSub | null): string {
  return sub ? `${topicName(t, topic)} · ${subName(t, sub)}` : topicName(t, topic)
}

/** 점수 표·패널에 쓰는 게임 이름 */
export function gameLabel(t: T, g: ScoreGame): string {
  return g === 'drawing' ? t('gs_drawing') : t(`g_${g}` as StringKey)
}

/** 언어별 기본 팀 이름 (순서 동일) */
export const DEFAULT_TEAM_NAMES_BY_LANG: Record<Lang, string[]> = {
  ko: ['네시', '프라울러', '마빈', '에코', '뉴트', '플라이어', '틱', '아르투르'],
  en: ['Nessie', 'Prowler', 'Marvin', 'Echo', 'Newt', 'Flyer', 'Tick', 'Artur'],
  ja: ['ネッシー', 'プラウラー', 'マーヴィン', 'エコー', 'ニュート', 'フライヤー', 'ティック', 'アルトゥール'],
}
