import { describe, expect, it, vi } from 'vitest'
import { defaultProfile } from '../../src/brand'
import { generateArticleDraft, listOllamaModels, translateArticleForPreview } from '../../src/ollama'

const generationInput = {
  baseUrl: 'http://localhost:11434',
  model: 'test-model',
  category: 'furniture' as const,
  brand: defaultProfile,
  excludedTitles: [],
  signal: new AbortController().signal,
}

const generatedDraft = {
  title: 'A practical draft',
  slug: 'a-practical-draft',
  summary: 'A summary',
  socialDescription: 'A description',
  audience: 'Readers',
  goal: 'Help readers',
  opening: 'Text with <tags> & punctuation.',
  sections: [
    { heading: 'First', paragraphs: ['A paragraph.'] },
    { heading: 'Second', paragraphs: ['Another paragraph.'] },
  ],
  ending: 'A conclusion.',
  tags: ['writing'],
  featuredImage: 'A desk',
  researchNotes: [],
  claimsToVerify: [],
  score: { usefulness: 80, distinction: 70, voiceFit: 90, sourcing: 50 },
  scoreRationale: 'Review the claims.',
}

describe('Ollama response handling', () => {
  it('reports connection failures and HTTP errors', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('network failed')))
    await expect(listOllamaModels(generationInput.baseUrl)).rejects.toThrow('Could not reach Ollama')

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: 'model missing' }), { status: 404 }),
    ))
    await expect(generateArticleDraft(generationInput)).rejects.toThrow('Ollama returned 404: model missing')
  })

  it('rejects invalid JSON and incomplete model output', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      Response.json({ message: { content: 'not JSON' } }),
    ))
    await expect(generateArticleDraft(generationInput)).rejects.toThrow('not valid JSON')

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      Response.json({ message: { content: JSON.stringify({ title: 'Incomplete' }) } }),
    ))
    await expect(generateArticleDraft(generationInput)).rejects.toThrow('incomplete draft')
  })

  it('creates an editable draft with escaped model content', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      Response.json({ message: { content: JSON.stringify(generatedDraft) } }),
    ))
    const draft = await generateArticleDraft(generationInput)
    expect(draft.status).toBe('needs-review')
    expect(draft.body).toContain('Text with &lt;tags&gt; &amp; punctuation.')
    expect(draft.title).toBe('A practical draft')
  })

  it('rejects model-generated article bodies beyond the limit', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      Response.json({ message: { content: JSON.stringify({ ...generatedDraft, opening: 'a'.repeat(2001) }) } }),
    ))
    await expect(generateArticleDraft(generationInput)).rejects.toThrow('exceeds the 2,000-character limit')
  })

  it('rejects translation output that omits article blocks', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      Response.json({ message: { content: JSON.stringify({ title: 'Título', summary: 'Resumen', blocks: [] }) } }),
    ))
    await expect(translateArticleForPreview({
      baseUrl: generationInput.baseUrl,
      model: generationInput.model,
      targetLanguage: 'Spanish',
      draft: { title: 'Title', summary: 'Summary', body: '<p>Text</p>' },
      signal: generationInput.signal,
    })).rejects.toThrow('incomplete translation')
  })
})
