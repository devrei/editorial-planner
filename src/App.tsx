import { Suspense, lazy } from 'react'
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

function AppProviders() {
  return (
    <ThemeProvider>
      <LocalizationProvider>
        <SeoMetadata />
        <Outlet />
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
