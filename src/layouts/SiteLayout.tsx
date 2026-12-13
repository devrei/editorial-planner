import { Link, NavLink, Outlet } from 'react-router-dom'
import { useTranslation } from '../localization'
import { PreferenceControls, Wordmark } from './PreferenceControls'
import { ShareAppButton } from './ShareAppButton'

const siteNavigation = [
  { to: '/', label: 'Overview', end: true },
  { to: '/technology', label: 'Technology', end: false },
  { to: '/faq', label: 'FAQ', end: false },
]

// Portfolio pages: what the project is and how it works. The tool itself lives in WorkspaceLayout.
export function SiteLayout() {
  const { t } = useTranslation()
  return (
    <div className="app-shell">
      <header className="site-header">
        <Wordmark />
        <nav className="main-nav" aria-label={t('Main navigation')}>
          {siteNavigation.map((item) => (
            <NavLink
              end={item.end}
              key={item.to}
              to={item.to}
              className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}
            >
              {t(item.label)}
            </NavLink>
          ))}
        </nav>
        <div className="header-actions">
          <PreferenceControls />
          <Link className="button button-primary header-cta" to="/app">{t('Open the planner')}</Link>
        </div>
      </header>
      <main><Outlet /></main>
      <footer className="site-footer">
        <span>{t('Made for thoughtful publishing, not a content treadmill.')}</span>
        <span>{t('Local-first · Human-reviewed · MIT licensed')}</span>
        <span className="translation-disclaimer">{t('Translations are AI-generated and provided for convenience. Please verify important information.')}</span>
        <ShareAppButton />
      </footer>
    </div>
  )
}
