import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useTranslation } from './localization'

function setMeta(attribute: 'name' | 'property', key: string, value: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`)
  if (!element) {
    element = document.createElement('meta')
    element.setAttribute(attribute, key)
    document.head.append(element)
  }
  element.content = value
}

function setCanonical(url: string) {
  let element = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!element) {
    element = document.createElement('link')
    element.rel = 'canonical'
    document.head.append(element)
  }
  element.href = url
}

export function SeoMetadata() {
  const { pathname } = useLocation()
  const { localeTag, t } = useTranslation()

  useEffect(() => {
    const isWorkspace = pathname === '/app' || pathname.startsWith('/app/')
    const isNotFound = pathname !== '/' && pathname !== '/technology' && pathname !== '/faq' && !isWorkspace
    const title = pathname === '/'
      ? `Editorial Planner — ${t('Make room for the ideas worth finishing.')}`
      : pathname === '/technology'
        ? `${t('Technology')} | Editorial Planner`
        : pathname === '/faq'
          ? `${t('FAQ')} | Editorial Planner`
          : isWorkspace
            ? `${t('Open the planner')} | Editorial Planner`
            : `${t('This page isn’t in the planner.')} | Editorial Planner`
    const description = pathname === '/technology'
      ? t('A look at the application stack and the local AI engine behind this planner.')
      : pathname === '/faq'
        ? t('Quick answers about this local-first editorial planner.')
        : isNotFound
          ? t('Use the header to return to the overview or open a demo screen.')
          : t('Set a writing guide, generate a batch of original article drafts, and decide what deserves a place in your publishing queue. AI helps with the work. You stay in charge.')
    const siteUrl = new URL(import.meta.env.BASE_URL, window.location.href)
    siteUrl.hash = ''
    siteUrl.search = ''
    const imageUrl = new URL('social-preview.png', siteUrl).href
    const robots = isWorkspace || isNotFound ? 'noindex, nofollow' : 'index, follow, max-image-preview:large'

    document.title = title
    setMeta('name', 'description', description)
    setMeta('name', 'robots', robots)
    setMeta('property', 'og:title', title)
    setMeta('property', 'og:description', description)
    setMeta('property', 'og:url', siteUrl.href)
    setMeta('property', 'og:image', imageUrl)
    setMeta('property', 'og:locale', localeTag.replace('-', '_'))
    setMeta('name', 'twitter:title', title)
    setMeta('name', 'twitter:description', description)
    setMeta('name', 'twitter:image', imageUrl)
    setCanonical(siteUrl.href)
  }, [localeTag, pathname, t])

  return null
}
