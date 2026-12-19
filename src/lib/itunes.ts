/**
 * iTunes Search API로 30초 미리듣기 URL 조회 (키 불필요).
 * 실패하면 fetch(CORS)와 JSONP를 번갈아 여러 번 재시도. 결과는 메모리 + sessionStorage에 캐시.
 */
export interface Preview {
  previewUrl: string
  artworkUrl: string | null
  trackName: string
  artistName: string
}

const API = 'https://itunes.apple.com/search'
/** 한국 스토어(KR)는 음악 검색 결과가 0건이라 미국 스토어 사용 (2026-12 확인) */
export const ITUNES_COUNTRY = 'US'
const mem = new Map<string, Preview | null>()
const inflight = new Map<string, Promise<Preview | null>>()

function cacheGet(q: string): Preview | null | undefined {
  if (mem.has(q)) return mem.get(q)
  try {
    const raw = sessionStorage.getItem('itunes:' + q)
    if (raw) {
      const v = JSON.parse(raw) as Preview | null
      mem.set(q, v)
      return v
    }
  } catch {
    /* 무시 */
  }
  return undefined
}

function cacheSet(q: string, v: Preview | null) {
  mem.set(q, v)
  try {
    sessionStorage.setItem('itunes:' + q, JSON.stringify(v))
  } catch {
    /* 무시 */
  }
}

interface ItunesResult {
  trackId?: number
  previewUrl?: string
  artworkUrl100?: string
  trackName?: string
  artistName?: string
}

function toPreview(r: ItunesResult | undefined): Preview | null {
  if (!r?.previewUrl) return null
  return {
    previewUrl: r.previewUrl,
    artworkUrl: r.artworkUrl100 ? r.artworkUrl100.replace('100x100', '600x600') : null,
    trackName: r.trackName ?? '',
    artistName: r.artistName ?? '',
  }
}

function parse(json: { results?: ItunesResult[] }): Preview | null {
  return toPreview(json.results?.find((x) => x.previewUrl))
}

function buildUrl(term: string, extra = '') {
  return `${API}?term=${encodeURIComponent(term)}&media=music&entity=song&limit=5&country=${ITUNES_COUNTRY}${extra}`
}

let jsonpSeq = 0
function jsonp(url: string, timeoutMs: number): Promise<{ results?: ItunesResult[] }> {
  return new Promise((resolve, reject) => {
    const cb = `__itunes_cb_${Date.now()}_${jsonpSeq++}`
    const s = document.createElement('script')
    const w = window as unknown as Record<string, unknown>
    const cleanup = () => {
      delete w[cb]
      s.remove()
      clearTimeout(t)
    }
    const t = window.setTimeout(() => {
      cleanup()
      reject(new Error('timeout'))
    }, timeoutMs)
    w[cb] = (data: { results?: ItunesResult[] }) => {
      cleanup()
      resolve(data)
    }
    s.src = `${url}&callback=${cb}`
    s.onerror = () => {
      cleanup()
      reject(new Error('jsonp error'))
    }
    document.head.appendChild(s)
  })
}

async function fetchWithTimeout(url: string, ms: number) {
  const ctl = new AbortController()
  const t = setTimeout(() => ctl.abort(), ms)
  try {
    const res = await fetch(url, { signal: ctl.signal })
    if (!res.ok) throw new Error(String(res.status))
    return (await res.json()) as { results?: ItunesResult[] }
  } finally {
    clearTimeout(t)
  }
}

