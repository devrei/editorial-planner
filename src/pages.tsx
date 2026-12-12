import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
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
  return (
    <div className="landing-page">
      <section className="landing-hero">
        <div className="landing-copy">
          <p className="eyebrow"><span className="eyebrow-dot" /> A LOCAL-FIRST AI EDITORIAL WORKSPACE</p>
          <h1>Make room for the ideas worth <em>finishing.</em></h1>
          <p className="landing-lede">
            Set a writing guide, generate a batch of original article drafts, and decide what
            deserves a place in your publishing queue. AI helps with the work. You stay in charge.
          </p>
          <p className="nav-prompt">Use the header to explore the interactive demo.</p>
          <div className="landing-meta">
            <span>Human-reviewed</span>
            <span>Local-first by design</span>
            <span>No auto-publishing</span>
          </div>
        </div>

        <div className="hero-art" aria-label="Illustration of an editorial calendar and article draft">
          <div className="paper paper-back">
            <span className="paper-kicker">BRAND NOTES</span>
            <span className="paper-line wide" />
            <span className="paper-line" />
            <span className="paper-line short" />
            <span className="paper-stamp">YOUR VOICE</span>
          </div>
          <div className="paper paper-front">
            <div className="paper-topline"><span>ISSUE 04</span><span>FIELD NOTES</span></div>
            <span className="paper-headline">A small system<br />that makes room</span>
            <span className="paper-line wide" />
            <span className="paper-line" />
            <span className="paper-line wide" />
            <div className="paper-highlight">Draft · needs your eye</div>
          </div>
          <div className="calendar-chip"><span>THU</span><strong>18</strong><small>scheduled</small></div>
          <span className="hero-spark" aria-hidden="true">✳</span>
        </div>
      </section>

      <section className="workflow-section" id="workflow">
        <div className="section-heading">
          <p className="eyebrow">THE WORKFLOW</p>
          <h2>From a clear voice to a considered queue.</h2>
        </div>
        <div className="workflow-grid">
          <article className="workflow-card">
            <span className="step-number">01</span>
            <h3>Set your guide</h3>
            <p>Describe the audience, voice, structure, and research standards you want every draft to follow.</p>
          </article>
          <article className="workflow-card">
            <span className="step-number">02</span>
            <h3>Generate a batch</h3>
            <p>Choose topic categories and a batch size. Inspect each idea, draft, and model score.</p>
          </article>
          <article className="workflow-card">
            <span className="step-number">03</span>
            <h3>Make the call</h3>
            <p>Edit, approve, or decline. Only the work you choose moves into the editorial schedule.</p>
          </article>
        </div>
      </section>

      <section className="principles-section" id="principles">
        <div>
          <p className="eyebrow">A TOOL, NOT A GHOSTWRITER</p>
          <h2>Useful AI leaves the editor in the loop.</h2>
        </div>
        <p>
          Drafts and writing preferences stay in your browser. The demo’s one-minute publishing
          clock is simulated; it never sends posts to a newsletter. Scores explain a suggestion,
          not a verdict.
        </p>
      </section>
    </div>
  )
}

