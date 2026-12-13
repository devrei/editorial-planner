import { Link } from 'react-router-dom'
import { useTranslation } from '../localization'
import { PageIntro } from './PageIntro'

export function FAQPage() {
  const { t } = useTranslation()
  const questions = [
    ['What is Editorial Planner?', 'It is a local-first workspace for creating a writing guide, generating AI-assisted drafts, reviewing them, and organizing an editorial schedule.'],
    ['Does it publish or email posts?', 'No. The schedule and one-minute demo are local simulations. The app does not publish articles or send email.'],
    ['Where are drafts and settings stored?', 'Drafts are stored in this browser using IndexedDB. Writing preferences and settings use browser storage; there is no hosted account or sync service.'],
    ['Does the AI run in the cloud?', 'By default, draft generation and translation previews use Ollama on your computer. Prompts go directly to the Ollama server address configured in Settings; if you set a remote server, it receives them. The app does not provide a hosted AI service.'],
    ['Are model scores and research notes verified?', 'No. Scores are estimates, and research notes and factual claims need human review. Models do not browse for or verify sources.'],
    ['Can I change the AI models?', 'Yes. Install models in Ollama, then choose the generation and translation models in Settings.'],
    ['Is the translation preview saved?', 'No. It is temporary and for review only. Interface translations are AI-generated for convenience; verify important information.'],
    ['What does the schedule demo do?', 'It groups drafts by week and lets you assign Tuesday or Thursday dates. The accelerated demo changes statuses locally; it does not publish.'],
  ] as const

  return (
    <div className="demo-page faq-page">
      <PageIntro
        eyebrow={t('FAQ')}
        title={t('Frequently asked questions')}
        copy={t('Quick answers about this local-first editorial planner.')}
      />
      <section className="faq-list" aria-label={t('Frequently asked questions')}>
        {questions.map(([question, answer]) => (
          <details className="faq-item" key={question}>
            <summary>{t(question)}</summary>
            <p>{t(answer)}</p>
          </details>
        ))}
      </section>
      <p className="faq-settings-link">{t('Need to select a model?')} <Link to="/app/settings">{t('Open Settings')}</Link>.</p>
    </div>
  )
}
