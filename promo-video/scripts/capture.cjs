/**
 * 실제 파티룸 게임 웹사이트를 헤드리스 브라우저로 플레이하면서 장면별 스크린샷을 저장한다.
 * - 1920×1080 뷰포트, deviceScaleFactor 2 (영상에서 확대해도 선명하도록)
 * - 브라우저 시계를 고정(clock.install)하고 필요한 만큼만 흘려서 타이머·정답 연출 순간을 정확히 담는다.
 * - 노래 맞추기의 음원 미리듣기는 화면 녹화에 소리가 필요 없으므로 짧은 무음 파일로 대체하고,
 *   앨범 아트(저작물)는 불러오지 않는다. 그 외 데이터·화면은 실제 사이트 그대로다.
 *
 * 사용: node scripts/capture.cjs [사이트 주소]
 */
const { chromium } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')

const BASE = process.argv[2] || 'https://partyroomgames.github.io/party-room-games/'
const OUT = path.join(__dirname, '..', 'public', 'shots')
fs.mkdirSync(OUT, { recursive: true })

// 0.5초 무음 WAV (노래 미리듣기 대체용)
function silentWav(sec = 0.5, rate = 8000) {
  const n = Math.floor(sec * rate)
  const b = Buffer.alloc(44 + n)
  b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVE', 8); b.write('fmt ', 12)
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24)
  b.writeUInt32LE(rate, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40)
  b.fill(128, 44)
  return b
}

