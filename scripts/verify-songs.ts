/**
 * 노래 데이터 검증: 모든 곡이 iTunes에서 미리듣기(previewUrl)를 반환하는지 확인.
 * 실행: npm run verify:songs   (네트워크 필요, iTunes 요청 제한 때문에 몇 분 걸림)
 * 옵션: --topic=movie  특정 주제만 / --delay=3000  요청 간격(ms)
 *       --write  찾은 곡의 trackId를 데이터에 기록 (앱이 한 번의 lookup 요청으로 여러 곡을 조회하는 데 사용)
 * 실패 곡과 제목이 다르게 잡힌 곡(의심)을 리포트 → 데이터에서 교체하세요.
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

interface Song {
  title: string
  artist: string
  hint?: string
  itunesQuery: string
  trackId?: number
}
interface Hit {
  trackName?: string
  artistName?: string
  previewUrl?: string
  trackId?: number
}

const DIR = join(import.meta.dirname, '../src/data/songs')
const MIN_PER_TOPIC = 30
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')))
const delay = Number(args.delay ?? 3200)
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

async function search(term: string): Promise<Hit[]> {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&limit=5&country=US`
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(url)
    if (res.status === 403 || res.status === 429 || res.status >= 500) {
      await sleep(10000 * (attempt + 1))
      continue
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const json = (await res.json()) as { results?: Hit[] }
    return json.results ?? []
  }
  throw new Error('요청 제한으로 실패')
}

const failed: string[] = []
const suspicious: string[] = []
const short: string[] = []
let checked = 0

for (const file of readdirSync(DIR).filter((f) => f.endsWith('.json'))) {
  const topic = file.replace('.json', '')
  if (args.topic && args.topic !== topic) continue
  const songs = JSON.parse(readFileSync(join(DIR, file), 'utf8')) as Song[]
  if (songs.length < MIN_PER_TOPIC) short.push(`${topic}: ${songs.length}곡 (최소 ${MIN_PER_TOPIC})`)
  console.log(`\n[${topic}] ${songs.length}곡`)
  for (const s of songs) {
    checked++
    try {
      const hits = await search(s.itunesQuery)
      // 앱과 같은 규칙: previewUrl 있는 첫 결과
      const hit = hits.find((h) => h.previewUrl)
      if (!hit) {
        failed.push(`${topic}: ${s.title} — ${s.artist} (검색어: ${s.itunesQuery})`)
        console.log(`  ❌ ${s.title} — 미리듣기 없음`)
      } else {
        const ok = norm(hit.trackName ?? '').includes(norm(s.title).slice(0, 6)) || norm(s.title).includes(norm(hit.trackName ?? '').slice(0, 6))
        if (!ok) suspicious.push(`${topic}: ${s.title} → 실제 '${hit.trackName}' / ${hit.artistName}`)
        console.log(`  ${ok ? '✅' : '⚠️ '} ${s.title} → ${hit.trackName} / ${hit.artistName}`)
        if ('write' in args && hit.trackId) s.trackId = hit.trackId
      }
    } catch (e) {
      failed.push(`${topic}: ${s.title} (${(e as Error).message})`)
      console.log(`  ❌ ${s.title} — ${(e as Error).message}`)
    }
    await sleep(delay)
  }
  if ('write' in args) writeFileSync(join(DIR, file), JSON.stringify(songs, null, 2) + '\n')
}

console.log(`\n검사 ${checked}곡`)
if (short.length) console.log(`\n곡 수 부족:\n - ${short.join('\n - ')}`)
if (suspicious.length) console.log(`\n⚠️ 다른 곡이 잡혔을 수 있음 (${suspicious.length}):\n - ${suspicious.join('\n - ')}`)
if (failed.length) {
  console.log(`\n❌ 재생 불가 (${failed.length}) — 교체 필요:\n - ${failed.join('\n - ')}`)
  process.exit(1)
}
console.log('\n✅ 모든 곡 미리듣기 확인')
