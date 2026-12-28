import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import { LanguageProvider } from './i18n/index.tsx'
import { AuthProvider } from './context/AuthContext.tsx'
import AppErrorBoundary from './components/AppErrorBoundary.tsx'
import { isPrefetching, loadFirstPage } from './lib/pages.ts'
import { takeGoogleCallback } from './lib/googleAuth.ts'
import { recordMailClick } from './lib/mailClick.ts'
import { clearChunkReloadFlag, reloadOnceForNewVersion } from './lib/chunkReload.ts'

// A page bundle from before the last deploy can no longer be fetched: reload
// once to get the new version instead of leaving a blank page (see chunkReload.ts).
window.addEventListener('vite:preloadError', (event) => {
  if (isPrefetching()) return
  if (reloadOnceForNewVersion()) event.preventDefault()
})
// The page has been working for a while: a later failure may reload again.
setTimeout(clearChunkReloadFlag, 10_000)

takeGoogleCallback()
recordMailClick()

const root = createRoot(document.getElementById('root')!)
void loadFirstPage(window.location.pathname).then(() =>
  root.render(
    <StrictMode>
      <BrowserRouter>
        <LanguageProvider>
          <AuthProvider>
            <AppErrorBoundary>
              <App />
            </AppErrorBoundary>
          </AuthProvider>
        </LanguageProvider>
      </BrowserRouter>
    </StrictMode>,
  ),
)
