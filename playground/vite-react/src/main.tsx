import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { setDataBaseUrl } from 'open-quran-view/core'
import './index.css'
import App from './App.tsx'

// Vite hashes the package's manifest URLs, so serve the copied packs instead.
setDataBaseUrl('/data/packs/text')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
