import type { EditorialDraft } from './data'
import { assertMaxLength, INPUT_LIMITS } from './limits'

export interface PublishingSettings {
  domain: string
  urlPattern: string
}

export const DEFAULT_PUBLISHING_SETTINGS: PublishingSettings = {
  domain: 'https://example.com',
  urlPattern: '/{slug}',
}

const PUBLISHING_SETTINGS_KEY = 'editorial-planner.publishing.v1'

export function normalizeSiteDomain(value: string): string {
  assertMaxLength(value, INPUT_LIMITS.siteDomain, 'Site URL')
  let url: URL
  try {
    url = new URL(value.trim())
  } catch {
    throw new Error('Enter a full site URL, such as https://example.com.')
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw new Error('Use an http or https site URL without credentials.')
  }
  if (url.pathname !== '/' || url.search || url.hash) {
    throw new Error('Enter only the site domain. Add paths in the URL pattern.')
  }
  return url.origin
}

export function normalizeUrlPattern(value: string): string {
  const pattern = value.trim()
  assertMaxLength(pattern, INPUT_LIMITS.urlPattern, 'URL pattern')
  if (!pattern.startsWith('/') || pattern.startsWith('//')) {
    throw new Error('The URL pattern must start with a single slash.')
  }
  if (/[?#\\]/.test(pattern) || pattern.split('/').some((part) => part === '.' || part === '..')) {
    throw new Error('The URL pattern cannot contain queries, fragments, backslashes, or dot segments.')
  }
  const tokens: string[] = pattern.match(/\{[^}]+\}/g) ?? []
  if (!tokens.includes('{slug}')) throw new Error('The URL pattern must include the {slug} token.')
  if (tokens.some((token) => token !== '{slug}' && token !== '{category}')) {
    throw new Error('Supported URL pattern tokens are {slug} and {category}.')
  }
  return pattern
}

export function loadPublishingSettings(): { settings: PublishingSettings; error: string } {
  try {
    const saved = localStorage.getItem(PUBLISHING_SETTINGS_KEY)
    if (!saved) return { settings: DEFAULT_PUBLISHING_SETTINGS, error: '' }
    const parsed: unknown = JSON.parse(saved)
    if (!parsed || typeof parsed !== 'object') throw new Error('Invalid settings object.')
    const stored = parsed as { domain?: unknown; urlPattern?: unknown }
    if (typeof stored.domain !== 'string' || typeof stored.urlPattern !== 'string') {
      throw new Error('Incomplete publishing settings.')
    }
    return {
      settings: {
        domain: normalizeSiteDomain(stored.domain),
        urlPattern: normalizeUrlPattern(stored.urlPattern),
      },
      error: '',
    }
  } catch {
    return {
      settings: DEFAULT_PUBLISHING_SETTINGS,
      error: 'Saved publishing settings could not be read. Review the site domain and URL pattern, then save them again.',
    }
  }
}

export function savePublishingSettings(settings: PublishingSettings): PublishingSettings {
  const normalized = {
    domain: normalizeSiteDomain(settings.domain),
    urlPattern: normalizeUrlPattern(settings.urlPattern),
  }
  localStorage.setItem(PUBLISHING_SETTINGS_KEY, JSON.stringify(normalized))
  return normalized
}

export function buildPreviewUrl(
  settings: PublishingSettings,
  draft: Pick<EditorialDraft, 'slug' | 'category'>,
): string {
  const domain = normalizeSiteDomain(settings.domain)
  const pattern = normalizeUrlPattern(settings.urlPattern)
  const path = pattern
    .replaceAll('{slug}', encodeURIComponent(draft.slug))
    .replaceAll('{category}', encodeURIComponent(draft.category))
  return new URL(path, domain).toString()
}
