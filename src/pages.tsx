import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useBlocker } from 'react-router-dom'
import { defaultProfile, loadBrandProfile, saveBrandProfile, type BrandProfile } from './brand'
import { categories, categoryLabel, type CategoryId, type EditorialDraft, type EditorialStatus } from './data'
import {
  generateArticleDraft,
  listOllamaModels,
  loadOllamaSettings,
  saveOllamaSettings,
  type OllamaSettings,
} from './ollama'
import { loadPublishingSettings, savePublishingSettings, type PublishingSettings } from './publishing'
import { getDrafts, saveDraft } from './storage'
import { useTranslation } from './localization'
import { INPUT_LIMITS } from './limits'

function PageIntro({ eyebrow, title, copy }: { eyebrow: string; title: string; copy: string }) {
  return (
    <div className="page-intro">
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p className="intro-copy">{copy}</p>
    </div>
  )
}

export function LandingPage() {
  const { t } = useTranslation()

  return (
    <div className="landing-page">
      <section className="landing-hero">
        <div className="landing-copy">
          <p className="eyebrow"><span className="eyebrow-dot" /> {t('A LOCAL-FIRST AI EDITORIAL WORKSPACE')}</p>
          <h1>{t('Make room for the ideas worth finishing.')}</h1>
          <p className="landing-lede">
            {t('Set a writing guide, generate a batch of original article drafts, and decide what deserves a place in your publishing queue. AI helps with the work. You stay in charge.')}
          </p>
          <p className="nav-prompt">{t('Use the header to explore the interactive demo.')}</p>
          <div className="landing-meta">
            <span>{t('Human-reviewed')}</span>
            <span>{t('Local-first by design')}</span>
            <span>{t('No auto-publishing')}</span>
          </div>
        </div>

        <div className="hero-art" aria-label={t('Illustration of an editorial calendar and article draft')}>
          <div className="paper paper-back">
            <span className="paper-kicker">{t('BRAND NOTES')}</span>
            <span className="paper-line wide" />
            <span className="paper-line" />
            <span className="paper-line short" />
            <span className="paper-stamp">{t('YOUR VOICE')}</span>
          </div>
          <div className="paper paper-front">
            <div className="paper-topline"><span>{t('ISSUE 04')}</span><span>{t('FIELD NOTES')}</span></div>
            <span className="paper-headline">{t('A small system that makes room')}</span>
            <span className="paper-line wide" />
            <span className="paper-line" />
            <span className="paper-line wide" />
            <div className="paper-highlight">{t('Draft · needs your eye')}</div>
          </div>
          <div className="calendar-chip"><span>{t('THU')}</span><strong>18</strong><small>{t('scheduled')}</small></div>
          <span className="hero-spark" aria-hidden="true">✳</span>
        </div>
      </section>

      <section className="workflow-section" id="workflow">
        <div className="section-heading">
          <p className="eyebrow">{t('THE WORKFLOW')}</p>
          <h2>{t('From a clear voice to a considered queue.')}</h2>
        </div>
        <div className="workflow-grid">
          <article className="workflow-card">
            <span className="step-number">01</span>
            <h3>{t('Set your guide')}</h3>
            <p>{t('Set your guide description')}</p>
          </article>
          <article className="workflow-card">
            <span className="step-number">02</span>
            <h3>{t('Generate a batch')}</h3>
            <p>{t('Generate a batch description')}</p>
          </article>
          <article className="workflow-card">
            <span className="step-number">03</span>
            <h3>{t('Make the call')}</h3>
            <p>{t('Make the call description')}</p>
          </article>
        </div>
      </section>

      <section className="principles-section" id="principles">
        <div>
          <p className="eyebrow">{t('A TOOL, NOT A GHOSTWRITER')}</p>
          <h2>{t('Useful AI leaves the editor in the loop.')}</h2>
        </div>
        <p>
          {t('Drafts and writing preferences stay in your browser. The demo’s one-minute publishing clock is simulated; it never sends posts to a newsletter. Scores explain a suggestion, not a verdict.')}
        </p>
      </section>
    </div>
  )
}

