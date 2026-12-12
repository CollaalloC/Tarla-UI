import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import './style.css'
import './responsive.css'

// Some mobile keyboards resize only the visual viewport.
const viewport = window.visualViewport
if (viewport) {
  const sync = () => {
    const root = document.documentElement
    root.style.setProperty('--available', (viewport.scale === 1 ? viewport.height : innerHeight) + 'px')
    root.style.setProperty('--offset', (viewport.scale === 1 ? viewport.offsetTop : 0) + 'px')
  }
  viewport.addEventListener('resize', sync)
  viewport.addEventListener('scroll', sync)
  sync()
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
