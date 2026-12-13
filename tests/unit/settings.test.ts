import { beforeEach, describe, expect, it } from 'vitest'
import { countArticleBodyCharacters } from '../../src/limits'
import { loadOllamaSettings, normalizeOllamaUrl, saveOllamaSettings } from '../../src/ollama'
import { buildPreviewUrl, normalizeSiteDomain, normalizeUrlPattern } from '../../src/publishing'

beforeEach(() => localStorage.clear())

describe('input and settings validation', () => {
  it('counts article text rather than markup or HTML entities', () => {
    expect(countArticleBodyCharacters('<p>A &amp; B</p><p>C</p>')).toBe(6)
  })

  it('accepts only local Ollama origins and reports invalid saved settings', () => {
    expect(normalizeOllamaUrl(' http://127.0.0.1:11434/ ')).toBe('http://127.0.0.1:11434')
    expect(() => normalizeOllamaUrl('http://example.com:11434')).toThrow('on this computer')
    expect(() => normalizeOllamaUrl('http://localhost:11434/api')).toThrow('without a path')
    const saved = saveOllamaSettings({ baseUrl: 'http://localhost:11434/', generationModel: ' model ', translationModel: ' translator ' })
    expect(loadOllamaSettings()).toEqual({ settings: saved, error: '' })
    expect(saved.generationModel).toBe('model')
    expect(() => saveOllamaSettings({ baseUrl: 'http://localhost:11434', generationModel: '', translationModel: 'test' }))
      .toThrow('both a generation model and a translation model')
    localStorage.setItem('editorial-planner.ollama.v1', '{')
    expect(loadOllamaSettings().error).toContain('invalid or unreadable')
  })

  it('validates preview URLs and encodes substitutions', () => {
    expect(() => normalizeSiteDomain('https://user:pass@example.com')).toThrow('without credentials')
    expect(() => normalizeUrlPattern('//elsewhere/{slug}')).toThrow('single slash')
    expect(() => normalizeUrlPattern('/posts/{category}')).toThrow('must include the {slug}')
    expect(() => normalizeUrlPattern('/../{slug}')).toThrow('dot segments')
    expect(buildPreviewUrl(
      { domain: 'https://example.com', urlPattern: '/{category}/{slug}' },
      { category: 'furniture', slug: 'hello world' },
    )).toBe('https://example.com/furniture/hello%20world')
  })
})
