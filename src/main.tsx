import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './index.css'
import { services } from './services'
import { useGame } from './state/gameStore'
import { useMission } from './state/missionStore'

// Dev-only debug handle for testing (stripped from production builds).
if (import.meta.env.DEV) {
  ;(window as unknown as { __hts: object }).__hts = { useGame, useMission, services }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