export function BrandGuidePage() {
  const [initialState] = useState(() => {
    try {
      return { profile: loadBrandProfile(), message: '' }
    } catch {
      return {
        profile: defaultProfile,
        message: 'The saved guide could not be read. You can still edit and save a new one.',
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
      setMessage('Writing guide saved in this browser.')
    } catch {
      setMessage('Could not save the writing guide in this browser.')
    }
  }

  const steps = ['Voice', 'Reader', 'Article shape', 'Research & metadata']

  return (
    <div className="demo-page">
      <PageIntro
        eyebrow="DEMO SCREEN · 01"
        title="Start with how you write."
        copy="A short brand wizard creates an editable guide the generation step can reuse."
      />
      <section className="wizard-card">
        <div className="wizard-steps" aria-label="Brand guide steps">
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
              <p className="eyebrow">YOUR VOICE</p>
              <h2>How should a draft sound?</h2>
              <label className="field-label" htmlFor="brand-voice">Voice and tone</label>
              <textarea id="brand-voice" rows={4} value={profile.voice} onChange={(event) => updateProfile('voice', event.target.value)} />
              <p className="field-hint">Try describing what you do want and what you want to avoid.</p>
            </>
          )}
          {step === 1 && (
            <>
              <p className="eyebrow">YOUR READER</p>
              <h2>Who is each post for?</h2>
              <label className="field-label" htmlFor="brand-audience">Intended audience</label>
              <textarea id="brand-audience" rows={4} value={profile.audience} onChange={(event) => updateProfile('audience', event.target.value)} />
              <p className="field-hint">The wizard will keep audience and goal visible on every generated draft.</p>
            </>
          )}
          {step === 2 && (
            <>
              <p className="eyebrow">ARTICLE SHAPE</p>
              <h2>Give drafts a useful shape.</h2>
              <label className="field-label" htmlFor="brand-structure">Article structure</label>
              <textarea id="brand-structure" rows={3} value={profile.structure} onChange={(event) => updateProfile('structure', event.target.value)} />
              <label className="field-label field-label-spaced" htmlFor="brand-visuals">Visuals and featured image</label>
              <textarea id="brand-visuals" rows={3} value={profile.visuals} onChange={(event) => updateProfile('visuals', event.target.value)} />
            </>
          )}
          {step === 3 && (
            <>
              <p className="eyebrow">RESEARCH & METADATA</p>
              <h2>Keep claims and packaging honest.</h2>
              <label className="field-label" htmlFor="brand-research">Research and accuracy</label>
              <textarea id="brand-research" rows={3} value={profile.research} onChange={(event) => updateProfile('research', event.target.value)} />
              <label className="field-label field-label-spaced" htmlFor="brand-title-seo">Titles and SEO</label>
              <textarea id="brand-title-seo" rows={2} value={profile.titleSeo} onChange={(event) => updateProfile('titleSeo', event.target.value)} />
              <label className="field-label field-label-spaced" htmlFor="brand-tags">Tags</label>
              <textarea id="brand-tags" rows={2} value={profile.tags} onChange={(event) => updateProfile('tags', event.target.value)} />
            </>
          )}
        </div>
        <div className="wizard-actions">
          <span className="status-message" role="status">{message}</span>
          <div className="button-row">
            <button className="button button-quiet" disabled={step === 0} onClick={() => setStep((current) => current - 1)} type="button">Back</button>
            {step < steps.length - 1
              ? <button className="button button-primary" onClick={() => setStep((current) => current + 1)} type="button">Continue</button>
              : <button className="button button-primary" onClick={saveProfile} type="button">Save writing guide</button>}
          </div>
        </div>
      </section>
      <p className="privacy-note"><span aria-hidden="true">●</span> This demo saves the guide in this browser only.</p>
    </div>
  )
}

