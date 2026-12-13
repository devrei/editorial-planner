import { useState } from 'react'
import { useTranslation } from '../localization'

function getShareUrl() {
  const url = new URL(import.meta.env.BASE_URL, window.location.href)
  url.hash = ''
  url.search = ''
  return url.href
}

export function ShareAppButton() {
  const { t } = useTranslation()
  const [status, setStatus] = useState('')

  async function shareApp() {
    setStatus('')
    const url = getShareUrl()
    if (navigator.share) {
      try {
        await navigator.share({
          title: document.title,
          text: t('Draft and review articles with a local LLM'),
          url,
        })
        setStatus('')
        return
      } catch (reason) {
        if (reason instanceof DOMException && reason.name === 'AbortError') return
      }
    }

    if (!navigator.clipboard?.writeText) {
      setStatus(t('Sharing is unavailable. Copy the page address from your browser to share it.'))
      return
    }

    try {
      await navigator.clipboard.writeText(url)
      setStatus(t('Link copied'))
    } catch (reason) {
      const detail = reason instanceof Error ? reason.message : String(reason)
      setStatus(t('Could not copy the link: {detail}', { detail }))
    }
  }

  return (
    <div className="share-app-control">
      <button className="share-app-button" onClick={shareApp} type="button">
        <svg aria-hidden="true" viewBox="0 0 20 20">
          <path d="M12.5 6.25 8.75 8.5m3.75 5.25-3.75-2.25M15 5a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM5 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm10 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />
        </svg>
        {t('Share this app')}
      </button>
      {status && <span className="share-app-status" role="status">{status}</span>}
    </div>
  )
}
