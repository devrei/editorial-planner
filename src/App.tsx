import { Suspense, lazy, useLayoutEffect, useState } from 'react'
import { createHashRouter, NavLink, Outlet, RouterProvider } from 'react-router-dom'
import {
  BrandGuidePage,
  GeneratePage,
  FAQPage,
  LandingPage,
  NotFoundPage,
  SchedulePage,
  SettingsPage,
  TechnologyPage,
} from './pages'
import { LocalizationProvider, locales, useTranslation } from './localization'
import './App.css'

const ReviewPage = lazy(() => import('./pages/ReviewPage'))

const navigation = [
  { to: '/brand', label: 'Brand guide' },
  { to: '/generate', label: 'Generate' },
  { to: '/review', label: 'Review drafts' },
  { to: '/schedule', label: 'Schedule' },
  { to: '/settings', label: 'Settings' },
]

function EditorLoadingFallback() {
  const { t } = useTranslation()
  return <div className="demo-page editor-loading">{t('Opening article editor…')}</div>
}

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
  const { locale, setLocale, t, error: languageError } = useTranslation()

  return (
    <header className="site-header">
      <NavLink className="wordmark" to="/" aria-label={t('Editorial Planner home')}>
        <span className="wordmark-mark" aria-hidden="true">E</span>
        <span>Editorial<span className="wordmark-light"> Planner</span></span>
      </NavLink>

      <nav className="main-nav" aria-label={t('Main navigation')}>
        <NavLink end to="/" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
          {t('Overview')}
        </NavLink>
        {navigation.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}
          >
            {t(item.label)}
          </NavLink>
        ))}
      </nav>

      <div className="header-actions">
        <label className="language-select">
          <span className="visually-hidden">{t('Interface language')}</span>
          <select aria-label={t('Interface language')} onChange={(event) => setLocale(event.target.value as typeof locale)} value={locale}>
            {locales.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <button
          aria-label={t('Switch to {theme} theme', { theme: t(theme === 'dark' ? 'Light' : 'Dark') })}
          aria-pressed={theme === 'dark'}
          className="theme-toggle"
          onClick={onToggleTheme}
          title={t('Switch to {theme} theme', { theme: t(theme === 'dark' ? 'Light' : 'Dark') })}
          type="button"
        >
          <span aria-hidden="true">{theme === 'dark' ? '☀' : '☾'}</span>
          {t(theme === 'dark' ? 'Light' : 'Dark')}
        </button>
        <span className="local-badge"><span aria-hidden="true" /> {t('Local-first demo')}</span>
        {themeError && <span className="theme-feedback" role="status">{themeError}</span>}
        {languageError && <span className="theme-feedback" role="status">{languageError}</span>}
      </div>
    </header>
  )
}

function AppFrame({ theme, themeError, onToggleTheme }: { theme: Theme; themeError: string; onToggleTheme: () => void }) {
  const { t } = useTranslation()
  return (
    <div className="app-shell">
      <Header onToggleTheme={onToggleTheme} theme={theme} themeError={themeError} />
      <main><Outlet /></main>
      <footer className="site-footer">
        <span>{t('Made for thoughtful publishing, not a content treadmill.')}</span>
        <span>{t('Local-first · Human-reviewed · MIT licensed')}</span>
        <span className="translation-disclaimer">{t('Translations are AI-generated and provided for convenience. Please verify important information.')}</span>
        <nav className="footer-links" aria-label={t('Footer navigation')}>
          <NavLink className="footer-link" to="/faq">{t('FAQ')}</NavLink>
          <NavLink className="footer-link" to="/technology">{t('Technology')}</NavLink>
        </nav>
      </footer>
    </div>
  )
}

function AppShell() {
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
    <LocalizationProvider>
      <AppFrame onToggleTheme={toggleTheme} theme={theme} themeError={themeError} />
    </LocalizationProvider>
  )
}

const router = createHashRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: 'brand', element: <BrandGuidePage /> },
      { path: 'generate', element: <GeneratePage /> },
      { path: 'review', element: <Suspense fallback={<EditorLoadingFallback />}><ReviewPage /></Suspense> },
      { path: 'schedule', element: <SchedulePage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'technology', element: <TechnologyPage /> },
      { path: 'faq', element: <FAQPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])

function App() {
  return <RouterProvider router={router} />
}

export default App
