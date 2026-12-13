import MarkdownIt from 'markdown-it'
import TurndownService from 'turndown'
import { categories, type EditorialDraft } from './data'
import { INPUT_LIMITS } from './limits'

interface ArticleFile {
  name: string
  content: string
  metadata: unknown
  revision: string
  metadataRevision: string | null
}

interface ArticleSave {
  name: string
  content: string
  metadata: Omit<EditorialDraft, 'body' | 'desktop'>
  revision: string | null
  metadataRevision: string | null
}

interface DesktopBridge {
  getFolder(): Promise<string | null>
  chooseFolder(): Promise<string | null>
  listArticles(): Promise<ArticleFile[]>
  saveArticle(input: ArticleSave): Promise<ArticleFile>
  fetchOllama(id: string, url: string, method: string, body?: string): Promise<{ status: number; body: string }>
  cancelOllama(id: string): void
}

declare global {
  interface Window {
    editorialDesktop?: DesktopBridge
  }
}

const markdown = new MarkdownIt({ html: false })
const turndown = new TurndownService({ headingStyle: 'atx' })

export function renderMarkdown(value: string): string {
  return markdown.render(value)
}

function isMetadata(value: unknown): value is Omit<EditorialDraft, 'body' | 'desktop'> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const record = value as Record<string, unknown>
  const strings = ['id', 'title', 'slug', 'summary', 'socialDescription', 'audience', 'goal', 'featuredImage', 'scoreRationale']
  if (!strings.every((key) => typeof record[key] === 'string')) return false
  if (record.seoTitle !== undefined && typeof record.seoTitle !== 'string') return false
  if (record.metaDescription !== undefined && typeof record.metaDescription !== 'string') return false
  if (record.scheduledAt !== undefined && typeof record.scheduledAt !== 'string') return false
  if (![...categories.map((category) => category.id), 'uncategorized'].includes(String(record.category))) return false
  if (!['needs-review', 'approved', 'declined', 'scheduled', 'published'].includes(String(record.status))) return false
  if (!['sample', 'ollama', 'none'].includes(String(record.scoreOrigin))) return false
  if (!['tags', 'researchNotes', 'claimsToVerify'].every((key) => Array.isArray(record[key]) && record[key].every((item: unknown) => typeof item === 'string'))) return false
  if (!record.score || typeof record.score !== 'object' || Array.isArray(record.score)) return false
  const score = record.score as Record<string, unknown>
  return ['usefulness', 'distinction', 'voiceFit', 'sourcing'].every((key) => typeof score[key] === 'number' && Number.isFinite(score[key]))
}

function slugFor(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, INPUT_LIMITS.articleSlug).replace(/-+$/g, '') || 'article'
}

function defaultMetadata(name: string, content: string): Omit<EditorialDraft, 'body' | 'desktop'> {
  const title = (content.replace(/^\uFEFF/, '').match(/^#\s+(.+)$/m)?.[1]?.trim() || name.replace(/\.md$/i, '')).slice(0, INPUT_LIMITS.articleTitle)
  return {
    id: `file:${name}`,
    title,
    slug: slugFor(title),
    category: 'uncategorized',
    summary: '',
    socialDescription: '',
    seoTitle: '',
    metaDescription: '',
    audience: '',
    goal: '',
    featuredImage: '',
    tags: [],
    status: 'needs-review',
    scoreOrigin: 'none',
    researchNotes: [],
    claimsToVerify: [],
    scoreRationale: '',
    score: { usefulness: 0, distinction: 0, voiceFit: 0, sourcing: 0 },
  }
}

function fromFile(file: ArticleFile): EditorialDraft {
  if (file.metadata !== null && !isMetadata(file.metadata)) throw new Error(`Invalid planner metadata for "${file.name}".`)
  return {
    ...(file.metadata ?? defaultMetadata(file.name, file.content)),
    body: renderMarkdown(file.content),
    desktop: { name: file.name, revision: file.revision, metadataRevision: file.metadataRevision, markdown: file.content },
  }
}

export async function listDesktopDrafts(): Promise<EditorialDraft[]> {
  const bridge = window.editorialDesktop
  if (!bridge) throw new Error('Desktop storage is unavailable.')
  return (await bridge.listArticles()).map(fromFile)
}

export async function saveDesktopDraft(draft: EditorialDraft): Promise<EditorialDraft> {
  const bridge = window.editorialDesktop
  if (!bridge) throw new Error('Desktop storage is unavailable.')
  const { desktop, body, ...metadata } = draft
  const content = desktop?.markdown ?? `# ${draft.title}\n\n${turndown.turndown(body)}\n`
  const saved = await bridge.saveArticle({
    name: desktop?.name ?? `${slugFor(draft.slug || draft.title)}.md`,
    content,
    metadata,
    revision: desktop?.revision ?? null,
    metadataRevision: desktop?.metadataRevision ?? null,
  })
  return fromFile(saved)
}

export function newDesktopDraft(title: string): EditorialDraft {
  const cleanTitle = title.trim()
  if (!cleanTitle) throw new Error('Add an article title.')
  if (cleanTitle.length > INPUT_LIMITS.articleTitle) throw new Error('The article title is too long.')
  const slug = slugFor(cleanTitle)
  const content = `# ${cleanTitle}\n\n`
  return {
    ...defaultMetadata(`${slug}.md`, content),
    body: renderMarkdown(content),
    desktop: { name: `${slug}.md`, revision: null, metadataRevision: null, markdown: content },
  }
}

export async function ollamaFetch(url: string, init: RequestInit): Promise<Response> {
  const bridge = window.editorialDesktop
  if (!bridge) return fetch(url, init)
  const id = crypto.randomUUID()
  const signal = init.signal
  if (signal?.aborted) throw new DOMException('The operation was aborted.', 'AbortError')
  const cancel = () => bridge.cancelOllama(id)
  signal?.addEventListener('abort', cancel, { once: true })
  try {
    const body = typeof init.body === 'string' ? init.body : undefined
    const result = await bridge.fetchOllama(id, url, init.method ?? 'GET', body)
    if (signal?.aborted) throw new DOMException('The operation was aborted.', 'AbortError')
    return new Response(result.body || null, { status: result.status })
  } catch (error) {
    if (signal?.aborted) throw new DOMException('The operation was aborted.', 'AbortError')
    throw error
  } finally {
    signal?.removeEventListener('abort', cancel)
  }
}