export function SettingsPage() {
  const [initialSettings] = useState(loadOllamaSettings)
  const [initialPublishing] = useState(loadPublishingSettings)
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

  async function refreshModels() {
    setRefreshing(true)
    setMessage('')
    setError('')
    try {
      const availableModels = await listOllamaModels(baseUrl)
      setModels(availableModels)
      setMessage(availableModels.length > 0
        ? `Found ${availableModels.length} installed model${availableModels.length === 1 ? '' : 's'}.`
        : 'Ollama is running, but no models are installed yet.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setRefreshing(false)
    }
  }

  function saveSettings() {
    setError('')
    try {
      const settings: OllamaSettings = { baseUrl, generationModel, translationModel }
      saveOllamaSettings(settings)
      setMessage('Model settings saved in this browser.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    }
  }

  function saveSiteSettings() {
    setPublishingError('')
    try {
      const settings: PublishingSettings = { domain: siteDomain, urlPattern }
      const saved = savePublishingSettings(settings)
      setSiteDomain(saved.domain)
      setUrlPattern(saved.urlPattern)
      setPublishingMessage('Site preview settings saved in this browser.')
    } catch (reason) {
      setPublishingError(reason instanceof Error ? reason.message : String(reason))
    }
  }

  return (
    <div className="demo-page">
      <PageIntro
        eyebrow="LOCAL SETTINGS"
        title="Configure the workflow around your publication."
        copy="Choose local models and set the site details used for SEO previews. These preferences stay in this browser."
      />
      <section className="generator-card settings-card">
        <div className="card-heading">
          <div><p className="eyebrow">OLLAMA CONNECTION</p><h2>Installed on this computer</h2></div>
          <button className="button button-quiet" disabled={refreshing} onClick={() => void refreshModels()} type="button">
            {refreshing ? 'Checking…' : 'Refresh installed models'}
          </button>
        </div>
        <label className="model-field settings-address">
          <span>Ollama address</span>
          <input autoComplete="url" onChange={(event) => setBaseUrl(event.target.value)} type="url" value={baseUrl} />
        </label>
        <div className="settings-model-grid">
          <label className="model-field">
            <span>Article generation model</span>
            <input list="installed-ollama-models" onChange={(event) => setGenerationModel(event.target.value)} value={generationModel} />
          </label>
          <label className="model-field">
            <span>Translation model</span>
            <input list="installed-ollama-models" onChange={(event) => setTranslationModel(event.target.value)} value={translationModel} />
          </label>
        </div>
        <datalist id="installed-ollama-models">
          {models.map((model) => <option key={model} value={model} />)}
        </datalist>
        <p className="ollama-help">Refresh to populate model suggestions from Ollama. You can also type a model name. To install a model, use <code>ollama pull model-name</code> in a terminal; the browser does not download model weights.</p>
        <p className="ollama-help">If the browser cannot connect, allow <code>http://localhost:5173</code> in Ollama’s <code>OLLAMA_ORIGINS</code> setting and restart Ollama.</p>
        {error && <p className="error-banner" role="alert">{error}</p>}
        {message && <p className="notice-inline" role="status">{message}</p>}
        <div className="settings-actions">
          <Link className="button button-quiet" to="/generate">Back to Generate</Link>
          <button className="button button-primary" onClick={saveSettings} type="button">Save model settings</button>
        </div>
      </section>
      <section className="generator-card settings-card publishing-settings">
        <div className="card-heading">
          <div><p className="eyebrow">SEARCH & URL PREVIEW</p><h2>Where will these posts live?</h2></div>
        </div>
        <label className="model-field settings-address">
          <span>Site domain</span>
          <input autoComplete="url" onChange={(event) => setSiteDomain(event.target.value)} placeholder="https://example.com" type="url" value={siteDomain} />
        </label>
        <details className="advanced-settings">
          <summary>Advanced URL pattern</summary>
          <label className="model-field">
            <span>Path pattern</span>
            <input onChange={(event) => setUrlPattern(event.target.value)} value={urlPattern} />
          </label>
          <p className="ollama-help">Use <code>{'{slug}'}</code> for the article slug and optionally <code>{'{category}'}</code>, for example <code>/posts/{'{slug}'}</code> or <code>/{'{category}'}/{'{slug}'}</code>.</p>
        </details>
        <p className="ollama-help">This creates a preview only. It does not publish or check whether the URL exists.</p>
        {publishingError && <p className="error-banner" role="alert">{publishingError}</p>}
        {publishingMessage && <p className="notice-inline" role="status">{publishingMessage}</p>}
        <div className="settings-actions">
          <button className="button button-primary" onClick={saveSiteSettings} type="button">Save site preview settings</button>
        </div>
      </section>
    </div>
  )
}

export function GeneratePage() {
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
      setMessage('A batch can contain at most 50 drafts.')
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
      if (availableModels.length === 0) throw new Error('Ollama is running, but no models are installed. Pull a model and retry.')
      if (!availableModels.includes(model)) {
        throw new Error(`The configured generation model "${model}" is not installed. Choose an installed model in Models settings.`)
      }
      setConnected(true)
      setMessage(`Connected to Ollama · ${availableModels.length} model${availableModels.length === 1 ? '' : 's'} found.`)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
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
      setMessage(`Generated and saved ${completed} drafts. Open Review drafts to inspect them.`)
    } catch (reason) {
      if (reason instanceof DOMException && reason.name === 'AbortError') {
        setMessage(`${completed} completed draft${completed === 1 ? '' : 's'} saved; generation stopped.`)
      } else {
        setError(reason instanceof Error ? reason.message : String(reason))
      }
    } finally {
      setGenerating(false)
      abortRef.current = null
    }
  }

  return (
    <div className="demo-page">
      <PageIntro
        eyebrow="DEMO SCREEN · 02"
        title="Choose the mix. Keep the batch manageable."
        copy="Connect to Ollama on this computer, set a count for each topic category, and generate inspectable drafts. The batch limit is 50."
      />
      <section className="generator-layout">
        <div className="generator-card">
          <div className="ollama-setup">
            <div className="card-heading">
              <div><p className="eyebrow">LOCAL MODEL</p><h2>Connect to Ollama</h2></div>
              <span className={`connection-indicator${connected ? ' online' : ''}`}><span />{connected ? 'Connected' : 'Not connected'}</span>
            </div>
            <div className="model-fields">
              <div className="model-field">
                <span>Generation model</span>
                <strong className="configured-model">{model}</strong>
              </div>
              <div className="model-field">
                <span>Ollama address</span>
                <strong className="configured-model">{baseUrl}</strong>
              </div>
              <button className="button button-quiet" disabled={connecting || generating} onClick={() => void connectToOllama()} type="button">
                {connecting ? 'Connecting…' : 'Connect'}
              </button>
            </div>
            <p className="ollama-help">Change models or the Ollama address in <Link to="/settings">Settings</Link>.</p>
            <p className="ollama-help">No API key is used. If connection fails, allow <code>http://localhost:5173</code> in Ollama’s <code>OLLAMA_ORIGINS</code> setting and restart Ollama.</p>
            <p className="ollama-help">Drafts are generated one at a time and saved as they finish. A 50-draft batch can take a while; you can stop between drafts.</p>
            {error && <p className="error-banner" role="alert">{error}</p>}
          </div>

          <div className="card-heading">
            <div><p className="eyebrow">TOPIC MIX</p><h2>What should the model explore?</h2></div>
            <span className={`batch-counter${remaining === 0 ? ' full' : ''}`}>{total}<small> / 50</small></span>
          </div>
          <div className="category-counts">
            {categories.map((category) => (
              <label className="category-count" htmlFor={`count-${category.id}`} key={category.id}>
                <span><strong>{category.label}</strong><small>Original angles, guided by your writing profile</small></span>
                <input
                  id={`count-${category.id}`}
                  disabled={generating}
                  max={50}
                  min={0}
                  onChange={(event) => changeCount(category.id, Number(event.target.value))}
                  type="number"
                  value={counts[category.id]}
                />
              </label>
            ))}
          </div>
          <div className="generation-actions">
            <p className="field-hint">{remaining} {remaining === 1 ? 'slot' : 'slots'} available in this batch.</p>
            {generating
              ? <button className="button button-quiet" onClick={() => abortRef.current?.abort()} type="button">Stop after this draft</button>
              : <button className="button button-primary" disabled={!connected || total === 0} onClick={() => void generateBatch()} type="button">Generate {total} {total === 1 ? 'draft' : 'drafts'}</button>}
          </div>
          {progress.total > 0 && (
            <div className="generation-progress" aria-live="polite">
              <div className="progress-label"><span>{generating ? 'Generating drafts with Ollama…' : 'Batch progress'}</span><strong>{progress.done} / {progress.total}</strong></div>
              <div className="progress-track" role="progressbar" aria-valuenow={progress.done} aria-valuemin={0} aria-valuemax={progress.total}><span style={{ width: `${(progress.done / progress.total) * 100}%` }} /></div>
              {!generating && progress.done > 0 && <Link to="/review">Inspect generated drafts →</Link>}
            </div>
          )}
          {message && <p className="notice-inline" role="status">{message}</p>}
        </div>
        <aside className="prompt-preview">
          <p className="eyebrow">WHAT GUIDES GENERATION</p>
          <h2>One profile, every draft.</h2>
          <ul>
            <li>Your saved voice and audience</li>
            <li>The selected category mix</li>
            <li>Standalone structure and clear goal</li>
            <li>Research needs called out—not invented</li>
          </ul>
          <div className="prompt-note">Drafts are sent only to the Ollama server on this computer. The model provides suggestions, not verified research.</div>
        </aside>
      </section>
    </div>
  )
}

export function SchedulePage() {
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
      if (active) setMessage('Could not load the local schedule.')
    })
    return () => { active = false }
  }, [])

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
        setMessage('No scheduled drafts remain in the demo queue.')
        publishing = false
        return
      }
      const published = { ...nextDraft, status: 'published' as EditorialStatus }
      const nextDrafts = draftsRef.current.map((draft) => draft.id === published.id ? published : draft)
      try {
        await saveDraft(published)
        draftsRef.current = nextDrafts
        setDrafts(nextDrafts)
        setMessage(`Demo published: “${published.title}”`)
      } catch {
        setRunning(false)
        setMessage('The published status could not be saved locally; the post remains scheduled.')
      } finally {
        publishing = false
      }
    }, 60_000)
    return () => window.clearInterval(timer)
  }, [running])

  async function assignSchedule(draft: EditorialDraft, dateValue: string) {
    const date = parseScheduleDate(dateValue)
    if (!date) {
      setMessage('Choose a valid publication date.')
      return
    }
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    if (date < today) {
      setMessage('Choose a future publication date.')
      return
    }
    if (date.getDay() !== 2 && date.getDay() !== 4) {
      setMessage('Choose a Tuesday or Thursday publication date.')
      return
    }
    const scheduled = { ...draft, status: 'scheduled' as const, scheduledAt: dateValue }
    try {
      await saveDraft(scheduled)
      const nextDrafts = draftsRef.current.map((current) => current.id === draft.id ? scheduled : current)
      draftsRef.current = nextDrafts
      setDrafts(nextDrafts)
      setMessage(`Scheduled “${draft.title}” for ${date.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}.`)
    } catch {
      setMessage('The schedule could not be saved in this browser.')
    }
  }

  async function removeSchedule(draft: EditorialDraft) {
    const approved = { ...draft, status: 'approved' as const, scheduledAt: undefined }
    try {
      await saveDraft(approved)
      const nextDrafts = draftsRef.current.map((current) => current.id === draft.id ? approved : current)
      draftsRef.current = nextDrafts
      setDrafts(nextDrafts)
      setMessage(`Removed the date for “${draft.title}”. It is back in the approved queue.`)
    } catch {
      setMessage('The schedule could not be changed in this browser.')
    }
  }

  return (
    <div className="demo-page">
      <PageIntro
        eyebrow="DEMO SCREEN · 04"
        title="Schedule the work you’ve approved."
        copy="Assign approved drafts to a Tuesday or Thursday and scan the queue by week. The accelerated demo is local only."
      />
      <section className="schedule-toolbar">
        <div>
          <p className="eyebrow">WEEKLY EDITORIAL QUEUE</p>
          <h2>{scheduledDrafts.length + publishedWithoutDate.length} scheduled or published · {needsScheduling.length} need a date</h2>
        </div>
        <div className="schedule-controls">
          <button className={`button ${running ? 'button-quiet' : 'button-primary'}`} disabled={!running && !drafts.some((draft) => draft.status === 'scheduled' && draft.scheduledAt)} onClick={() => setRunning((current) => !current)} type="button">
            {running ? 'Pause demo' : 'Run 1-minute demo'}
          </button>
        </div>
      </section>
      <p className="simulation-note"><span aria-hidden="true">●</span> Simulation only · One scheduled post changes to published each minute while this page is open. Nothing is sent externally.</p>
      {message && <p className="notice-inline" role="status">{message}</p>}

      {needsScheduling.length > 0 && (
        <section className="schedule-section schedule-pending">
          <h2>Approved · needs a date</h2>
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
          <h2>Published · date not recorded</h2>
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
  const [date, setDate] = useState(initialDate)

  return (
    <article className="schedule-item schedule-edit-item">
      <div className="schedule-copy">
        <div className="schedule-copy-meta">
          <span>{categoryLabel(draft.category)}</span>
          <span className={`status-pill status-${draft.status}`}>{draft.status.replace('-', ' ')}</span>
        </div>
        <h3>{draft.title}</h3>
        <p>{draft.summary}</p>
        <ScheduleTags tags={draft.tags} />
      </div>
      <div className="schedule-edit-controls">
        <label>
          <span>Publish on (Tuesday or Thursday)</span>
          <input aria-label={`Schedule date for ${draft.title}`} min={minimumDate} onChange={(event) => setDate(event.target.value)} type="date" value={date} />
        </label>
        <div className="schedule-edit-buttons">
          <button className="button button-primary" onClick={() => onSchedule(date)} type="button">
            {draft.status === 'scheduled' ? 'Update date' : 'Schedule'}
          </button>
          {onUnschedule && <button className="button button-quiet" onClick={onUnschedule} type="button">Remove date</button>}
        </div>
      </div>
    </article>
  )
}

function ScheduleRow({ draft }: { draft: EditorialDraft }) {
  const publishDate = draft.scheduledAt ? parseScheduleDate(draft.scheduledAt) : null
  return (
    <article className={`schedule-item ${draft.status === 'published' ? 'published' : ''}`}>
      <div className="schedule-date">
        {publishDate
          ? <><span>{publishDate.toLocaleDateString(undefined, { weekday: 'short' })}</span><strong>{publishDate.getDate()}</strong></>
          : <span>Date not recorded</span>}
      </div>
      <div className="schedule-copy">
        <div className="schedule-copy-meta">
          <span>{categoryLabel(draft.category)}</span>
          <span className={`status-pill status-${draft.status}`}>{draft.status.replace('-', ' ')}</span>
        </div>
        <h3>{draft.title}</h3>
        <p>{draft.summary}</p>
        <ScheduleTags tags={draft.tags} />
      </div>
    </article>
  )
}

function ScheduleTags({ tags }: { tags: string[] }) {
  if (tags.length === 0) return null
  return (
    <div className="schedule-tags" aria-label="Article tags">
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
    <div className="weekly-schedule" aria-label="Weekly editorial schedule">
      {Array.from(weeks.entries()).map(([key, week]) => (
        <section className="week-group" key={key}>
          <header className="week-heading">
            <p className="eyebrow">WEEK OF</p>
            <h2>{week.start.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}</h2>
          </header>
          {Array.from(week.days.entries()).map(([dayKey, day]) => (
            <section className="week-day" key={dayKey}>
              <header className="week-day-heading">
                <strong>{day.date.toLocaleDateString(undefined, { weekday: 'long' })}</strong>
                <span>{day.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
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
      {weeks.size === 0 && <div className="empty-panel">Schedule an approved draft to see it in this weekly view.</div>}
    </div>
  )
}

export function NotFoundPage() {
  return (
    <div className="demo-page not-found">
      <PageIntro eyebrow="NOT FOUND" title="This page isn’t in the planner." copy="Use the header to return to the overview or open a demo screen." />
      <Link className="button button-primary" to="/">Back to overview</Link>
    </div>
  )
}
