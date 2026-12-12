import { useEffect, useRef, useState } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { Link } from 'react-router-dom'
import { categoryLabel, type EditorialDraft } from './data'
import {
  DEFAULT_TRANSLATION_LANGUAGE,
  loadOllamaSettings,
  translateArticleForPreview,
  type ArticleTranslation,
} from './ollama'
import { buildPreviewUrl, loadPublishingSettings } from './publishing'
import { getDrafts, saveDraft } from './storage'

function getSafeArticleContent(bodyHtml: string): { html: string; text: string } {
  const parsed = new DOMParser().parseFromString(bodyHtml, 'text/html')
  const allowedTags = new Set([
    'A', 'B', 'BLOCKQUOTE', 'BR', 'CODE', 'DEL', 'EM', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
    'HR', 'I', 'LI', 'OL', 'P', 'PRE', 'S', 'STRONG', 'UL',
  ])
  const removedTags = new Set(['IFRAME', 'OBJECT', 'SCRIPT', 'STYLE', 'SVG'])

  function cleanChildren(parent: Node) {
    for (const child of Array.from(parent.childNodes)) {
      if (!(child instanceof Element)) continue
      if (removedTags.has(child.tagName)) {
        child.remove()
        continue
      }
      cleanChildren(child)
      if (!allowedTags.has(child.tagName)) {
        child.replaceWith(...Array.from(child.childNodes))
        continue
      }
      for (const attribute of Array.from(child.attributes)) {
        if (child.tagName === 'A' && attribute.name === 'href') {
          try {
            const url = new URL(attribute.value, document.baseURI)
            if (['http:', 'https:', 'mailto:'].includes(url.protocol)) {
              child.setAttribute('href', url.toString())
              continue
            }
          } catch {
            // Invalid links are removed from the copied markup.
          }
        }
        child.removeAttribute(attribute.name)
      }
    }
  }

  cleanChildren(parsed.body)
  return {
    html: parsed.body.innerHTML,
    text: parsed.body.innerText || parsed.body.textContent || '',
  }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function DraftEditor({
  draft,
  onChange,
}: {
  draft: EditorialDraft
  onChange: (body: string) => void
}) {
  const editor = useEditor({
    extensions: [StarterKit],
    content: draft.body,
    onUpdate: ({ editor: currentEditor }) => {
      onChange(currentEditor.getHTML())
    },
  })

  if (!editor) return <div className="editor-loading">Opening article editor…</div>

  return (
    <div className="draft-editor">
      <div className="editor-toolbar" aria-label="Text formatting">
        <button aria-pressed={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()} type="button"><strong>B</strong></button>
        <button aria-pressed={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()} type="button"><em>I</em></button>
        <button aria-pressed={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} type="button">H2</button>
        <button aria-pressed={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()} type="button">• List</button>
      </div>
      <EditorContent className="rich-editor" editor={editor} />
    </div>
  )
}

function ArticlePreviewContent({ draft }: { draft: EditorialDraft }) {
  const editor = useEditor({
    extensions: [StarterKit],
    content: draft.body,
    editable: false,
    editorProps: {
      attributes: {
        role: 'document',
        'aria-label': 'Rendered article body',
      },
    },
  })

  if (!editor) return <div className="editor-loading">Preparing article preview…</div>

  return <EditorContent className="article-preview-body" editor={editor} />
}

function Score({ label, score }: { label: string; score: number }) {
  return (
    <div className="score-item">
      <div className="score-label"><span>{label}</span><strong>{score}</strong></div>
      <div className="score-track"><span style={{ width: `${score}%` }} /></div>
    </div>
  )
}

export default function ReviewPage() {
  const [drafts, setDrafts] = useState<EditorialDraft[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [workingDraft, setWorkingDraft] = useState<EditorialDraft | null>(null)
  const [targetLanguage, setTargetLanguage] = useState(DEFAULT_TRANSLATION_LANGUAGE)
  const [translation, setTranslation] = useState<ArticleTranslation | null>(null)
  const [translationBusy, setTranslationBusy] = useState(false)
  const [translationError, setTranslationError] = useState('')
  const [showArticlePreview, setShowArticlePreview] = useState(false)
  const [copyBusy, setCopyBusy] = useState(false)
  const [copyMessage, setCopyMessage] = useState('')
  const [message, setMessage] = useState('Loading your local drafts…')
  const [error, setError] = useState('')
  const [ollamaSettings] = useState(loadOllamaSettings)
  const [publishingSettings] = useState(loadPublishingSettings)
  const translationAbortRef = useRef<AbortController | null>(null)
  const selectedRecord = drafts.find((draft) => draft.id === selectedId) ?? drafts[0]
  const selectedDraft = workingDraft?.id === selectedRecord?.id ? workingDraft : selectedRecord
  const selectedTitle = selectedDraft?.title
  const hasUnsavedChanges = Boolean(
    selectedRecord && selectedDraft && JSON.stringify(selectedRecord) !== JSON.stringify(selectedDraft),
  )

  useEffect(() => {
    if (!showArticlePreview) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowArticlePreview(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [showArticlePreview])

  useEffect(() => {
    if (!showArticlePreview || !selectedTitle) return
    const previousTitle = document.title
    document.title = selectedTitle
    return () => {
      document.title = previousTitle
    }
  }, [selectedTitle, showArticlePreview])

  useEffect(() => {
    let active = true
    getDrafts().then((items) => {
      if (!active) return
      setDrafts(items)
      setSelectedId(items[0]?.id ?? '')
      setWorkingDraft(items[0] ?? null)
      setMessage('')
    }).catch((reason: unknown) => {
      if (active) {
        const detail = reason instanceof Error ? reason.message : String(reason)
        setError(`Could not open the local draft library. Check that this browser allows site storage. ${detail}`)
      }
    })
    return () => {
      active = false
      translationAbortRef.current?.abort()
    }
  }, [])

  function changeWorkingDraft(patch: Partial<EditorialDraft>) {
    setWorkingDraft((current) => current ? { ...current, ...patch } : current)
    setMessage('')
    setError('')
  }

  function selectDraft(draft: EditorialDraft) {
    if (draft.id === selectedDraft?.id) return
    if (hasUnsavedChanges && !window.confirm('Discard your unsaved changes and open another draft?')) return
    translationAbortRef.current?.abort()
    translationAbortRef.current = null
    setTranslationBusy(false)
    setTranslation(null)
    setTranslationError('')
    setSelectedId(draft.id)
    setWorkingDraft(draft)
    setMessage('')
    setError('')
  }

  async function translateSelectedDraft() {
    if (!selectedDraft) return
    translationAbortRef.current?.abort()
    const controller = new AbortController()
    translationAbortRef.current = controller
    setTranslation(null)
    setTranslationError('')
    setTranslationBusy(true)
    try {
      if (ollamaSettings.error) throw new Error(ollamaSettings.error)
      const result = await translateArticleForPreview({
        baseUrl: ollamaSettings.settings.baseUrl,
        model: ollamaSettings.settings.translationModel,
        targetLanguage,
        draft: selectedDraft,
        signal: controller.signal,
      })
      if (!controller.signal.aborted) setTranslation(result)
    } catch (reason) {
      if (!(reason instanceof DOMException && reason.name === 'AbortError')) {
        setTranslationError(reason instanceof Error ? reason.message : String(reason))
      }
    } finally {
      if (translationAbortRef.current === controller) {
        translationAbortRef.current = null
        setTranslationBusy(false)
      }
    }
  }

  async function updateDraft(patch: Partial<EditorialDraft> = {}) {
    if (!selectedDraft) return
    const updated = { ...selectedDraft, ...patch }
    const title = updated.title.trim()
    const slug = updated.slug.trim()
    const socialDescription = updated.socialDescription.trim()
    const metaDescription = updated.metaDescription?.trim() || socialDescription
    if (!title) {
      setError('Add an article title before saving.')
      return
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      setError('Use a lowercase URL slug with words separated by hyphens.')
      return
    }
    if (!metaDescription) {
      setError('Add a meta description or social share description before saving.')
      return
    }
    const normalized = {
      ...updated,
      title,
      slug,
      socialDescription,
      seoTitle: updated.seoTitle?.trim() || title,
      metaDescription,
      tags: updated.tags.map((tag) => tag.trim()).filter(Boolean),
    }
    try {
      await saveDraft(normalized)
      setDrafts((current) => current.map((draft) => draft.id === normalized.id ? normalized : draft))
      setWorkingDraft(normalized)
      setMessage('Saved in this browser.')
      setError('')
    } catch {
      setError('The draft could not be saved to browser storage.')
    }
  }

  async function copyArticle() {
    if (!selectedDraft) return
    setCopyBusy(true)
    setCopyMessage('')
    try {
      const clipboard = navigator.clipboard
      if (!clipboard) throw new Error('Clipboard access is unavailable in this browser context.')
      const body = getSafeArticleContent(selectedDraft.body)
      const plainText = [selectedDraft.title, selectedDraft.summary, body.text.trim()]
        .filter(Boolean)
        .join('\n\n')
      const html = `<article><h1>${escapeHtml(selectedDraft.title)}</h1><p>${escapeHtml(selectedDraft.summary)}</p>${body.html}</article>`
      if (clipboard.write && typeof ClipboardItem !== 'undefined') {
        await clipboard.write([new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([plainText], { type: 'text/plain' }),
        })])
        setCopyMessage('Formatted article copied to the clipboard.')
      } else {
        await clipboard.writeText(plainText)
        setCopyMessage('Plain-text article copied to the clipboard.')
      }
    } catch (reason) {
      const detail = reason instanceof Error ? reason.message : String(reason)
      setCopyMessage(`Could not copy the article. ${detail}`)
    } finally {
      setCopyBusy(false)
    }
  }

  let previewUrl = ''
  let previewError = publishingSettings.error
  if (selectedDraft && !previewError) {
    try {
      previewUrl = buildPreviewUrl(publishingSettings.settings, selectedDraft)
    } catch (reason) {
      previewError = reason instanceof Error ? reason.message : String(reason)
    }
  }

  return (
    <div className="demo-page">
      <div className="page-intro">
        <p className="eyebrow">DEMO SCREEN · 03</p>
        <h1>Read it. Question it. Make it yours.</h1>
        <p className="intro-copy">Inspect and edit a draft, check its search preview, then save it locally before deciding what happens next.</p>
      </div>
      {error && <p className="error-banner" role="alert">{error}</p>}
      <div className="review-layout">
        <aside className="draft-sidebar">
          <div className="sidebar-heading"><h2>Draft batch</h2><span>{drafts.length} drafts</span></div>
          {drafts.map((draft) => (
            <button
              className={`draft-picker${selectedDraft?.id === draft.id ? ' selected' : ''}`}
              key={draft.id}
              onClick={() => selectDraft(draft)}
              type="button"
            >
              <span className="draft-category">{categoryLabel(draft.category)}</span>
              <strong>{draft.title}</strong>
              <span className={`status-pill status-${draft.status}`}>{draft.status.replace('-', ' ')}</span>
            </button>
          ))}
        </aside>

        {selectedDraft ? (
          <article className="review-card">
            <div className="review-heading">
              <div>
                <p className="eyebrow">{categoryLabel(selectedDraft.category)}</p>
                <h2>{selectedDraft.title}</h2>
              </div>
              <span className={`status-pill status-${selectedDraft.status}`}>{selectedDraft.status.replace('-', ' ')}</span>
            </div>
            <section className="draft-metadata-editor" aria-label="Editable article details">
              <label className="metadata-field">
                <span>Article title</span>
                <input onChange={(event) => changeWorkingDraft({ title: event.target.value })} value={selectedDraft.title} />
              </label>
              <label className="metadata-field">
                <span>Summary</span>
                <textarea onChange={(event) => changeWorkingDraft({ summary: event.target.value })} rows={2} value={selectedDraft.summary} />
              </label>
              <div className="metadata-row">
                <label className="metadata-field">
                  <span>URL slug</span>
                  <input onChange={(event) => changeWorkingDraft({ slug: event.target.value })} value={selectedDraft.slug} />
                </label>
                <label className="metadata-field">
                  <span>Suggested tags <small>(comma separated)</small></span>
                  <input onChange={(event) => changeWorkingDraft({ tags: event.target.value.split(',') })} value={selectedDraft.tags.join(', ')} />
                </label>
              </div>
              <label className="metadata-field">
                <span>SEO page title</span>
                <input onChange={(event) => changeWorkingDraft({ seoTitle: event.target.value })} placeholder={selectedDraft.title} value={selectedDraft.seoTitle ?? ''} />
              </label>
              <label className="metadata-field">
                <span>Meta description</span>
                <textarea onChange={(event) => changeWorkingDraft({ metaDescription: event.target.value })} placeholder={selectedDraft.socialDescription} rows={2} value={selectedDraft.metaDescription ?? ''} />
              </label>
              <label className="metadata-field">
                <span>Social share description</span>
                <textarea onChange={(event) => changeWorkingDraft({ socialDescription: event.target.value })} rows={2} value={selectedDraft.socialDescription} />
              </label>
            </section>
            <div className="draft-context">
              <div><span>Audience</span><p>{selectedDraft.audience}</p></div>
              <div><span>Goal</span><p>{selectedDraft.goal}</p></div>
            </div>
            <section className="seo-preview-panel" aria-label="Search result preview">
              <div className="score-heading">
                <div><p className="eyebrow">SEARCH RESULT PREVIEW</p><h3>How this article may appear</h3></div>
                <Link to="/settings">Site settings</Link>
              </div>
              {previewError ? (
                <p className="error-banner" role="alert">{previewError} <Link to="/settings">Review site settings</Link>.</p>
              ) : (
                <div className="search-result-preview">
                  <p className="search-result-url">{previewUrl}</p>
                  <h4>{selectedDraft.seoTitle?.trim() || selectedDraft.title}</h4>
                  <p>{selectedDraft.metaDescription?.trim() || selectedDraft.socialDescription || selectedDraft.summary}</p>
                </div>
              )}
              <p className="translation-note">Preview only. No external URL is opened, checked, or published.</p>
            </section>
            <section className="score-panel" aria-label="Editorial fit score">
              <div className="score-heading">
                <div><p className="eyebrow">EDITORIAL FIT</p><h3>Signals to inspect</h3></div>
                <span>{selectedDraft.scoreOrigin === 'ollama' ? 'Ollama estimate · not a verdict' : 'Illustrative sample scores'}</span>
              </div>
              <div className="score-grid">
                <Score label="Useful" score={selectedDraft.score.usefulness} />
                <Score label="Distinct" score={selectedDraft.score.distinction} />
                <Score label="Voice fit" score={selectedDraft.score.voiceFit} />
                <Score label="Sources" score={selectedDraft.score.sourcing} />
              </div>
              <p className="score-footnote">{selectedDraft.scoreOrigin === 'ollama' ? `${selectedDraft.scoreRationale} Scores are model estimates, not verified evidence or audience predictions.` : 'Sample values—not model output or a prediction of audience response.'}</p>
            </section>
            <div className="draft-extras">
              <div><span>Featured image idea</span><p>{selectedDraft.featuredImage}</p></div>
              <div><span>Suggested tags</span><p>{selectedDraft.tags.join(' · ') || 'No tags suggested'}</p></div>
              <div>
                <span>Claims to verify</span>
                <ul>
                  {(selectedDraft.claimsToVerify ?? []).map((claim) => <li key={claim}>{claim}</li>)}
                  {(selectedDraft.claimsToVerify ?? []).length === 0 && <li>No specific claims flagged; still review factual statements.</li>}
                </ul>
              </div>
              <div><span>Research notes</span><ul>{(selectedDraft.researchNotes ?? []).map((note) => <li key={note}>{note}</li>)}</ul></div>
            </div>
            <section className="translation-panel" aria-label="Translation preview">
              <div className="translation-heading">
                <div><p className="eyebrow">TRANSLATION PREVIEW</p><h3>Compare the original with a translation</h3></div>
                <span>{ollamaSettings.settings.translationModel} · local only</span>
              </div>
              <div className="translation-controls">
                <label className="translation-language">
                  <span>Translate to</span>
                  <input onChange={(event) => setTargetLanguage(event.target.value)} value={targetLanguage} />
                </label>
                <button className="button button-quiet" disabled={translationBusy} onClick={() => void translateSelectedDraft()} type="button">
                  {translationBusy ? 'Translating…' : `Translate with ${ollamaSettings.settings.translationModel}`}
                </button>
              </div>
              <p className="translation-note">Preview only; it is not saved. Review meaning, names, and factual claims before using a translation. Requires Ollama and the local translation model.</p>
              <p className="translation-note">Choose the model in <Link to="/settings">Settings</Link>.</p>
              {translationError && <p className="error-banner" role="alert">{translationError}</p>}
              {translation && (
                <div className="translation-columns" aria-live="polite">
                  <section className="translation-column" aria-label="English source">
                    <p className="eyebrow">ENGLISH SOURCE</p>
                    <h4>{translation.source.title}</h4>
                    <p className="translation-summary">{translation.source.summary}</p>
                    {translation.source.blocks.map((block, index) => (
                      block.type === 'heading'
                        ? <h5 key={`${index}-${block.text}`}>{block.text}</h5>
                        : <p key={`${index}-${block.text}`}>{block.text}</p>
                    ))}
                  </section>
                  <section className="translation-column" aria-label={`${translation.targetLanguage} translation`}>
                    <p className="eyebrow">{translation.targetLanguage.toUpperCase()} TRANSLATION</p>
                    <h4>{translation.translated.title}</h4>
                    <p className="translation-summary">{translation.translated.summary}</p>
                    {translation.translated.blocks.map((block, index) => (
                      block.type === 'heading'
                        ? <h5 key={`${index}-${block.text}`}>{block.text}</h5>
                        : <p key={`${index}-${block.text}`}>{block.text}</p>
                    ))}
                  </section>
                </div>
              )}
            </section>
            <DraftEditor
              key={selectedDraft.id}
              draft={selectedDraft}
              onChange={(body) => changeWorkingDraft({ body })}
            />
            <div className="review-actions">
              <span className="status-message" role="status">{hasUnsavedChanges ? 'Unsaved changes' : message}</span>
              <div className="button-row">
                <button className="button button-quiet" onClick={() => { setCopyMessage(''); setShowArticlePreview(true) }} type="button">View as HTML</button>
                <button className="button button-quiet" onClick={() => void updateDraft({ status: 'declined' })} type="button">Decline</button>
                <button className="button button-quiet" disabled={!hasUnsavedChanges} onClick={() => void updateDraft()} type="button">Save changes</button>
                <button className="button button-primary" onClick={() => void updateDraft({ status: 'approved' })} type="button">Approve for schedule</button>
              </div>
            </div>
          </article>
        ) : <div className="empty-panel">{message || 'No drafts are available yet.'}</div>}
      </div>
      {showArticlePreview && selectedDraft && (
        <div className="article-preview-overlay">
          <section aria-labelledby="article-preview-title" aria-modal="true" className="article-preview-dialog" role="dialog">
            <div className="article-preview-actions">
              <p className="eyebrow">RENDERED ARTICLE · HTML PREVIEW</p>
              <div className="button-row">
                <button className="button button-quiet" disabled={copyBusy} onClick={() => void copyArticle()} type="button">
                  {copyBusy ? 'Copying…' : 'Copy article'}
                </button>
                <button className="button button-primary" onClick={() => window.print()} type="button">Print / Save as PDF</button>
                <button autoFocus className="button button-quiet" onClick={() => setShowArticlePreview(false)} type="button">Close preview</button>
              </div>
            </div>
            {copyMessage && <p className="article-preview-copy-status" role="status">{copyMessage}</p>}
            <article className="article-preview-sheet">
              <p className="eyebrow">{categoryLabel(selectedDraft.category)}</p>
              <h1 id="article-preview-title">{selectedDraft.title}</h1>
              <p className="article-preview-summary">{selectedDraft.summary}</p>
              <ArticlePreviewContent draft={selectedDraft} />
            </article>
            <p className="article-preview-print-note">To create a PDF, choose “Save as PDF” in your browser’s print dialog.</p>
          </section>
        </div>
      )}
    </div>
  )
}
