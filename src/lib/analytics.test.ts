import { describe, expect, it, vi } from 'vitest'

describe('analytics', () => {
  it('측정 ID가 없으면 아무것도 보내지 않음 (gtag 미설치)', async () => {
    vi.stubGlobal('window', {})
    const a = await import('./analytics')
    a.initAnalytics()
    a.trackGameStart('song', 'ballad7080', null)
    expect((globalThis.window as Window).gtag).toBeUndefined()
    vi.unstubAllGlobals()
  })

  it('보내는 값은 게임/주제 키뿐 (이름 등 입력값 없음)', async () => {
    const calls: unknown[][] = []
    vi.stubGlobal('window', { gtag: (...args: unknown[]) => calls.push(args) })
    const a = await import('./analytics')
    a.trackGameStart('charades', 'game', 'apex')
    a.trackTopicChange('drawing', 'food', null)
    expect(calls).toEqual([
      ['event', 'game_start', { game_name: 'charades', topic: 'game:apex' }],
      ['event', 'topic_change', { game_name: 'drawing', topic: 'food' }],
    ])
    vi.unstubAllGlobals()
  })
})
