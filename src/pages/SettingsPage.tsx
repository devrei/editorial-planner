import { useEffect, useState } from 'react'
import { Link, useBlocker } from 'react-router-dom'
import { listOllamaModels, loadOllamaSettings, saveOllamaSettings, type OllamaSettings } from '../ollama'
import { loadPublishingSettings, savePublishingSettings, type PublishingSettings } from '../publishing'
import { useTranslation } from '../localization'
import { INPUT_LIMITS } from '../limits'
import { ToolHeader } from './ToolHeader'

export function SettingsPage() {
  const { t } = useTranslation()
  const [initialSettings] = useState(loadOllamaSettings)
  const [initialPublishing] = useState(loadPublishingSettings)
  const [savedOllamaSettings, setSavedOllamaSettings] = useState(initialSettings.settings)
  const [savedPublishingSettings, setSavedPublishingSettings] = useState(initialPublishing.settings)
  const [ollamaNeedsRepair, setOllamaNeedsRepair] = useState(Boolean(initialSettings.error))
  const [publishingNeedsRepair, setPublishingNeedsRepair] = useState(Boolean(initialPublishing.error))
  const [baseUrl, setBaseUrl] = useState(initialSettings.settings.baseUrl)
  const [generationModel, setGenerationModel] = useState(initialSettings.settings.generationModel)
  const [translationModel, setTranslationModel] = useState(initialSettings.settings.translationModel)
  const [siteDomain, setSiteDomain] = useState(initialPublishing.settings.domain)
  const [urlPattern, setUrlPattern] = useState(initialPublishing.settings.urlPattern)
  const [models, setModels] = useState<string[]>([])
  const [refreshing, setRefreshing] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState(initialSettings.error)
  const [publishingMessage, setPublishingMessage] = useState('')
  const [publishingError, setPublishingError] = useState(initialPublishing.error)
  const hasUnsavedOllamaChanges = ollamaNeedsRepair
    || baseUrl !== savedOllamaSettings.baseUrl
    || generationModel !== savedOllamaSettings.generationModel
    || translationModel !== savedOllamaSettings.translationModel
  const hasUnsavedPublishingChanges = publishingNeedsRepair
    || siteDomain !== savedPublishingSettings.domain
    || urlPattern !== savedPublishingSettings.urlPattern
  const hasUnsavedChanges = hasUnsavedOllamaChanges || hasUnsavedPublishingChanges
  const blocker = useBlocker(hasUnsavedChanges)

  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (window.confirm(t('Discard your unsaved settings changes and leave this page?'))) {
      blocker.proceed()
    } else {
      blocker.reset()
    }
  }, [blocker, t])

  useEffect(() => {
    if (!hasUnsavedChanges) return
    function warnBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warnBeforeUnload)
    return () => window.removeEventListener('beforeunload', warnBeforeUnload)
  }, [hasUnsavedChanges])

  async function refreshModels() {
    setRefreshing(true)
    setMessage('')
    setError('')
    try {
      const availableModels = await listOllamaModels(baseUrl)
      setModels(availableModels)
      setMessage(availableModels.length > 0
        ? t('Found {count} installed model(s).', { count: availableModels.length })
        : t('Ollama is running, but no models are installed yet.'))
    } catch (reason) {
      setError(t(reason instanceof Error ? reason.message : String(reason)))
    } finally {
      setRefreshing(false)
    }
  }

  function saveSettings() {
    setError('')
    try {
      const settings: OllamaSettings = { baseUrl, generationModel, translationModel }
      const saved = saveOllamaSettings(settings)
      setBaseUrl(saved.baseUrl)
      setGenerationModel(saved.generationModel)
      setTranslationModel(saved.translationModel)
      setSavedOllamaSettings(saved)
      setOllamaNeedsRepair(false)
      setMessage(t(window.editorialDesktop ? 'Model settings saved on this computer.' : 'Model settings saved in this browser.'))
    } catch (reason) {
      setError(t(reason instanceof Error ? reason.message : String(reason)))
    }
  }

  function saveSiteSettings() {
    setPublishingError('')
    try {
      const settings: PublishingSettings = { domain: siteDomain, urlPattern }
      const saved = savePublishingSettings(settings)
      setSiteDomain(saved.domain)
      setUrlPattern(saved.urlPattern)
      setSavedPublishingSettings(saved)
      setPublishingNeedsRepair(false)
      setPublishingMessage(t(window.editorialDesktop ? 'Site preview settings saved on this computer.' : 'Site preview settings saved in this browser.'))
    } catch (reason) {
      setPublishingError(t(reason instanceof Error ? reason.message : String(reason)))
    }
  }

  return (
    <div className="demo-page">
      <ToolHeader title={t('Settings')} copy={t(window.editorialDesktop ? 'Choose local models and set the site details used for SEO previews. These preferences stay on this computer.' : 'Choose local models and set the site details used for SEO previews. These preferences stay in this browser.')} />
      <section className="generator-card settings-card">
        <div className="card-heading">
          <div><p className="eyebrow">{t('OLLAMA CONNECTION')}</p><h2>{t('Installed on this computer')}</h2></div>
          <button className="button button-quiet" disabled={refreshing} onClick={() => void refreshModels()} type="button">
            {refreshing ? t('Checking…') : t('Refresh installed models')}
          </button>
        </div>
        <label className="model-field settings-address">
          <span>{t('Ollama address')}</span>
          <input autoComplete="url" maxLength={INPUT_LIMITS.ollamaUrl} onChange={(event) => { setBaseUrl(event.target.value); setMessage(''); setError('') }} type="url" value={baseUrl} />
        </label>
        <div className="settings-model-grid">
          <label className="model-field">
            <span>{t('Article generation model')}</span>
            <input list="installed-ollama-models" maxLength={INPUT_LIMITS.modelName} onChange={(event) => { setGenerationModel(event.target.value); setMessage(''); setError('') }} value={generationModel} />
          </label>
          <label className="model-field">
            <span>{t('Translation model')}</span>
            <input list="installed-ollama-models" maxLength={INPUT_LIMITS.modelName} onChange={(event) => { setTranslationModel(event.target.value); setMessage(''); setError('') }} value={translationModel} />
          </label>
        </div>
        <datalist id="installed-ollama-models">
          {models.map((model) => <option key={model} value={model} />)}
        </datalist>
        <p className="ollama-help">{t('Refresh to populate model suggestions from Ollama. You can also type a model name. To install a model, use `ollama pull model-name` in a terminal; the browser does not download model weights.')}</p>
        {!window.editorialDesktop && <p className="ollama-help">{t('If the browser cannot connect, allow {origin} in Ollama’s OLLAMA_ORIGINS setting and restart Ollama.', { origin: 'http://localhost:5173' })}</p>}
        {error && <p className="error-banner" role="alert">{t(error)}</p>}
        {ollamaNeedsRepair
          ? <p className="status-message" role="status">{t('Review and save these defaults to replace the invalid saved model settings.')}</p>
          : hasUnsavedOllamaChanges && <p className="status-message" role="status">{t('Unsaved model settings')}</p>}
        {message && <p className="notice-inline" role="status">{message}</p>}
        <div className="settings-actions">
          <Link className="button button-quiet" to="/app/generate">{t('Back to Generate')}</Link>
          <button className="button button-primary" onClick={saveSettings} type="button">{t('Save model settings')}</button>
        </div>
      </section>
      <section className="generator-card settings-card publishing-settings">
        <div className="card-heading">
          <div><p className="eyebrow">{t('SEARCH & URL PREVIEW')}</p><h2>{t('Where will these posts live?')}</h2></div>
        </div>
        <label className="model-field settings-address">
          <span>{t('Site domain')}</span>
          <input autoComplete="url" maxLength={INPUT_LIMITS.siteDomain} onChange={(event) => { setSiteDomain(event.target.value); setPublishingMessage(''); setPublishingError('') }} placeholder="https://example.com" type="url" value={siteDomain} />
        </label>
        <details className="advanced-settings">
          <summary>{t('Advanced URL pattern')}</summary>
          <label className="model-field">
            <span>{t('Path pattern')}</span>
            <input maxLength={INPUT_LIMITS.urlPattern} onChange={(event) => { setUrlPattern(event.target.value); setPublishingMessage(''); setPublishingError('') }} value={urlPattern} />
          </label>
          <p className="ollama-help">{t('Use {slug} for the article slug and optionally {category}, for example /posts/{slug} or /{category}/{slug}.')}</p>
        </details>
        <p className="ollama-help">{t('This creates a preview only. It does not publish or check whether the URL exists.')}</p>
        {publishingError && <p className="error-banner" role="alert">{t(publishingError)}</p>}
        {publishingNeedsRepair
          ? <p className="status-message" role="status">{t('Review and save these defaults to replace the invalid saved site settings.')}</p>
          : hasUnsavedPublishingChanges && <p className="status-message" role="status">{t('Unsaved site preview settings')}</p>}
        {publishingMessage && <p className="notice-inline" role="status">{publishingMessage}</p>}
        <div className="settings-actions">
          <button className="button button-primary" onClick={saveSiteSettings} type="button">{t('Save site preview settings')}</button>
        </div>
      </section>
    </div>
  )
}
