/**
 * iTunes Search API로 30초 미리듣기 URL 조회 (키 불필요).
 * fetch(CORS) 실패 시 JSONP로 재시도. 결과는 메모리 + sessionStorage에 캐시.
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
  previewUrl?: string
  artworkUrl100?: string
  trackName?: string
  artistName?: string
}

function parse(json: { results?: ItunesResult[] }): Preview | null {
  const r = json.results?.find((x) => x.previewUrl)
  if (!r?.previewUrl) return null
  return {
    previewUrl: r.previewUrl,
    artworkUrl: r.artworkUrl100 ? r.artworkUrl100.replace('100x100', '600x600') : null,
    trackName: r.trackName ?? '',
    artistName: r.artistName ?? '',
  }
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

/** 미리듣기 조회. 곡이 없으면 null, 연결 실패면 ItunesUnavailableError. */
export function lookupPreview(query: string): Promise<Preview | null> {
  const cached = cacheGet(query)
  if (cached !== undefined) return Promise.resolve(cached)
  const running = inflight.get(query)
  if (running) return running
  const p = (async () => {
    const url = buildUrl(query)
    let result: Preview | null = null
    try {
      result = parse(await fetchWithTimeout(url, 8000))
    } catch {
      try {
        result = parse(await jsonp(url, 8000))
      } catch {
        // 네트워크 오류·요청 제한은 '미리듣기 없음'과 구분해 예외로 던짐 (캐시하지 않음)
        inflight.delete(query)
        throw new ItunesUnavailableError()
      }
    }
    cacheSet(query, result)
    inflight.delete(query)
    return result
  })()
  inflight.set(query, p)
  return p
}
