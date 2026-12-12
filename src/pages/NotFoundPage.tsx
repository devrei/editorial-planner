import { Link } from 'react-router-dom'
import { useTranslation } from '../localization'
import { PageIntro } from './PageIntro'

export function NotFoundPage() {
  const { t } = useTranslation()
  return (
    <div className="demo-page not-found">
      <PageIntro eyebrow={t('NOT FOUND')} title={t('This page isn’t in the planner.')} copy={t('Use the header to return to the overview or open a demo screen.')} />
      <Link className="button button-primary" to="/">{t('Back to overview')}</Link>
    </div>
  )
}
