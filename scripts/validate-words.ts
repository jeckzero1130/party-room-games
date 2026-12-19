/**
 * 제시어 데이터 검사: 스키마 · 중복 · 개수
 * 실행: npm run validate:words
 */
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const DIR = join(import.meta.dirname, '../src/data/words')
const TOPICS = ['game', 'movie', 'idol', 'animal', 'food', 'sports', 'job']
const SUBS = ['apex', 'overwatch', 'lol', 'valorant', 'general']
const GAMES = ['charades', 'pose', 'drawing']
const MIN_PER_TOPIC = 100
const MIN_PER_SUB = 100
const LANGS = ['word', 'en', 'ja'] as const // 한국어 / 영어 / 일본어

const errors: string[] = []
const ids = new Set<string>()
let total = 0

const files = readdirSync(DIR).filter((f) => f.endsWith('.json'))
for (const t of TOPICS) if (!files.includes(`${t}.json`)) errors.push(`주제 파일 없음: ${t}.json`)

for (const file of files) {
  const topic = file.replace('.json', '')
  if (!TOPICS.includes(topic)) errors.push(`알 수 없는 주제 파일: ${file}`)
  let list: unknown
  try {
    list = JSON.parse(readFileSync(join(DIR, file), 'utf8'))
  } catch (e) {
    errors.push(`${file}: JSON 파싱 실패 (${(e as Error).message})`)
    continue
  }
  if (!Array.isArray(list)) {
    errors.push(`${file}: 배열이 아님`)
    continue
  }
  const words = new Map<string, string>()
  const subCount: Record<string, number> = {}
  const gameCount: Record<string, number> = { charades: 0, pose: 0, drawing: 0 }
  for (const [i, raw] of list.entries()) {
    const w = raw as Record<string, unknown>
    const where = `${file}[${i}]`
    if (typeof w.id !== 'string' || !w.id) errors.push(`${where}: id 없음`)
    else if (ids.has(w.id)) errors.push(`${where}: id 중복 ${w.id}`)
    else ids.add(w.id)
    if (w.topic !== topic) errors.push(`${where}: topic(${String(w.topic)})이 파일(${topic})과 다름`)
    if (topic === 'game') {
      if (!SUBS.includes(w.sub as string)) errors.push(`${where}: game 주제는 sub(${SUBS.join('/')}) 필수`)
    } else if (w.sub !== null) errors.push(`${where}: sub는 null이어야 함`)
    for (const f of LANGS) if (typeof w[f] !== 'string' || !(w[f] as string).trim()) errors.push(`${where}: ${f} 없음`)
    if (typeof w.emoji !== 'string' || !w.emoji) errors.push(`${where}: emoji 없음`)
    if (!Array.isArray(w.games) || w.games.length === 0 || !w.games.every((g) => GAMES.includes(g as string)))
      errors.push(`${where}: games 잘못됨`)
    else for (const g of w.games as string[]) gameCount[g]++
    if (![1, 2, 3].includes(w.difficulty as number)) errors.push(`${where}: difficulty는 1~3`)
    for (const f of LANGS) {
      const key = `${f}|${String(w.sub)}|${String(w[f])}`
      if (words.has(key)) errors.push(`${where}: 같은 주제 안에서 ${f} 중복 '${String(w[f])}' (${words.get(key)})`)
      else words.set(key, String(w.id))
    }
    if (w.sub) subCount[w.sub as string] = (subCount[w.sub as string] ?? 0) + 1
  }
  total += list.length
  if (list.length < MIN_PER_TOPIC) errors.push(`${file}: ${list.length}개 (최소 ${MIN_PER_TOPIC}개)`)
  if (topic === 'game')
    for (const s of SUBS) if ((subCount[s] ?? 0) < MIN_PER_SUB) errors.push(`game/${s}: ${subCount[s] ?? 0}개 (최소 ${MIN_PER_SUB}개)`)
  console.log(
    `${topic.padEnd(7)} ${String(list.length).padStart(4)}개  몸으로 ${gameCount.charades} · 포즈 ${gameCount.pose} · 그림 ${gameCount.drawing}` +
      (topic === 'game' ? `  (${SUBS.map((s) => `${s} ${subCount[s] ?? 0}`).join(', ')})` : ''),
  )
}

console.log(`합계 ${total}개`)
if (errors.length) {
  console.error(`\n❌ 오류 ${errors.length}건`)
  for (const e of errors) console.error(' - ' + e)
  process.exit(1)
}
console.log('✅ 제시어 데이터 정상')
