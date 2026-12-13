import Dexie, { type Table } from 'dexie'
import { demoDrafts, type EditorialDraft } from './data'
import { assertMaxLength, countArticleBodyCharacters, INPUT_LIMITS } from './limits'
import { listDesktopDrafts, saveDesktopDraft } from './desktop'

interface StoredDraft extends EditorialDraft {
  updatedAt: string
}

class EditorialDatabase extends Dexie {
  drafts!: Table<StoredDraft, string>

  constructor() {
    super('editorial-planner')
    this.version(1).stores({
      drafts: 'id, category, status, updatedAt',
    })
    this.version(2).stores({
      drafts: 'id, category, status, updatedAt',
    }).upgrade(async (transaction) => {
      await transaction.table('drafts').toCollection().modify((draft: Partial<StoredDraft>) => {
        draft.slug ??= draft.title?.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') ?? 'untitled-draft'
        draft.socialDescription ??= draft.summary ?? ''
        draft.featuredImage ??= 'Add a useful featured-image concept.'
        draft.tags ??= []
        draft.scoreOrigin ??= 'sample'
        draft.researchNotes ??= []
        draft.claimsToVerify ??= []
        draft.scoreRationale ??= 'Review this draft and verify factual claims before approval.'
      })
    })
    this.version(3).stores({
      drafts: 'id, category, status, updatedAt',
    }).upgrade(async (transaction) => {
      await transaction.table('drafts').toCollection().modify((draft: Partial<StoredDraft>) => {
        draft.seoTitle ??= draft.title ?? ''
        draft.metaDescription ??= draft.socialDescription ?? draft.summary ?? ''
      })
    })
  }
}

const database = new EditorialDatabase()

export async function getDrafts(): Promise<StoredDraft[]> {
  if (window.editorialDesktop) {
    return (await listDesktopDrafts()).map((draft) => ({ ...draft, updatedAt: '' }))
  }
  return database.transaction('rw', database.drafts, async () => {
    const saved = await database.drafts.toArray()
    if (saved.length > 0) return saved

    const seeded = demoDrafts.map((draft) => ({
      ...draft,
      updatedAt: new Date().toISOString(),
    }))
    await database.drafts.bulkAdd(seeded)
    return seeded
  })
}

export async function saveDraft(draft: EditorialDraft): Promise<EditorialDraft> {
  if (window.editorialDesktop) return saveDesktopDraft(draft)
  const bodyLength = countArticleBodyCharacters(draft.body)
  if (bodyLength > INPUT_LIMITS.articleBody) {
    throw new Error(`Article body cannot exceed ${INPUT_LIMITS.articleBody} characters.`)
  }
  assertMaxLength(draft.title, INPUT_LIMITS.articleTitle, 'Article title')
  assertMaxLength(draft.summary, INPUT_LIMITS.articleSummary, 'Article summary')
  assertMaxLength(draft.slug, INPUT_LIMITS.articleSlug, 'Article slug')
  assertMaxLength(draft.tags.join(', '), INPUT_LIMITS.articleTags, 'Article tags')
  assertMaxLength(draft.seoTitle ?? draft.title, INPUT_LIMITS.seoTitle, 'SEO title')
  assertMaxLength(draft.metaDescription ?? draft.socialDescription, INPUT_LIMITS.metaDescription, 'Meta description')
  assertMaxLength(draft.socialDescription, INPUT_LIMITS.socialDescription, 'Social description')
  await database.drafts.put({
    ...draft,
    updatedAt: new Date().toISOString(),
  })
  return draft
}
