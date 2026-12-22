import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// 사이트 기본 경로. 배포 워크플로가 GitHub Pages 설정에서 읽어 BASE_PATH로 넘겨줍니다.
//  - 조직/사용자 사이트 저장소(partyroomgames.github.io) → '/'
//  - 일반 저장소(party-room-games) → '/party-room-games/'
// 그래서 저장소 이름이나 소유자를 바꿔도 이 파일은 고칠 필요가 없습니다. 로컬 개발은 '/'.
const BASE = process.env.BASE_PATH || '/'

export default defineConfig({
  base: BASE,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: '파티룸 게임',
        short_name: '파티룸 게임',
        description: '한 기기로 친구들과 즐기는 파티 게임 모음',
        lang: 'ko',
        theme_color: '#0b0a1a',
        background_color: '#0b0a1a',
        display: 'standalone',
        orientation: 'any',
        start_url: '.',
        scope: '.',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest,otf,woff2}'],
        navigateFallback: 'index.html',
        runtimeCaching: [
          {
            // iTunes 검색 결과(미리듣기 URL) 캐시 — 같은 곡 재조회 줄이기
            // JSONP 요청(callback=)은 매번 주소가 달라 캐시해도 쓸모없고 불투명 응답이 저장 공간만 차지하므로 제외
            urlPattern: ({ url }) => url.origin === 'https://itunes.apple.com' && url.pathname === '/search' && !url.searchParams.has('callback'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'itunes-search', expiration: { maxEntries: 300, maxAgeSeconds: 60 * 60 * 24 * 7 } },
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