const manifest = []
;(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] })
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2, locale: 'ko-KR' })
  await ctx.route(/audio-ssl\.itunes\.apple\.com|\.m4a(\?|$)/, (r) => r.fulfill({ status: 200, contentType: 'audio/wav', body: silentWav() }))
  await ctx.route(/mzstatic\.com/, (r) => r.abort())
  const p = await ctx.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.clock.install({ time: new Date('2026-12-20T20:00:00+09:00') })

  const tick = async (ms) => { await p.clock.runFor(ms) }
  const settle = async (ms = 700) => { await p.waitForTimeout(ms) } // CSS 애니메이션(실시간) 마무리
  const shot = async (name, note = '') => {
    await settle()
    await p.screenshot({ path: path.join(OUT, `${name}.jpg`), type: 'jpeg', quality: 92 })
    manifest.push({ name, note })
    console.log('📸', name, note)
  }
  const btn = (name) => p.getByRole('button', { name })

  // ── 홈 ──
  await p.goto(BASE)
  await p.evaluate(() => localStorage.clear())
  await p.reload()
  // 시계를 멈추고 tick()으로만 흘린다 (스크린샷 대기 중 실시간으로 타이머가 흐르지 않게)
  await p.clock.pauseAt(new Date('2026-12-20T20:00:10+09:00'))
  await tick(500)
  await shot('home', '메인 화면')

  // ── 멤버 · 팀 ──
  await btn(/게임 시작/).click()
  for (const n of ['민지', '준호', '서연', '도윤', '하은', '지후']) {
    await p.getByLabel('멤버 이름').fill(n)
    await p.keyboard.press('Enter')
  }
  await shot('members', '멤버 입력')
  await btn(/다음: 팀 만들기/).click()
  await btn(/3명씩/).click().catch(() => {})
  await btn(/랜덤 뽑기/).click()
  await tick(2500)
  await shot('teams', '랜덤 팀 구성')
  await btn(/팀 확정/).click()
  await tick(300)
  await shot('games', '게임 선택')

  // ── 몸으로 말해요 ──
  await btn(/몸으로 말해요/).click()
  await tick(300)
  await shot('topics', '주제 선택')
  await btn(/^에이펙스 주제/).click()
  await tick(300)
  await shot('ch-intro', '몸으로 말해요 팀 차례')
  await btn(/^시작/).click()
  await tick(50)
  await shot('ch-0', '제시어 1, 60초')
  await tick(1000)
  await shot('ch-1', '59초')
  await btn(/정답, 1점 추가/).click()
  await tick(50)
  await shot('ch-ok1', '정답! 다음 제시어 (초록 플래시)')
  await tick(1000)
  await shot('ch-2', '58초 새 제시어')
  await btn(/패스, 다음 제시어/).click()
  await tick(50)
  await shot('ch-pass', '패스 (회색 플래시)')
  await tick(1000)
  await shot('ch-3', '57초')
  await btn(/정답, 1점 추가/).click()
  await tick(50)
  await shot('ch-ok2', '정답 2')
  await tick(1000)
  await shot('ch-4', '56초')
  await tick(51000)
  await shot('ch-6s', '6초 남음')
  await btn(/정답, 1점 추가/).click()
  await tick(1050)
  await shot('ch-5s', '5초 남음 경고(빨강)')
  await tick(1000)
  await shot('ch-4s', '4초')
  await btn(/정답, 1점 추가/).click()
  await tick(1050)
  await shot('ch-3s', '3초')
  await tick(4000)
  await shot('ch-done', '시간 종료 +점수')

  // 2·3팀 차례 (팀 교대 시 주제 유지 · 변경 버튼)
  await btn(/다음 팀/).click()
  await tick(300)
  await shot('ch-intro2', '2팀 차례 — 이전 주제 유지 + 주제 변경 버튼')
  await btn(/^시작/).click()
  for (const _ of [1, 2, 3]) { await tick(800); await btn(/정답, 1점 추가/).click() }
  await tick(61000)
  await btn(/다음 팀/).click()
  await tick(300)
  await btn(/^시작/).click()
  for (const _ of [1, 2]) { await tick(800); await btn(/정답, 1점 추가/).click() }
  await tick(61000)
  await btn(/^결과 보기/).click()
  await tick(300)
  await shot('ch-final', '몸으로 말해요 라운드 결과')
  await btn(/다른 게임 하기/).click()
  await tick(300)

  // ── 어둠 속 그림 맞추기 ── (영상용: 동물 제시어 중 '고양이'만 남겨 그림과 맞춘다. 캡처 브라우저의 로컬 기록만 수정)
  const animalDrawIds = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'data', 'words', 'animal.json'), 'utf8'))
    .filter((w) => w.games.includes('drawing') && w.word !== '고양이').map((w) => w.id)
  await p.evaluate((ids) => {
    const raw = JSON.parse(localStorage.getItem('prg-session'))
    raw.state.usedWords.drawing = ids
    localStorage.setItem('prg-session', JSON.stringify(raw))
  }, animalDrawIds)
  const fakeNow = await p.evaluate(() => Date.now())
  await p.reload()
  await p.clock.pauseAt(new Date(fakeNow + 1000))
  await tick(300)
  await btn(/어둠 속 그림 맞추기/).click()
  await tick(300)
  await btn(/^동물 주제/).click()
  await tick(300)
  await shot('dr-intro', '그림 맞추기 팀 차례')
  await btn(/^시작/).click()
  await tick(300)
  await shot('dr-peek', '그리는 사람만 보세요')
  await btn(/탭하여 제시어 보기/).click()
  await tick(300)
  await shot('dr-word', '제시어 확인')
  await btn(/불 끄고 그리기 시작/).click()
  await tick(300)
  await shot('dr-dark', '불 끄고 그리기 (선이 안 보임)')
  // 고양이 그리기 (캔버스 좌표)
  const box = await p.locator('canvas').boundingBox()
  const H = box.height, cx = box.x + box.width / 2, cy = box.y + box.height * 0.55
  const P = (dx, dy) => [cx + dx * H, cy + dy * H]
  const strokes = []
  const circle = (ox, oy, r, n = 36) => Array.from({ length: n + 1 }, (_, i) => P(ox + r * Math.cos((i / n) * Math.PI * 2), oy + r * Math.sin((i / n) * Math.PI * 2)))
  strokes.push(circle(0, 0, 0.3, 48))
  strokes.push([P(-0.2, -0.22), P(-0.27, -0.46), P(-0.05, -0.3)])
  strokes.push([P(0.2, -0.22), P(0.27, -0.46), P(0.05, -0.3)])
  strokes.push(circle(-0.1, -0.05, 0.035, 16))
  strokes.push(circle(0.1, -0.05, 0.035, 16))
  strokes.push([P(-0.03, 0.05), P(0.03, 0.05), P(0, 0.09), P(-0.03, 0.05)])
  strokes.push([P(0, 0.09), P(-0.05, 0.14)])
  strokes.push([P(0, 0.09), P(0.05, 0.14)])
  for (const sgn of [-1, 1]) for (const dy of [-0.02, 0.05, 0.12]) strokes.push([P(sgn * 0.1, 0.07), P(sgn * 0.38, dy + 0.02)])
  for (const st of strokes) {
    await p.mouse.move(...st[0])
    await p.mouse.down()
    for (const pt of st.slice(1)) await p.mouse.move(...pt, { steps: 4 })
    await p.mouse.up()
  }
  await tick(3000)
  await shot('dr-dark2', '어둠 속에서 그리는 중')
  await tick(7100)
  for (let i = 1; i <= 16; i++) {
    await tick(200)
    await shot(`dr-rv${String(i).padStart(2, '0')}`, `그림 공개 ${i}`)
  }
  await btn(/제시어 보기 👆/).click().catch(() => {})
  await tick(200)
  await shot('dr-answer', '제시어 공개')
  await btn(/정답, 1점 추가/).click()
  await tick(300)
  await shot('dr-next', '정답 +1 후')
  await btn(/게임 끝내기/).click()
  await p.getByRole('alertdialog').getByRole('button', { name: /게임 끝내기/ }).click()
  await tick(300)
  await btn(/다른 게임 하기/).click()
  await tick(300)

  // ── 텔레파시 포즈 ──
  await btn(/텔레파시 포즈/).click()
  await tick(300)
  await btn(/^스포츠 주제/).click()
  await tick(300)
  await btn(/^시작/).click()
  await tick(300)
  await shot('po-hidden', '포즈 제시어 가림')
  await btn(/제시어 공개 \+ 카운트다운/).click()
  await tick(100)
  await shot('po-5', '카운트다운 5')
  for (const n of [4, 3, 2, 1]) { await tick(1000); await shot(`po-${n}`, `카운트다운 ${n}`) }
  await tick(1000)
  await shot('po-stop', 'STOP!')
  await tick(1500)
  await shot('po-judge', '심판')
  await btn(/포즈가 동일함, 1점 추가/).click()
  await tick(300)
  await shot('po-next', '포즈 성공 후')
  await btn(/게임 끝내기/).click()
  await p.getByRole('alertdialog').getByRole('button', { name: /게임 끝내기/ }).click()
  await tick(300)
  await btn(/다른 게임 하기/).click()
  await tick(300)

  // ── 노래 맞추기 ──
  await btn(/노래 맞추기/).click()
  await tick(300)
  await shot('so-topics', '노래 장르 선택')
  await btn(/^아이돌 주제/).click()
  await tick(300)
  await shot('so-intro', '모든 팀 준비')
  await btn(/시작! ▶/).click()
  for (let i = 0; i < 40; i++) {
    await tick(500)
    await p.waitForTimeout(150)
    if (!(await p.evaluate(() => document.body.innerText.includes('곡 불러오는 중')))) break
  }
  await tick(2000)
  await shot('so-play', '노래 재생 중')
  await btn(/진행자용 정답/).click()
  await tick(200)
  await shot('so-answer', '진행자용 정답 공개')
  await p.getByRole('button', { name: /프라울러 팀 정답, 1점 추가/ }).click()
  await tick(300)
  await shot('so-correct', '프라울러 팀 정답 +1')
  await tick(1500)
  await shot('so-correct2', '정답 후')
  await btn(/게임 끝내기/).click()
  await p.getByRole('alertdialog').getByRole('button', { name: /게임 끝내기/ }).click()
  await tick(300)
  await shot('so-final', '노래 라운드 결과')

  // ── 최종 결과 ──
  await btn(/^최종 결과 보기$/).click()
  await tick(200)
  await p.getByRole('alertdialog').getByRole('button', { name: /결과 공개/ }).click()
  await tick(500)
  console.log('url', p.url())
  await shot('re-0', '최종 결과 시작')
  for (let i = 1; i <= 4; i++) {
    const r = p.getByRole('button', { name: /다음 순위 공개|공개!/ }).first()
    if (!(await r.count())) break
    await r.click()
    await tick(400)
    await shot(`re-${i}a`, `순위 공개 ${i}`)
    await tick(1600)
    await shot(`re-${i}b`, `순위 공개 ${i} 후`)
  }

  fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2))
  console.log('errors', errors)
  await browser.close()
})().catch((e) => { console.error(e); process.exit(1) })
