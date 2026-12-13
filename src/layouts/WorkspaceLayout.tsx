import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { useTranslation } from '../localization'
import { PreferenceControls, Wordmark } from './PreferenceControls'

const workflow = [
  { to: '/app/brand', label: 'Brand guide' },
  { to: '/app/generate', label: 'Generate' },
  { to: '/app/review', label: 'Review drafts' },
  { to: '/app/schedule', label: 'Schedule' },
]

function linkClass({ isActive }: { isActive: boolean }) {
  return isActive ? 'workspace-link active' : 'workspace-link'
}

// The tool: a persistent sidebar with the workflow steps, and a wide work area.
export function WorkspaceLayout() {
  const { t } = useTranslation()
  const [folder, setFolder] = useState('')
  const [folderError, setFolderError] = useState('')
  useEffect(() => {
    window.editorialDesktop?.getFolder().then((value) => setFolder(value ?? '')).catch((reason: unknown) => setFolderError(reason instanceof Error ? reason.message : String(reason)))
  }, [])
  async function changeFolder() {
    if (!window.confirm('Changing folders reloads the planner. Unsaved changes will be lost. Continue?')) return
    try {
      const selected = await window.editorialDesktop?.chooseFolder()
      if (selected) window.dispatchEvent(new CustomEvent('editorial-folder-changed', { detail: selected }))
    } catch (reason) {
      setFolderError(reason instanceof Error ? reason.message : String(reason))
    }
  }
  return (
    <div className="app-shell workspace-shell">
      <aside className="workspace-sidebar">
        <Wordmark />
        <nav className="workspace-nav" aria-label={t('Planner navigation')}>
          <ol>
            {workflow.map((item, index) => (
              <li key={item.to}>
                <NavLink className={linkClass} to={item.to}>
                  <span className="workspace-step" aria-hidden="true">{index + 1}</span>
                  {t(item.label)}
                </NavLink>
              </li>
            ))}
          </ol>
          <NavLink className={linkClass} to="/app/settings">
            <span className="workspace-step" aria-hidden="true">⚙</span>
            {t('Settings')}
          </NavLink>
        </nav>
        <div className="workspace-sidebar-footer">
          <div className="workspace-preferences"><PreferenceControls /></div>
          {window.editorialDesktop ? (
            <>
              <span className="local-badge" title={folder}><span aria-hidden="true" /> {t('Local articles folder')}</span>
              <button className="workspace-about" onClick={() => void changeFolder()} type="button">{t('Change folder')}</button>
              {folderError && <p role="alert">{folderError}</p>}
            </>
          ) : <span className="local-badge"><span aria-hidden="true" /> {t('Local-first demo')}</span>}
          <Link className="workspace-about" to="/">{t('← About this project')}</Link>
        </div>
      </aside>
      <main className="workspace-main"><Outlet /></main>
    </div>
  )
}
