import { Suspense, lazy, useLayoutEffect, useState } from 'react'
import { HashRouter, NavLink, Route, Routes } from 'react-router-dom'
import {
  BrandGuidePage,
  GeneratePage,
  LandingPage,
  NotFoundPage,
  SchedulePage,
  SettingsPage,
} from './pages'
import './App.css'

const ReviewPage = lazy(() => import('./ReviewPage'))

const navigation = [
  { to: '/brand', label: 'Brand guide' },
  { to: '/generate', label: 'Generate' },
  { to: '/review', label: 'Review drafts' },
  { to: '/schedule', label: 'Schedule' },
  { to: '/settings', label: 'Settings' },
]

type Theme = 'light' | 'dark'
const THEME_STORAGE_KEY = 'editorial-planner.theme.v1'

function readThemePreference(): { theme: Theme; error: string } {
  try {
    return {
      theme: localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light',
      error: '',
    }
  } catch (reason) {
    const detail = reason instanceof Error ? reason.message : String(reason)
    return { theme: 'light', error: `Theme preference could not be read. ${detail}` }
  }
}

function Header({
  theme,
  themeError,
  onToggleTheme,
}: {
  theme: Theme
  themeError: string
  onToggleTheme: () => void
}) {
  return (
    <header className="site-header">
      <NavLink className="wordmark" to="/" aria-label="Editorial Planner home">
        <span className="wordmark-mark" aria-hidden="true">E</span>
        <span>Editorial<span className="wordmark-light"> Planner</span></span>
      </NavLink>

      <nav className="main-nav" aria-label="Main navigation">
        <NavLink end to="/" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
          Overview
        </NavLink>
        {navigation.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="header-actions">
        <button
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          aria-pressed={theme === 'dark'}
          className="theme-toggle"
          onClick={onToggleTheme}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          type="button"
        >
          <span aria-hidden="true">{theme === 'dark' ? '☀' : '☾'}</span>
          {theme === 'dark' ? 'Light' : 'Dark'}
        </button>
        <span className="local-badge"><span aria-hidden="true" /> Local-first demo</span>
        {themeError && <span className="theme-feedback" role="status">{themeError}</span>}
      </div>
    </header>
  )
}

function App() {
  const [themePreference, setThemePreference] = useState(readThemePreference)
  const { theme, error: themeError } = themePreference

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  function toggleTheme() {
    const nextTheme = theme === 'dark' ? 'light' : 'dark'
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme)
      setThemePreference({ theme: nextTheme, error: '' })
    } catch (reason) {
      const detail = reason instanceof Error ? reason.message : String(reason)
      setThemePreference({
        theme: nextTheme,
        error: `Theme changed, but the preference could not be saved. ${detail}`,
      })
    }
  }

  return (
    <HashRouter>
      <div className="app-shell">
        <Header onToggleTheme={toggleTheme} theme={theme} themeError={themeError} />
        <main>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/brand" element={<BrandGuidePage />} />
            <Route path="/generate" element={<GeneratePage />} />
            <Route path="/review" element={<Suspense fallback={<div className="demo-page editor-loading">Opening article editor…</div>}><ReviewPage /></Suspense>} />
            <Route path="/schedule" element={<SchedulePage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
        <footer className="site-footer">
          <span>Made for thoughtful publishing, not a content treadmill.</span>
          <span>Local-first · Human-reviewed · MIT licensed</span>
        </footer>
      </div>
    </HashRouter>
  )
}

export default App