/** iTunes에 연결할 수 없음(오프라인·요청 제한 등). 곡을 건너뛰지 말고 재시도해야 함. */
export class ItunesUnavailableError extends Error {
  constructor() {
    super('itunes unavailable')
  }
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

/**
 * iTunes는 정상 요청에도 가끔 403(요청 제한)을 돌려줌 (2026-12 확인: 약 4건 중 1건, 같은 요청을 다시 보내면 대부분 성공).
 * 그래서 한 번 실패로 포기하지 않고 간격을 두고 여러 번 재시도한다.
 */
const RETRY_DELAYS = [0, 700, 1500, 3000, 5000]
/** 요청을 몰아서 보내지 않도록 최소 간격 */
const MIN_GAP_MS = 350
let nextSlot = 0

async function waitTurn() {
  const now = Date.now()
  const at = Math.max(now, nextSlot)
  nextSlot = at + MIN_GAP_MS
  if (at > now) await sleep(at - now)
}

async function fetchOnce(url: string, attempt: number) {
  await waitTurn()
  // fetch(CORS)와 JSONP를 번갈아 시도 (한쪽이 막힌 환경 대비)
  return attempt % 2 === 0 ? fetchWithTimeout(url, 8000) : jsonp(url, 8000)
}

/** fetch/JSONP를 번갈아 재시도하며 JSON 받기. 모두 실패하면 ItunesUnavailableError */
async function getJson(url: string): Promise<{ results?: ItunesResult[] }> {
  for (let i = 0; i < RETRY_DELAYS.length; i++) {
    if (RETRY_DELAYS[i]) await sleep(RETRY_DELAYS[i])
    try {
      return await fetchOnce(url, i)
    } catch {
      /* 다음 시도 */
    }
  }
  throw new ItunesUnavailableError()
}

const LOOKUP_API = 'https://itunes.apple.com/lookup'
const LOOKUP_BATCH = 25
/** 이미 lookup으로 조회한 곡 id (결과에 없던 곡을 반복 조회하지 않도록) */
const lookupTried = new Set<number>()
const batchPending = new Map<string, Promise<void>>()

/**
 * 첫 곡이 아직 조회 전이면, trackId가 있는 곡들의 미리듣기를 한 번의 lookup 요청으로 미리 조회해 캐시에 넣는다.
 * (곡마다 검색하면 요청이 많아져 iTunes 요청 제한(403)에 쉽게 걸림)
 * 실패하거나 결과에 없는 곡은 캐시하지 않음 → 재생할 때 검색으로 다시 조회.
 */
export async function prefetchPreviews(items: Array<{ itunesQuery: string; trackId?: number }>): Promise<void> {
  // 바로 다음 곡이 이미 준비돼 있으면 새 요청을 보내지 않음 (요청 수 최소화)
  if (items.length === 0 || cacheGet(items[0].itunesQuery) !== undefined || batchPending.has(items[0].itunesQuery)) return
  const todo = items
    .filter((s) => s.trackId && !lookupTried.has(s.trackId) && cacheGet(s.itunesQuery) === undefined && !inflight.has(s.itunesQuery) && !batchPending.has(s.itunesQuery))
    .slice(0, LOOKUP_BATCH)
  if (todo.length === 0) return
  for (const s of todo) lookupTried.add(s.trackId!)
  const url = `${LOOKUP_API}?id=${todo.map((s) => s.trackId).join(',')}&entity=song&country=${ITUNES_COUNTRY}`
  const p = getJson(url).then(
    (json) => {
      const byId = new Map((json.results ?? []).filter((r) => r.trackId).map((r) => [r.trackId!, r]))
      for (const s of todo) {
        const pv = toPreview(byId.get(s.trackId!))
        if (pv) cacheSet(s.itunesQuery, pv)
      }
    },
    () => {
      // 실패: 다음에 다시 lookup 할 수 있게 표시 해제, 이번에는 곡별 검색으로 대체
      for (const s of todo) lookupTried.delete(s.trackId!)
    },
  )
  // 조회 중에는 같은 곡을 따로 검색하지 않고 이 요청이 끝나길 기다림 (lookupPreview 참고)
  for (const s of todo) batchPending.set(s.itunesQuery, p)
  await p
  for (const s of todo) batchPending.delete(s.itunesQuery)
}

/** 미리듣기 조회. 곡이 없으면 null, 연결 실패면 ItunesUnavailableError. */
export function lookupPreview(query: string): Promise<Preview | null> {
  const cached = cacheGet(query)
  if (cached !== undefined) return Promise.resolve(cached)
  const running = inflight.get(query)
  if (running) return running
  const p = (async () => {
    try {
      const batch = batchPending.get(query)
      if (batch) {
        await batch
        const c = cacheGet(query)
        if (c !== undefined) return c
      }
      // 모든 재시도 실패 시 getJson이 ItunesUnavailableError를 던짐 ('미리듣기 없음'과 구분, 캐시하지 않음)
      const result = parse(await getJson(buildUrl(query)))
      cacheSet(query, result)
      return result
    } finally {
      inflight.delete(query)
    }
  })()
  inflight.set(query, p)
  return p
}
