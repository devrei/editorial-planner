import { useEffect, useRef, useState } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { Link, useBlocker } from 'react-router-dom'
import { categoryLabel, type EditorialDraft } from '../data'
import { newDesktopDraft, renderMarkdown } from '../desktop'
import {
  DEFAULT_TRANSLATION_LANGUAGE,
  loadOllamaSettings,
  translateArticleForPreview,
  type ArticleTranslation,
} from '../ollama'
import { buildPreviewUrl, loadPublishingSettings } from '../publishing'
import { getDrafts, saveDraft } from '../storage'
import { useTranslation } from '../localization'
import { ToolHeader } from './ToolHeader'
import { countArticleBodyCharacters, INPUT_LIMITS } from '../limits'

function getSafeArticleContent(bodyHtml: string): { html: string; text: string } {
  // Keep only editor-supported markup and safe link protocols before copying HTML.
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
  onLimitExceeded,
  onLengthChange,
}: {
  draft: EditorialDraft
  onChange: (body: string) => void
  onLimitExceeded: () => void
  onLengthChange: (length: number) => void
}) {
  const { t } = useTranslation()
  const editor = useEditor({
    extensions: [StarterKit],
    content: draft.body,
    editorProps: {
      attributes: {
        role: 'textbox',
        'aria-label': t('Article body'),
        'aria-multiline': 'true',
      },
      handleTextInput(view, from, to, text) {
        const replacedLength = view.state.doc.textBetween(from, to).length
        if (view.state.doc.textContent.length - replacedLength + text.length <= INPUT_LIMITS.articleBody) {
          return false
        }
        onLimitExceeded()
        return true
      },
      handlePaste(view, _event, slice) {
        const { from, to } = view.state.selection
        const replacedLength = view.state.doc.textBetween(from, to).length
        const pastedLength = slice.content.textBetween(0, slice.content.size).length
        if (view.state.doc.textContent.length - replacedLength + pastedLength <= INPUT_LIMITS.articleBody) {
          return false
        }
        onLimitExceeded()
        return true
      },
      handleDrop(view, event, slice, moved) {
        if (moved) return false
        const droppedLength = slice.content.textBetween(0, slice.content.size).length
        if (view.state.doc.textContent.length + droppedLength <= INPUT_LIMITS.articleBody) {
          return false
        }
        event.preventDefault()
        onLimitExceeded()
        return true
      },
    },
    onCreate: ({ editor: currentEditor }) => {
      onLengthChange(currentEditor.state.doc.textContent.length)
    },
    onUpdate: ({ editor: currentEditor }) => {
      onChange(currentEditor.getHTML())
      onLengthChange(currentEditor.state.doc.textContent.length)
    },
  })

  if (!editor) return <div className="editor-loading">{t('Opening article editor…')}</div>

  return (
    <div className="draft-editor">
      <div className="editor-toolbar" aria-label={t('Text formatting')}>
        <button aria-label={t('Bold')} aria-pressed={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()} type="button"><strong>B</strong></button>
        <button aria-label={t('Italic')} aria-pressed={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()} type="button"><em>I</em></button>
        <button aria-label={t('Heading 2')} aria-pressed={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} type="button">H2</button>
        <button aria-label={t('Bullet list')} aria-pressed={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()} type="button">• {t('List')}</button>
      </div>
      <EditorContent className="rich-editor" editor={editor} />
    </div>
  )
}

