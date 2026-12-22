import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App'
import { initAnalytics } from './lib/analytics'

registerSW({ immediate: true })
initAnalytics()

// iOS Safari: 핀치 줌 제스처 차단 (user-scalable=no를 무시하는 버전 대비)
document.addEventListener('gesturestart', (e) => e.preventDefault())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
