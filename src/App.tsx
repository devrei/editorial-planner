import { Suspense, lazy } from 'react'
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

function Header() {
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

      <span className="local-badge"><span aria-hidden="true" /> Local-first demo</span>
    </header>
  )
}

function App() {
  return (
    <HashRouter>
      <div className="app-shell">
        <Header />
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