function ArticlePreviewContent({ draft }: { draft: EditorialDraft }) {
  const { t } = useTranslation()
  const editor = useEditor({
    extensions: [StarterKit],
    content: draft.body,
    editable: false,
    editorProps: {
      attributes: {
        role: 'document',
        'aria-label': t('Rendered article body'),
      },
    },
  })

  if (draft.desktop) return <div className="article-preview-body" dangerouslySetInnerHTML={{ __html: renderMarkdown(draft.desktop.markdown) }} />
  if (!editor) return <div className="editor-loading">{t('Preparing article preview…')}</div>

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
  const { t } = useTranslation()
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
  const [bodyCharacterCount, setBodyCharacterCount] = useState(0)
  const [bodyLimitMessage, setBodyLimitMessage] = useState(false)
  const [message, setMessage] = useState(t('Loading your local drafts…'))
  const [draftLoadError, setDraftLoadError] = useState('')
  const [error, setError] = useState('')
  const [newTitle, setNewTitle] = useState('')
  const [creating, setCreating] = useState(false)
  const [reloading, setReloading] = useState(false)
  const [ollamaSettings] = useState(loadOllamaSettings)
  const [publishingSettings] = useState(loadPublishingSettings)
  const translationAbortRef = useRef<AbortController | null>(null)
  const selectedRecord = drafts.find((draft) => draft.id === selectedId) ?? drafts[0]
  const selectedDraft = workingDraft?.id === selectedRecord?.id ? workingDraft : selectedRecord
  const selectedTitle = selectedDraft?.title
  const hasUnsavedChanges = Boolean(
    selectedRecord && selectedDraft && JSON.stringify(selectedRecord) !== JSON.stringify(selectedDraft),
  )
  const blocker = useBlocker(Boolean(window.editorialDesktop && hasUnsavedChanges))

  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (window.confirm(t('Discard your unsaved changes and leave this page?'))) blocker.proceed()
    else blocker.reset()
  }, [blocker, t])

  useEffect(() => {
    if (!window.editorialDesktop || !hasUnsavedChanges) return
    function warnBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warnBeforeUnload)
    return () => window.removeEventListener('beforeunload', warnBeforeUnload)
  }, [hasUnsavedChanges])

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
        setDraftLoadError(detail)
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
    if (hasUnsavedChanges && !window.confirm(t('Discard your unsaved changes and open another draft?'))) return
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

  async function createDraft() {
    if (creating) return
    if (hasUnsavedChanges && !window.confirm(t('Discard your unsaved changes and create another draft?'))) return
    setCreating(true)
    setError('')
    try {
      const saved = await saveDraft(newDesktopDraft(newTitle))
      setDrafts((current) => [...current, saved])
      setSelectedId(saved.id)
      setWorkingDraft(saved)
      setNewTitle('')
      setMessage(t('Article created in your folder.'))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setCreating(false)
    }
  }

  async function reloadDrafts() {
    if (reloading) return
    if (hasUnsavedChanges && !window.confirm(t('Discard your unsaved changes and reload the articles folder?'))) return
    setReloading(true)
    try {
      const items = await getDrafts()
      const selected = items.find((item) => item.id === selectedId) ?? items[0] ?? null
      translationAbortRef.current?.abort()
      setTranslation(null)
      setTranslationError('')
      setDrafts(items)
      setSelectedId(selected?.id ?? '')
      setWorkingDraft(selected)
      setDraftLoadError('')
      setError('')
      setMessage(t('Articles reloaded from your folder.'))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setReloading(false)
    }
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
      setError(t('Add an article title before saving.'))
      return
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      setError(t('Use a lowercase URL slug with words separated by hyphens.'))
      return
    }
    if (!metaDescription && !updated.desktop) {
      setError(t('Add a meta description or social share description before saving.'))
      return
    }
    if (!updated.desktop && countArticleBodyCharacters(updated.body) > INPUT_LIMITS.articleBody) {
      setError(t('Article body exceeds the {count}-character limit.', { count: INPUT_LIMITS.articleBody }))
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
    if (
      normalized.title.length > INPUT_LIMITS.articleTitle
      || normalized.summary.length > INPUT_LIMITS.articleSummary
      || normalized.slug.length > INPUT_LIMITS.articleSlug
      || normalized.tags.join(', ').length > INPUT_LIMITS.articleTags
      || normalized.seoTitle.length > INPUT_LIMITS.seoTitle
      || normalized.metaDescription.length > INPUT_LIMITS.metaDescription
      || normalized.socialDescription.length > INPUT_LIMITS.socialDescription
    ) {
      setError(t('One or more article fields exceed their character limit.'))
      return
    }
    try {
      const saved = await saveDraft(normalized)
      setDrafts((current) => current.map((draft) => draft.id === normalized.id ? saved : draft))
      setWorkingDraft(saved)
      setMessage(t(updated.desktop ? 'Saved to your articles folder.' : 'Saved in this browser.'))
      setError('')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    }
  }

  async function copyArticle() {
    if (!selectedDraft) return
    setCopyBusy(true)
    setCopyMessage('')
    try {
      const clipboard = navigator.clipboard
      if (!clipboard) throw new Error(t('Clipboard access is unavailable in this browser context.'))
      const body = getSafeArticleContent(selectedDraft.body)
      const plainText = (selectedDraft.desktop ? [body.text.trim()] : [selectedDraft.title, selectedDraft.summary, body.text.trim()])
        .filter(Boolean)
        .join('\n\n')
      const html = selectedDraft.desktop
        ? `<article>${body.html}</article>`
        : `<article><h1>${escapeHtml(selectedDraft.title)}</h1><p>${escapeHtml(selectedDraft.summary)}</p>${body.html}</article>`
      if (clipboard.write && typeof ClipboardItem !== 'undefined') {
        await clipboard.write([new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([plainText], { type: 'text/plain' }),
        })])
        setCopyMessage(t('Formatted article copied to the clipboard.'))
      } else {
        await clipboard.writeText(plainText)
        setCopyMessage(t('Plain-text article copied to the clipboard.'))
      }
    } catch (reason) {
      const detail = reason instanceof Error ? reason.message : String(reason)
      setCopyMessage(t('Could not copy the article. {detail}', { detail: t(detail) }))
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
      <ToolHeader title={t('Review drafts')} copy={t('Inspect and edit a draft, check its search preview, then save it locally before deciding what happens next.')} />
      {error && <p className="error-banner" role="alert">{t(error)}</p>}
      {draftLoadError && <p className="error-banner" role="alert">{window.editorialDesktop ? `Could not open the articles folder. ${draftLoadError}` : t('Could not open the local draft library. Check that this browser allows site storage. {detail}', { detail: draftLoadError })}</p>}
      <div className="review-layout">
        <aside className="draft-sidebar">
          <div className="sidebar-heading"><h2>{t('Draft batch')}</h2><span>{t('{count} drafts', { count: drafts.length })}</span></div>
          {window.editorialDesktop && (
            <form onSubmit={(event) => { event.preventDefault(); void createDraft() }}>
              <label className="metadata-field">
                <span>{t('New article title')}</span>
                <input maxLength={INPUT_LIMITS.articleTitle} onChange={(event) => setNewTitle(event.target.value)} value={newTitle} />
              </label>
              <button className="button button-quiet" disabled={creating || !newTitle.trim()} type="submit">{t('Create article')}</button>
              <button className="button button-quiet" disabled={reloading} onClick={() => void reloadDrafts()} type="button">{t('Reload articles')}</button>
            </form>
          )}
          {drafts.map((draft) => (
            <button
              className={`draft-picker${selectedDraft?.id === draft.id ? ' selected' : ''}`}
              key={draft.id}
              onClick={() => selectDraft(draft)}
              type="button"
            >
              <span className="draft-category">{t(categoryLabel(draft.category))}</span>
              <strong>{draft.title}</strong>
              <span className={`status-pill status-${draft.status}`}>{t(draft.status.replace('-', ' '))}</span>
            </button>
          ))}
        </aside>

        {selectedDraft ? (
          <article className="review-card">
            <div className="review-heading">
              <div>
                <p className="eyebrow">{t(categoryLabel(selectedDraft.category))}</p>
                <h2>{selectedDraft.title}</h2>
              </div>
              <span className={`status-pill status-${selectedDraft.status}`}>{t(selectedDraft.status.replace('-', ' '))}</span>
            </div>
            <section className="draft-metadata-editor" aria-label={t('Editable article details')}>
              <label className="metadata-field">
                <span>{t('Article title')}</span>
                <input maxLength={INPUT_LIMITS.articleTitle} onChange={(event) => changeWorkingDraft({ title: event.target.value })} value={selectedDraft.title} />
              </label>
              <label className="metadata-field">
                <span>{t('Summary')}</span>
                <textarea maxLength={INPUT_LIMITS.articleSummary} onChange={(event) => changeWorkingDraft({ summary: event.target.value })} rows={2} value={selectedDraft.summary} />
              </label>
              <div className="metadata-row">
                <label className="metadata-field">
                  <span>{t('URL slug')}</span>
                  <input maxLength={INPUT_LIMITS.articleSlug} onChange={(event) => changeWorkingDraft({ slug: event.target.value })} value={selectedDraft.slug} />
                </label>
                <label className="metadata-field">
                  <span>{t('Suggested tags')} <small>{t('(comma separated)')}</small></span>
                  <input maxLength={INPUT_LIMITS.articleTags} onChange={(event) => changeWorkingDraft({ tags: event.target.value.split(',') })} value={selectedDraft.tags.join(', ')} />
                </label>
              </div>
              <label className="metadata-field">
                <span>{t('SEO page title')}</span>
                <input maxLength={INPUT_LIMITS.seoTitle} onChange={(event) => changeWorkingDraft({ seoTitle: event.target.value })} placeholder={selectedDraft.title} value={selectedDraft.seoTitle ?? ''} />
              </label>
              <label className="metadata-field">
                <span>{t('Meta description')}</span>
                <textarea maxLength={INPUT_LIMITS.metaDescription} onChange={(event) => changeWorkingDraft({ metaDescription: event.target.value })} placeholder={selectedDraft.socialDescription} rows={2} value={selectedDraft.metaDescription ?? ''} />
              </label>
              <label className="metadata-field">
                <span>{t('Social share description')}</span>
                <textarea maxLength={INPUT_LIMITS.socialDescription} onChange={(event) => changeWorkingDraft({ socialDescription: event.target.value })} rows={2} value={selectedDraft.socialDescription} />
              </label>
            </section>
            <div className="draft-context">
              <div><span>{t('Audience')}</span><p>{selectedDraft.audience}</p></div>
              <div><span>{t('Goal')}</span><p>{selectedDraft.goal}</p></div>
            </div>
            <section className="seo-preview-panel" aria-label={t('Search result preview')}>
              <div className="score-heading">
                <div><p className="eyebrow">{t('SEARCH RESULT PREVIEW')}</p><h3>{t('How this article may appear')}</h3></div>
                <Link to="/app/settings">{t('Site settings')}</Link>
              </div>
              {previewError ? (
                <p className="error-banner" role="alert">{t(previewError)} <Link to="/app/settings">{t('Review site settings')}</Link>.</p>
              ) : (
                <div className="search-result-preview">
                  <p className="search-result-url">{previewUrl}</p>
                  <h4>{selectedDraft.seoTitle?.trim() || selectedDraft.title}</h4>
                  <p>{selectedDraft.metaDescription?.trim() || selectedDraft.socialDescription || selectedDraft.summary}</p>
                </div>
              )}
              <p className="translation-note">{t('Preview only. No external URL is opened, checked, or published.')}</p>
            </section>
            {selectedDraft.scoreOrigin !== 'none' && <section className="score-panel" aria-label={t('Editorial fit score')}>
              <div className="score-heading">
                <div><p className="eyebrow">{t('EDITORIAL FIT')}</p><h3>{t('Signals to inspect')}</h3></div>
                <span>{t(selectedDraft.scoreOrigin === 'ollama' ? 'Ollama estimate · not a verdict' : 'Illustrative sample scores')}</span>
              </div>
              <div className="score-grid">
                <Score label={t('Useful')} score={selectedDraft.score.usefulness} />
                <Score label={t('Distinct')} score={selectedDraft.score.distinction} />
                <Score label={t('Voice fit')} score={selectedDraft.score.voiceFit} />
                <Score label={t('Sources')} score={selectedDraft.score.sourcing} />
              </div>
              <p className="score-footnote">{selectedDraft.scoreOrigin === 'ollama' ? `${selectedDraft.scoreRationale} ${t('Scores are model estimates, not verified evidence or audience predictions.')}` : t('Sample values—not model output or a prediction of audience response.')}</p>
            </section>}
            <div className="draft-extras">
              <div><span>{t('Featured image idea')}</span><p>{selectedDraft.featuredImage}</p></div>
              <div><span>{t('Suggested tags')}</span><p>{selectedDraft.tags.join(' · ') || t('No tags suggested')}</p></div>
              <div>
                <span>{t('Claims to verify')}</span>
                <ul>
                  {(selectedDraft.claimsToVerify ?? []).map((claim) => <li key={claim}>{claim}</li>)}
                  {(selectedDraft.claimsToVerify ?? []).length === 0 && <li>{t('No specific claims flagged; still review factual statements.')}</li>}
                </ul>
              </div>
              <div><span>{t('Research notes')}</span><ul>{(selectedDraft.researchNotes ?? []).map((note) => <li key={note}>{note}</li>)}</ul></div>
            </div>
            <section className="translation-panel" aria-label={t('Translation preview')}>
              <div className="translation-heading">
                <div><p className="eyebrow">{t('TRANSLATION PREVIEW')}</p><h3>{t('Compare the original with a translation')}</h3></div>
                <span>{ollamaSettings.settings.translationModel} · {t('local only')}</span>
              </div>
              <div className="translation-controls">
                <label className="translation-language">
                  <span>{t('Translate to')}</span>
                  <input maxLength={INPUT_LIMITS.translationLanguage} onChange={(event) => setTargetLanguage(event.target.value)} value={targetLanguage} />
                </label>
                <button className="button button-quiet" disabled={translationBusy} onClick={() => void translateSelectedDraft()} type="button">
                  {translationBusy ? t('Translating…') : t('Translate with {model}', { model: ollamaSettings.settings.translationModel })}
                </button>
              </div>
              <p className="translation-note">{t('Preview only; it is not saved. Review meaning, names, and factual claims before using a translation. Requires Ollama and the local translation model.')}</p>
              <p className="translation-note">{t('Choose the model in')} <Link to="/app/settings">{t('Settings')}</Link>.</p>
              {translationError && <p className="error-banner" role="alert">{t(translationError)}</p>}
              {translation && (
                <div className="translation-columns" aria-live="polite">
                  <section className="translation-column" aria-label={t('English source')}>
                    <p className="eyebrow">{t('ENGLISH SOURCE')}</p>
                    <h4>{translation.source.title}</h4>
                    <p className="translation-summary">{translation.source.summary}</p>
                    {translation.source.blocks.map((block, index) => (
                      block.type === 'heading'
                        ? <h5 key={`${index}-${block.text}`}>{block.text}</h5>
                        : <p key={`${index}-${block.text}`}>{block.text}</p>
                    ))}
                  </section>
                  <section className="translation-column" aria-label={t('{language} translation', { language: translation.targetLanguage })}>
                    <p className="eyebrow">{t('{language} translation', { language: translation.targetLanguage.toUpperCase() })}</p>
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
            {selectedDraft.desktop ? (
              <label className="metadata-field">
                <span>{t('Markdown article')} · {selectedDraft.desktop.name}</span>
                <textarea
                  aria-label={t('Markdown article')}
                  className="desktop-markdown-editor"
                  onChange={(event) => changeWorkingDraft({
                    body: renderMarkdown(event.target.value),
                    desktop: { ...selectedDraft.desktop!, markdown: event.target.value },
                  })}
                  rows={24}
                  spellCheck
                  value={selectedDraft.desktop.markdown}
                />
              </label>
            ) : <><DraftEditor
              key={selectedDraft.id}
              draft={selectedDraft}
              onChange={(body) => changeWorkingDraft({ body })}
              onLimitExceeded={() => setBodyLimitMessage(true)}
              onLengthChange={(length) => {
                setBodyCharacterCount(length)
                if (length <= INPUT_LIMITS.articleBody) setBodyLimitMessage(false)
              }}
            />
            <p className="article-character-count" aria-live="polite">
              {t('Article body: {count} / {max} characters', { count: bodyCharacterCount, max: INPUT_LIMITS.articleBody })}
            </p>
            {bodyCharacterCount > INPUT_LIMITS.articleBody
              ? <p className="error-banner" role="alert">{t('Article body exceeds the {count}-character limit.', { count: INPUT_LIMITS.articleBody })}</p>
              : bodyLimitMessage && <p className="error-banner" role="alert">{t('Article body is limited to {count} characters; extra input was not added.', { count: INPUT_LIMITS.articleBody })}</p>}
            </>}
            <div className="review-actions">
              <span className="status-message" role="status">{hasUnsavedChanges ? t('Unsaved changes') : t(message)}</span>
              <div className="button-row">
                <button className="button button-quiet" onClick={() => { setCopyMessage(''); setShowArticlePreview(true) }} type="button">{t('View as HTML')}</button>
                <button className="button button-quiet" onClick={() => void updateDraft({ status: 'declined' })} type="button">{t('Decline')}</button>
                <button className="button button-quiet" disabled={!hasUnsavedChanges} onClick={() => void updateDraft()} type="button">{t('Save changes')}</button>
                <button className="button button-primary" onClick={() => void updateDraft({ status: 'approved' })} type="button">{t('Approve for schedule')}</button>
              </div>
            </div>
          </article>
        ) : <div className="empty-panel">{message || 'No drafts are available yet.'}</div>}
      </div>
      {showArticlePreview && selectedDraft && (
        <div className="article-preview-overlay">
          <section aria-label={selectedDraft.desktop ? selectedDraft.title : undefined} aria-labelledby={selectedDraft.desktop ? undefined : 'article-preview-title'} aria-modal="true" className="article-preview-dialog" role="dialog">
            <div className="article-preview-actions">
              <p className="eyebrow">{t('RENDERED ARTICLE · HTML PREVIEW')}</p>
              <div className="button-row">
                <button className="button button-quiet" disabled={copyBusy} onClick={() => void copyArticle()} type="button">
                  {copyBusy ? t('Copying…') : t('Copy article')}
                </button>
                <button className="button button-primary" onClick={() => window.print()} type="button">{t('Print / Save as PDF')}</button>
                <button autoFocus className="button button-quiet" onClick={() => setShowArticlePreview(false)} type="button">{t('Close preview')}</button>
              </div>
            </div>
            {copyMessage && <p className="article-preview-copy-status" role="status">{t(copyMessage)}</p>}
            <article className="article-preview-sheet">
              {!selectedDraft.desktop && <>
                <p className="eyebrow">{categoryLabel(selectedDraft.category)}</p>
                <h1 id="article-preview-title">{selectedDraft.title}</h1>
                <p className="article-preview-summary">{selectedDraft.summary}</p>
              </>}
              <ArticlePreviewContent draft={selectedDraft} />
            </article>
            <p className="article-preview-print-note">{t('To create a PDF, choose “Save as PDF” in your browser’s print dialog.')}</p>
          </section>
        </div>
      )}
    </div>
  )
}