export function BrandGuidePage() {
  const { t } = useTranslation()
  const [initialState] = useState(() => {
    try {
      return { profile: loadBrandProfile(), message: '' }
    } catch {
      return {
        profile: defaultProfile,
        message: t('The saved guide could not be read. You can still edit and save a new one.'),
      }
    }
  })
  const [step, setStep] = useState(0)
  const [profile, setProfile] = useState(initialState.profile)
  const [message, setMessage] = useState(initialState.message)

  function updateProfile<K extends keyof BrandProfile>(key: K, value: BrandProfile[K]) {
    setProfile((current) => ({ ...current, [key]: value }))
  }

  function saveProfile() {
    try {
      saveBrandProfile(profile)
      setMessage(t('Writing guide saved in this browser.'))
    } catch (reason) {
      setMessage(t(reason instanceof Error ? reason.message : String(reason)))
    }
  }

  const steps = ['Voice', 'Reader', 'Article shape', 'Research & metadata'].map((label) => t(label))

  return (
    <div className="demo-page">
      <PageIntro
        eyebrow={t('DEMO SCREEN · 01')}
        title={t('Start with how you write.')}
        copy={t('A short brand wizard creates an editable guide the generation step can reuse.')}
      />
      <section className="wizard-card">
        <div className="wizard-steps" aria-label={t('Brand guide steps')}>
          {steps.map((label, index) => (
            <button
              className={`wizard-step${step === index ? ' current' : ''}${step > index ? ' complete' : ''}`}
              key={label}
              onClick={() => setStep(index)}
              type="button"
            >
              <span>{step > index ? '✓' : `0${index + 1}`}</span>{label}
            </button>
          ))}
        </div>

        <div className="wizard-content">
          {step === 0 && (
            <>
              <p className="eyebrow">{t('YOUR VOICE')}</p>
              <h2>{t('How should a draft sound?')}</h2>
              <label className="field-label" htmlFor="brand-voice">{t('Voice and tone')}</label>
              <textarea id="brand-voice" maxLength={INPUT_LIMITS.brandVoice} rows={4} value={profile.voice} onChange={(event) => updateProfile('voice', event.target.value)} />
              <p className="field-hint">{t('Try describing what you do want and what you want to avoid.')}</p>
            </>
          )}
          {step === 1 && (
            <>
              <p className="eyebrow">{t('YOUR READER')}</p>
              <h2>{t('Who is each post for?')}</h2>
              <label className="field-label" htmlFor="brand-audience">{t('Intended audience')}</label>
              <textarea id="brand-audience" maxLength={INPUT_LIMITS.brandAudience} rows={4} value={profile.audience} onChange={(event) => updateProfile('audience', event.target.value)} />
              <p className="field-hint">{t('The wizard will keep audience and goal visible on every generated draft.')}</p>
            </>
          )}
          {step === 2 && (
            <>
              <p className="eyebrow">{t('ARTICLE SHAPE')}</p>
              <h2>{t('Give drafts a useful shape.')}</h2>
              <label className="field-label" htmlFor="brand-structure">{t('Article structure')}</label>
              <textarea id="brand-structure" maxLength={INPUT_LIMITS.brandStructure} rows={3} value={profile.structure} onChange={(event) => updateProfile('structure', event.target.value)} />
              <label className="field-label field-label-spaced" htmlFor="brand-visuals">{t('Visuals and featured image')}</label>
              <textarea id="brand-visuals" maxLength={INPUT_LIMITS.brandVisuals} rows={3} value={profile.visuals} onChange={(event) => updateProfile('visuals', event.target.value)} />
            </>
          )}
          {step === 3 && (
            <>
              <p className="eyebrow">{t('RESEARCH & METADATA')}</p>
              <h2>{t('Keep claims and packaging honest.')}</h2>
              <label className="field-label" htmlFor="brand-research">{t('Research and accuracy')}</label>
              <textarea id="brand-research" maxLength={INPUT_LIMITS.brandResearch} rows={3} value={profile.research} onChange={(event) => updateProfile('research', event.target.value)} />
              <label className="field-label field-label-spaced" htmlFor="brand-title-seo">{t('Titles and SEO')}</label>
              <textarea id="brand-title-seo" maxLength={INPUT_LIMITS.brandTitleSeo} rows={2} value={profile.titleSeo} onChange={(event) => updateProfile('titleSeo', event.target.value)} />
              <label className="field-label field-label-spaced" htmlFor="brand-tags">{t('Tags')}</label>
              <textarea id="brand-tags" maxLength={INPUT_LIMITS.brandTags} rows={2} value={profile.tags} onChange={(event) => updateProfile('tags', event.target.value)} />
            </>
          )}
        </div>
        <div className="wizard-actions">
          <span className="status-message" role="status">{message}</span>
          <div className="button-row">
            <button className="button button-quiet" disabled={step === 0} onClick={() => setStep((current) => current - 1)} type="button">{t('Back')}</button>
            {step < steps.length - 1
              ? <button className="button button-primary" onClick={() => setStep((current) => current + 1)} type="button">{t('Continue')}</button>
              : <button className="button button-primary" onClick={saveProfile} type="button">{t('Save writing guide')}</button>}
          </div>
        </div>
      </section>
      <p className="privacy-note"><span aria-hidden="true">●</span> {t('This demo saves the guide in this browser only.')}</p>
    </div>
  )
}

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
      setMessage(t('Model settings saved in this browser.'))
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
      setPublishingMessage(t('Site preview settings saved in this browser.'))
    } catch (reason) {
      setPublishingError(t(reason instanceof Error ? reason.message : String(reason)))
    }
  }

  return (
    <div className="demo-page">
      <PageIntro
        eyebrow={t('LOCAL SETTINGS')}
        title={t('Configure the workflow around your publication.')}
        copy={t('Choose local models and set the site details used for SEO previews. These preferences stay in this browser.')}
      />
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
        <p className="ollama-help">{t('If the browser cannot connect, allow {origin} in Ollama’s OLLAMA_ORIGINS setting and restart Ollama.', { origin: 'http://localhost:5173' })}</p>
        {error && <p className="error-banner" role="alert">{t(error)}</p>}
        {ollamaNeedsRepair
          ? <p className="status-message" role="status">{t('Review and save these defaults to replace the invalid saved model settings.')}</p>
          : hasUnsavedOllamaChanges && <p className="status-message" role="status">{t('Unsaved model settings')}</p>}
        {message && <p className="notice-inline" role="status">{message}</p>}
        <div className="settings-actions">
          <Link className="button button-quiet" to="/generate">{t('Back to Generate')}</Link>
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

export function GeneratePage() {
  const { t } = useTranslation()
  const [initialSettings] = useState(loadOllamaSettings)
  const { baseUrl, generationModel: model } = initialSettings.settings
  const [counts, setCounts] = useState<Record<CategoryId, number>>({
    furniture: 18,
    studio: 12,
    garden: 12,
    korea: 8,
  })
  const [connected, setConnected] = useState(false)
  const [connecting, setConnecting] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const [message, setMessage] = useState('')
  const [error, setError] = useState(initialSettings.error)
  const abortRef = useRef<AbortController | null>(null)
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0)
  const remaining = 50 - total

  useEffect(() => () => abortRef.current?.abort(), [])

  function changeCount(categoryId: CategoryId, value: number) {
    const safeValue = Math.max(0, Math.min(50, Math.floor(value) || 0))
    const otherTotal = total - counts[categoryId]
    if (safeValue + otherTotal > 50) {
      setMessage(t('A batch can contain at most 50 drafts.'))
      return
    }
    setCounts((current) => ({ ...current, [categoryId]: safeValue }))
    setMessage('')
  }

  async function connectToOllama() {
    setConnecting(true)
    setConnected(false)
    setError('')
    try {
      const availableModels = await listOllamaModels(baseUrl)
      if (availableModels.length === 0) throw new Error(t('Ollama is running, but no models are installed. Pull a model and retry.'))
      if (!availableModels.includes(model)) {
        throw new Error(t('The configured generation model "{model}" is not installed. Choose an installed model in Models settings.', { model }))
      }
      setConnected(true)
      setMessage(t('Connected to Ollama · {count} models found.', { count: availableModels.length }))
    } catch (reason) {
      setError(t(reason instanceof Error ? reason.message : String(reason)))
    } finally {
      setConnecting(false)
    }
  }

  async function generateBatch() {
    if (!connected || generating || total < 1) return
    setGenerating(true)
    setError('')
    setMessage('')
    setProgress({ done: 0, total })
    const controller = new AbortController()
    abortRef.current = controller
    let completed = 0
    try {
      const brand = loadBrandProfile()
      const existing = await getDrafts()
      const excludedTitles = existing.map((draft) => draft.title)
      for (const category of categories) {
        for (let index = 0; index < counts[category.id]; index += 1) {
          const draft = await generateArticleDraft({
            baseUrl,
            model,
            category: category.id,
            brand,
            excludedTitles,
            signal: controller.signal,
          })
          await saveDraft(draft)
          excludedTitles.push(draft.title)
          completed += 1
          setProgress({ done: completed, total })
        }
      }
      setMessage(t('Generated and saved {count} drafts. Open Review drafts to inspect them.', { count: completed }))
    } catch (reason) {
      if (reason instanceof DOMException && reason.name === 'AbortError') {
        setMessage(t('{count} completed drafts saved; generation stopped.', { count: completed }))
      } else {
        setError(t(reason instanceof Error ? reason.message : String(reason)))
      }
    } finally {
      setGenerating(false)
      abortRef.current = null
    }
  }

  return (
    <div className="demo-page">
      <PageIntro
        eyebrow={t('DEMO SCREEN · 02')}
        title={t('Choose the mix. Keep the batch manageable.')}
        copy={t('Connect to Ollama on this computer, set a count for each topic category, and generate inspectable drafts. The batch limit is 50.')}
      />
      <section className="generator-layout">
        <div className="generator-card">
          <div className="ollama-setup">
            <div className="card-heading">
              <div><p className="eyebrow">{t('LOCAL MODEL')}</p><h2>{t('Connect to Ollama')}</h2></div>
              <span className={`connection-indicator${connected ? ' online' : ''}`}><span />{t(connected ? 'Connected' : 'Not connected')}</span>
            </div>
            <div className="model-fields">
              <div className="model-field">
                <span>{t('Generation model')}</span>
                <strong className="configured-model">{model}</strong>
              </div>
              <div className="model-field">
                <span>{t('Ollama address')}</span>
                <strong className="configured-model">{baseUrl}</strong>
              </div>
              <button className="button button-quiet" disabled={connecting || generating} onClick={() => void connectToOllama()} type="button">
                {connecting ? t('Connecting…') : t('Connect')}
              </button>
            </div>
            <p className="ollama-help">{t('Change models or the Ollama address in')} <Link to="/settings">{t('Settings')}</Link>.</p>
            <p className="ollama-help">{t('No API key is used. If connection fails, allow {origin} in Ollama’s OLLAMA_ORIGINS setting and restart Ollama.', { origin: 'http://localhost:5173' })}</p>
            <p className="ollama-help">{t('Drafts are generated one at a time and saved as they finish. A 50-draft batch can take a while; you can stop between drafts.')}</p>
            {error && <p className="error-banner" role="alert">{error}</p>}
          </div>

          <div className="card-heading">
            <div><p className="eyebrow">{t('TOPIC MIX')}</p><h2>{t('What should the model explore?')}</h2></div>
            <span className={`batch-counter${remaining === 0 ? ' full' : ''}`}>{total}<small> / 50</small></span>
          </div>
          <div className="category-counts">
            {categories.map((category) => (
              <div className="category-count" key={category.id}>
                <label className="category-count-label" htmlFor={`count-${category.id}`}>
                  <span><strong>{t(category.label)}</strong><small>{t('Original angles, guided by your writing profile')}</small></span>
                </label>
                <div className="integer-stepper">
                  <input
                    id={`count-${category.id}`}
                    disabled={generating}
                    max={50}
                    min={0}
                    onChange={(event) => changeCount(category.id, Number(event.target.value))}
                    step={1}
                    type="number"
                    value={counts[category.id]}
                  />
                  <div className="integer-stepper-buttons">
                    <button
                      aria-label={t('Increase {field}', { field: t(category.label) })}
                      disabled={generating || counts[category.id] >= 50 || total >= 50}
                      onClick={() => changeCount(category.id, counts[category.id] + 1)}
                      type="button"
                    >↑</button>
                    <button
                      aria-label={t('Decrease {field}', { field: t(category.label) })}
                      disabled={generating || counts[category.id] <= 0}
                      onClick={() => changeCount(category.id, counts[category.id] - 1)}
                      type="button"
                    >↓</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="generation-actions">
            <p className="field-hint">{t('{count} slots available in this batch.', { count: remaining })}</p>
            {generating
              ? <button className="button button-quiet" onClick={() => abortRef.current?.abort()} type="button">{t('Stop after this draft')}</button>
              : <button className="button button-primary" disabled={!connected || total === 0} onClick={() => void generateBatch()} type="button">{t('Generate {count} drafts', { count: total })}</button>}
          </div>
          {progress.total > 0 && (
            <div className="generation-progress" aria-live="polite">
              <div className="progress-label"><span>{generating ? t('Generating drafts with Ollama…') : t('Batch progress')}</span><strong>{progress.done} / {progress.total}</strong></div>
              <div className="progress-track" role="progressbar" aria-valuenow={progress.done} aria-valuemin={0} aria-valuemax={progress.total}><span style={{ width: `${(progress.done / progress.total) * 100}%` }} /></div>
              {!generating && progress.done > 0 && <Link to="/review">{t('Inspect generated drafts →')}</Link>}
            </div>
          )}
          {message && <p className="notice-inline" role="status">{message}</p>}
        </div>
        <aside className="prompt-preview">
          <p className="eyebrow">{t('WHAT GUIDES GENERATION')}</p>
          <h2>{t('One profile, every draft.')}</h2>
          <ul>
            <li>{t('Your saved voice and audience')}</li>
            <li>{t('The selected category mix')}</li>
            <li>{t('Standalone structure and clear goal')}</li>
            <li>{t('Research needs called out—not invented')}</li>
          </ul>
          <div className="prompt-note">{t('Drafts are sent only to the Ollama server on this computer. The model provides suggestions, not verified research.')}</div>
        </aside>
      </section>
    </div>
  )
}

export function SchedulePage() {
  const { t, localeTag } = useTranslation()
  const [drafts, setDrafts] = useState<EditorialDraft[]>([])
  const [minimumScheduleDate] = useState(() => dateInputValue(new Date()))
  const [running, setRunning] = useState(false)
  const [message, setMessage] = useState('')
  const draftsRef = useRef(drafts)
  const needsScheduling = useMemo(
    () => drafts.filter((draft) => draft.status === 'approved' || (draft.status === 'scheduled' && !draft.scheduledAt)),
    [drafts],
  )
  const scheduledDrafts = useMemo(
    () => drafts
      .filter((draft) => (draft.status === 'scheduled' || draft.status === 'published') && Boolean(draft.scheduledAt))
      .sort((left, right) => (left.scheduledAt ?? '').localeCompare(right.scheduledAt ?? '')),
    [drafts],
  )
  const suggestedDates = useMemo(() => {
    const reservedDates = new Set(
      scheduledDrafts.map((draft) => draft.scheduledAt).filter((date): date is string => Boolean(date)),
    )
    return new Map(needsScheduling.map((draft) => {
      const date = nextAvailablePublicationDate(reservedDates)
      const value = dateInputValue(date)
      reservedDates.add(value)
      return [draft.id, value]
    }))
  }, [needsScheduling, scheduledDrafts])
  const publishedWithoutDate = useMemo(
    () => drafts.filter((draft) => draft.status === 'published' && !draft.scheduledAt),
    [drafts],
  )

  useEffect(() => {
    draftsRef.current = drafts
  }, [drafts])

  useEffect(() => {
    let active = true
    getDrafts().then((items) => {
      if (active) setDrafts(items)
    }).catch(() => {
      if (active) setMessage(t('Could not load the local schedule.'))
    })
    return () => { active = false }
  }, [t])

  useEffect(() => {
    if (!running) return
    let publishing = false
    const timer = window.setInterval(async () => {
      if (publishing) return
      publishing = true
      const nextDraft = draftsRef.current
        .filter((draft) => draft.status === 'scheduled' && Boolean(draft.scheduledAt))
        .sort((left, right) => (left.scheduledAt ?? '').localeCompare(right.scheduledAt ?? ''))[0]
      if (!nextDraft) {
        setRunning(false)
        setMessage(t('No scheduled drafts remain in the demo queue.'))
        publishing = false
        return
      }
      const published = { ...nextDraft, status: 'published' as EditorialStatus }
      const nextDrafts = draftsRef.current.map((draft) => draft.id === published.id ? published : draft)
      try {
        await saveDraft(published)
        draftsRef.current = nextDrafts
        setDrafts(nextDrafts)
        setMessage(t('Demo published: “{title}”', { title: published.title }))
      } catch {
        setRunning(false)
        setMessage(t('The published status could not be saved locally; the post remains scheduled.'))
      } finally {
        publishing = false
      }
    }, 60_000)
    return () => window.clearInterval(timer)
  }, [running, t])

  async function assignSchedule(draft: EditorialDraft, dateValue: string) {
    const date = parseScheduleDate(dateValue)
    if (!date) {
      setMessage(t('Choose a valid publication date.'))
      return
    }
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    if (date < today) {
      setMessage(t('Choose a future publication date.'))
      return
    }
    if (date.getDay() !== 2 && date.getDay() !== 4) {
      setMessage(t('Choose a Tuesday or Thursday publication date.'))
      return
    }
    const scheduled = { ...draft, status: 'scheduled' as const, scheduledAt: dateValue }
    try {
      await saveDraft(scheduled)
      const nextDrafts = draftsRef.current.map((current) => current.id === draft.id ? scheduled : current)
      draftsRef.current = nextDrafts
      setDrafts(nextDrafts)
      const formattedDate = date.toLocaleDateString(localeTag, { weekday: 'long', month: 'short', day: 'numeric' })
      setMessage(t('Scheduled “{title}” for {date}.', { title: draft.title, date: formattedDate }))
    } catch {
      setMessage(t('The schedule could not be saved in this browser.'))
    }
  }

  async function removeSchedule(draft: EditorialDraft) {
    const approved = { ...draft, status: 'approved' as const, scheduledAt: undefined }
    try {
      await saveDraft(approved)
      const nextDrafts = draftsRef.current.map((current) => current.id === draft.id ? approved : current)
      draftsRef.current = nextDrafts
      setDrafts(nextDrafts)
      setMessage(t('Removed the date for “{title}”. It is back in the approved queue.', { title: draft.title }))
    } catch {
      setMessage(t('The schedule could not be changed in this browser.'))
    }
  }

  return (
    <div className="demo-page">
      <PageIntro
        eyebrow={t('DEMO SCREEN · 04')}
        title={t('Schedule the work you’ve approved.')}
        copy={t('Assign approved drafts to a Tuesday or Thursday and scan the queue by week. The accelerated demo is local only.')}
      />
      <section className="schedule-toolbar">
        <div>
          <p className="eyebrow">{t('WEEKLY EDITORIAL QUEUE')}</p>
          <h2>{t('{scheduled} scheduled or published · {pending} need a date', { scheduled: scheduledDrafts.length + publishedWithoutDate.length, pending: needsScheduling.length })}</h2>
        </div>
        <div className="schedule-controls">
          <button className={`button ${running ? 'button-quiet' : 'button-primary'}`} disabled={!running && !drafts.some((draft) => draft.status === 'scheduled' && draft.scheduledAt)} onClick={() => setRunning((current) => !current)} type="button">
            {running ? t('Pause demo') : t('Run 1-minute demo')}
          </button>
        </div>
      </section>
      <p className="simulation-note"><span aria-hidden="true">●</span> {t('Simulation only · One scheduled post changes to published each minute while this page is open. Nothing is sent externally.')}</p>
      {message && <p className="notice-inline" role="status">{message}</p>}

      {needsScheduling.length > 0 && (
        <section className="schedule-section schedule-pending">
          <h2>{t('Approved · needs a date')}</h2>
          {needsScheduling.map((draft) => (
            <ScheduleDraftRow
              draft={draft}
              initialDate={suggestedDates.get(draft.id) ?? minimumScheduleDate}
              key={draft.id}
              minimumDate={minimumScheduleDate}
              onSchedule={(date) => void assignSchedule(draft, date)}
            />
          ))}
        </section>
      )}
      <WeeklySchedule
        drafts={scheduledDrafts}
        minimumDate={minimumScheduleDate}
        onSchedule={(draft, date) => void assignSchedule(draft, date)}
        onUnschedule={(draft) => void removeSchedule(draft)}
      />
      {publishedWithoutDate.length > 0 && (
        <section className="schedule-section schedule-pending">
          <h2>{t('Published · date not recorded')}</h2>
          {publishedWithoutDate.map((draft) => <ScheduleRow draft={draft} key={draft.id} />)}
        </section>
      )}
    </div>
  )
}

function dateInputValue(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function parseScheduleDate(value: string): Date | null {
  const parts = value.split('-').map(Number)
  if (parts.length !== 3 || parts.some((part) => !Number.isInteger(part))) return null
  const [year, month, day] = parts
  const date = new Date(year, month - 1, day)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null
  return date
}

function nextPublicationDate(): Date {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const daysUntilTuesday = (2 - today.getDay() + 7) % 7 || 7
  const date = new Date(today)
  date.setDate(today.getDate() + daysUntilTuesday)
  return date
}

function nextAvailablePublicationDate(reservedDates: Set<string>): Date {
  const date = nextPublicationDate()
  while (reservedDates.has(dateInputValue(date))) {
    date.setDate(date.getDate() + (date.getDay() === 2 ? 2 : 5))
  }
  return date
}

function ScheduleDraftRow({
  draft,
  initialDate,
  minimumDate,
  onSchedule,
  onUnschedule,
}: {
  draft: EditorialDraft
  initialDate: string
  minimumDate: string
  onSchedule: (date: string) => void
  onUnschedule?: () => void
}) {
  const { t } = useTranslation()
  const [date, setDate] = useState(initialDate)

  return (
    <article className="schedule-item schedule-edit-item">
      <div className="schedule-copy">
        <div className="schedule-copy-meta">
          <span>{t(categoryLabel(draft.category))}</span>
          <span className={`status-pill status-${draft.status}`}>{t(draft.status.replace('-', ' '))}</span>
        </div>
        <h3>{draft.title}</h3>
        <p>{draft.summary}</p>
        <ScheduleTags tags={draft.tags} />
      </div>
      <div className="schedule-edit-controls">
        <label>
          <span>{t('Publish on (Tuesday or Thursday)')}</span>
          <input aria-label={t('Schedule date for {title}', { title: draft.title })} min={minimumDate} onChange={(event) => setDate(event.target.value)} type="date" value={date} />
        </label>
        <div className="schedule-edit-buttons">
          <button className="button button-primary" onClick={() => onSchedule(date)} type="button">
            {draft.status === 'scheduled' ? t('Update date') : t('Schedule draft')}
          </button>
          {onUnschedule && <button className="button button-quiet" onClick={onUnschedule} type="button">{t('Remove date')}</button>}
        </div>
      </div>
    </article>
  )
}

function ScheduleRow({ draft }: { draft: EditorialDraft }) {
  const { t, localeTag } = useTranslation()
  const publishDate = draft.scheduledAt ? parseScheduleDate(draft.scheduledAt) : null
  return (
    <article className={`schedule-item ${draft.status === 'published' ? 'published' : ''}`}>
      <div className="schedule-date">
        {publishDate
          ? <><span>{publishDate.toLocaleDateString(localeTag, { weekday: 'short' })}</span><strong>{publishDate.getDate()}</strong></>
          : <span>{t('Date not recorded')}</span>}
      </div>
      <div className="schedule-copy">
        <div className="schedule-copy-meta">
          <span>{t(categoryLabel(draft.category))}</span>
          <span className={`status-pill status-${draft.status}`}>{t(draft.status.replace('-', ' '))}</span>
        </div>
        <h3>{draft.title}</h3>
        <p>{draft.summary}</p>
        <ScheduleTags tags={draft.tags} />
      </div>
    </article>
  )
}

function ScheduleTags({ tags }: { tags: string[] }) {
  const { t } = useTranslation()
  if (tags.length === 0) return null
  return (
    <div className="schedule-tags" aria-label={t('Article tags')}>
      {tags.map((tag) => <span key={tag}>{tag}</span>)}
    </div>
  )
}

function WeeklySchedule({
  drafts,
  minimumDate,
  onSchedule,
  onUnschedule,
}: {
  drafts: EditorialDraft[]
  minimumDate: string
  onSchedule: (draft: EditorialDraft, date: string) => void
  onUnschedule: (draft: EditorialDraft) => void
}) {
  const { t, localeTag } = useTranslation()
  const weeks = new Map<string, { start: Date; days: Map<string, { date: Date; drafts: EditorialDraft[] }> }>()
  drafts.forEach((draft) => {
    if (!draft.scheduledAt) return
    const date = parseScheduleDate(draft.scheduledAt)
    if (!date) return
    const weekStart = new Date(date)
    weekStart.setDate(date.getDate() - ((date.getDay() + 6) % 7))
    const weekKey = dateInputValue(weekStart)
    const week = weeks.get(weekKey) ?? { start: weekStart, days: new Map() }
    const dayKey = dateInputValue(date)
    const day = week.days.get(dayKey) ?? { date, drafts: [] }
    day.drafts.push(draft)
    week.days.set(dayKey, day)
    weeks.set(weekKey, week)
  })

  return (
    <div className="weekly-schedule" aria-label={t('Weekly editorial schedule')}>
      {Array.from(weeks.entries()).map(([key, week]) => (
        <section className="week-group" key={key}>
          <header className="week-heading">
            <p className="eyebrow">{t('WEEK OF')}</p>
            <h2>{week.start.toLocaleDateString(localeTag, { month: 'long', day: 'numeric', year: 'numeric' })}</h2>
          </header>
          {Array.from(week.days.entries()).map(([dayKey, day]) => (
            <section className="week-day" key={dayKey}>
              <header className="week-day-heading">
                <strong>{day.date.toLocaleDateString(localeTag, { weekday: 'long' })}</strong>
                <span>{day.date.toLocaleDateString(localeTag, { month: 'short', day: 'numeric' })}</span>
              </header>
              <div className="week-day-results">
                {day.drafts.map((draft) => draft.status === 'scheduled'
                  ? (
                    <ScheduleDraftRow
                      draft={draft}
                      initialDate={draft.scheduledAt ?? ''}
                      key={draft.id}
                      minimumDate={minimumDate}
                      onSchedule={(date) => onSchedule(draft, date)}
                      onUnschedule={() => onUnschedule(draft)}
                    />
                  )
                  : <ScheduleRow draft={draft} key={draft.id} />)}
              </div>
            </section>
          ))}
        </section>
      ))}
      {weeks.size === 0 && <div className="empty-panel">{t('Schedule an approved draft to see it in this weekly view.')}</div>}
    </div>
  )
}

export function NotFoundPage() {
  const { t } = useTranslation()
  return (
    <div className="demo-page not-found">
      <PageIntro eyebrow={t('NOT FOUND')} title={t('This page isn’t in the planner.')} copy={t('Use the header to return to the overview or open a demo screen.')} />
      <Link className="button button-primary" to="/">{t('Back to overview')}</Link>
    </div>
  )
}
