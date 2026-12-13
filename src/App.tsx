import { Fragment, Suspense, lazy, useEffect, useState, type ReactNode } from 'react'
import { createHashRouter, Navigate, Outlet, RouterProvider } from 'react-router-dom'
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
import { SiteLayout } from './layouts/SiteLayout'
import { WorkspaceLayout } from './layouts/WorkspaceLayout'
import { LocalizationProvider, useTranslation } from './localization'
import { SeoMetadata } from './SeoMetadata'
import { ThemeProvider } from './theme'
import './App.css'

const ReviewPage = lazy(() => import('./pages/ReviewPage'))

function EditorLoadingFallback() {
  const { t } = useTranslation()
  return <div className="demo-page editor-loading">{t('Opening article editor…')}</div>
}

function DesktopFolderGate({ children }: { children: ReactNode }) {
  const [folder, setFolder] = useState<string | null | undefined>(undefined)
  const [error, setError] = useState('')
  const bridge = window.editorialDesktop
  useEffect(() => {
    if (!bridge) return
    bridge.getFolder().then(setFolder).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : String(reason)))
    const changed = (event: Event) => setFolder((event as CustomEvent<string>).detail)
    window.addEventListener('editorial-folder-changed', changed)
    return () => window.removeEventListener('editorial-folder-changed', changed)
  }, [bridge])
  if (!bridge) return children
  if (folder) return <Fragment key={folder}>{children}</Fragment>
  async function choose() {
    try {
      const selected = await bridge!.chooseFolder()
      if (selected) setFolder(selected)
      setError('')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    }
  }
  return (
    <main className="demo-page">
      <h1>Choose your articles folder</h1>
      <p>Your articles remain standalone Markdown files. Planner metadata is saved separately.</p>
      {error && <p className="error-banner" role="alert">{error}</p>}
      <button className="button button-primary" disabled={folder === undefined && !error} onClick={() => void choose()} type="button">Choose folder</button>
    </main>
  )
}

function AppProviders() {
  return (
    <ThemeProvider>
      <LocalizationProvider>
        <SeoMetadata />
        <DesktopFolderGate><Outlet /></DesktopFolderGate>
      </LocalizationProvider>
    </ThemeProvider>
  )
}

// Portfolio pages (overview, technology, FAQ) and the tool (/app/*) use separate layouts.
const router = createHashRouter([
  {
    element: <AppProviders />,
    children: [
      {
        element: <SiteLayout />,
        children: [
          { index: true, element: <LandingPage /> },
          { path: 'technology', element: <TechnologyPage /> },
          { path: 'faq', element: <FAQPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
      {
        path: 'app',
        element: <WorkspaceLayout />,
        children: [
          { index: true, element: <Navigate replace to="brand" /> },
          { path: 'brand', element: <BrandGuidePage /> },
          { path: 'generate', element: <GeneratePage /> },
          { path: 'review', element: <Suspense fallback={<EditorLoadingFallback />}><ReviewPage /></Suspense> },
          { path: 'schedule', element: <SchedulePage /> },
          { path: 'settings', element: <SettingsPage /> },
        ],
      },
    ],
  },
])

function App() {
  return <RouterProvider router={router} />
}

export default App
