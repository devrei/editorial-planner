import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadBrandProfile } from '../brand'
import { categories, type CategoryId } from '../data'
import { generateArticleDraft, listOllamaModels, loadOllamaSettings } from '../ollama'
import { getDrafts, saveDraft } from '../storage'
import { useTranslation } from '../localization'
import { PageIntro } from './PageIntro'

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
      // Persist each result before requesting the next so stopping preserves finished drafts.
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
            <p className="ollama-help">{t('Change models or the Ollama address in')} <Link to="/app/settings">{t('Settings')}</Link>.</p>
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
              {!generating && progress.done > 0 && <Link to="/app/review">{t('Inspect generated drafts →')}</Link>}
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
