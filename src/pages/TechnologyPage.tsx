import { Link } from 'react-router-dom'
import { DEFAULT_OLLAMA_MODEL, DEFAULT_TRANSLATION_MODEL } from '../ollama'
import { useTranslation } from '../localization'
import { PageIntro } from './PageIntro'

export function TechnologyPage() {
  const { t } = useTranslation()
  const stack = [
    { label: 'Interface', name: 'React + TypeScript', description: t('Component-based UI with typed application code.') },
    { label: 'Build', name: 'Vite', description: t('Development server and production bundler.') },
    { label: 'Navigation', name: 'React Router', description: t('Hash-based client-side routing for static hosting.') },
    { label: 'Rich-text editor', name: 'Tiptap', description: t('Structured article editing with Tiptap.') },
    { label: 'Local persistence', name: 'Dexie + IndexedDB', description: t('Drafts stored in this browser using IndexedDB.') },
    { label: 'Styling', name: 'CSS', description: t('Custom CSS with light and dark themes.') },
  ]

  return (
    <div className="demo-page technology-page">
      <PageIntro
        eyebrow={t('TECH STACK')}
        title={t('Built with local-first tools.')}
        copy={t('A look at the application stack and the local AI engine behind this planner.')}
      />
      <section className="technology-section">
        <div className="section-heading">
          <p className="eyebrow">{t('APPLICATION STACK')}</p>
          <h2>{t('Application stack')}</h2>
        </div>
        <div className="workflow-grid technology-grid">
          {stack.map((item) => (
            <article className="workflow-card" key={item.label}>
              <span className="technology-label">{t(item.label)}</span>
              <h3>{item.name}</h3>
              <p>{item.description}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="generator-card technology-engine">
        <p className="eyebrow">{t('LOCAL AI ENGINE')}</p>
        <h2>{t('Ollama model engine')}</h2>
        <p>{t('AI requests go directly to the Ollama server configured in Settings (localhost by default). If you configure a remote server, it receives those requests. This app does not provide a hosted AI service, and publishing is never automatic.')}</p>
        <div className="technology-models">
          <div><span>{t('Default article model')}</span><code>{DEFAULT_OLLAMA_MODEL}</code></div>
          <div><span>{t('Default translation model')}</span><code>{DEFAULT_TRANSLATION_MODEL}</code></div>
        </div>
        <p className="field-hint">{t('These are the defaults; your selected local models may be different.')}</p>
        <Link className="button button-quiet" to="/app/settings">{t('Change models in Settings')}</Link>
      </section>
    </div>
  )
}
