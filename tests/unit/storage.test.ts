import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { demoDrafts } from '../../src/data'
import { getDrafts, saveDraft } from '../../src/storage'

describe('draft storage', () => {
  beforeAll(async () => {
    // Seed a real version-1 database before the app opens its current schema.
    const oldDatabase = new Dexie('editorial-planner')
    oldDatabase.version(1).stores({ drafts: 'id, category, status, updatedAt' })
    await oldDatabase.open()
    const { slug, socialDescription, seoTitle, metaDescription, ...oldDraft } = demoDrafts[0]
    void [slug, socialDescription, seoTitle, metaDescription]
    await oldDatabase.table('drafts').add({ ...oldDraft, updatedAt: '2020-01-01T00:00:00.000Z' })
    oldDatabase.close()
  })

  afterAll(async () => {
    await Dexie.delete('editorial-planner')
  })

  it('migrates older drafts and preserves changes when reloaded', async () => {
    const [draft] = await getDrafts()
    expect(draft.title).toBe(demoDrafts[0].title)
    expect(draft.slug).toBe(draft.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''))
    expect(draft.seoTitle).toBe(draft.title)
    expect(draft.metaDescription).toBe(draft.summary)

    await saveDraft({ ...draft, title: 'Saved draft', body: `<p>${'a'.repeat(2000)}</p>` })
    const [saved] = await getDrafts()
    expect(saved.title).toBe('Saved draft')
    expect(saved.body).toBe(`<p>${'a'.repeat(2000)}</p>`)
  })

  it('rejects oversized content without overwriting the saved draft', async () => {
    const [saved] = await getDrafts()
    await expect(saveDraft({ ...saved, body: `<p>${'a'.repeat(2001)}</p>` }))
      .rejects.toThrow('Article body cannot exceed 2000 characters.')
    expect((await getDrafts())[0].body).toBe(saved.body)
  })
})
