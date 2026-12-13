import { Link } from 'react-router-dom'
import { useTranslation } from '../localization'
import { PageIntro } from './PageIntro'

export function NotFoundPage() {
  const { t } = useTranslation()
  return (
    <div className="demo-page not-found">
      <PageIntro eyebrow={t('NOT FOUND')} title={t('This page isn’t in the planner.')} copy={t('Go back to the overview, or open the planner.')} />
      <div className="landing-cta">
        <Link className="button button-primary" to="/app">{t('Open the planner')}</Link>
        <Link className="button button-quiet" to="/">{t('Back to overview')}</Link>
      </div>
    </div>
  )
}
