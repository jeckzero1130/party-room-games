// 아이콘 PNG 생성 (Playwright로 SVG 렌더링). 한 번만 실행하면 됨: node scripts/make-icons.cjs
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')
;(async () => {
  const svg = fs.readFileSync(path.join(__dirname, '../public/icon.svg'), 'utf8')
  const browser = await chromium.launch()
  for (const [name, size] of [['pwa-192.png', 192], ['pwa-512.png', 512], ['apple-touch-icon.png', 180]]) {
    const page = await browser.newPage({ viewport: { width: size, height: size } })
    await page.setContent(`<style>html,body{margin:0;background:#0b0a1a}</style>${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}`)
    await page.screenshot({ path: path.join(__dirname, '../public', name) })
    await page.close()
  }
  await browser.close()
})()
