import { Link } from 'react-router-dom'
import { useTranslation } from '../localization'

export function LandingPage() {
  const { t } = useTranslation()

  return (
    <div className="landing-page">
      <section className="landing-hero">
        <div className="landing-copy">
          <p className="eyebrow"><span className="eyebrow-dot" /> {t('RUNS ON YOUR OWN OLLAMA MODELS')}</p>
          <h1>{t('Draft articles with a local model. Keep the ones worth editing.')}</h1>
          <p className="landing-lede">{t('Write a short style guide, generate up to 50 drafts with a model running on your computer, then edit, approve, and schedule them. Drafts stay in your browser, and nothing is published.')}</p>
          <div className="landing-cta">
            <Link className="button button-primary" to="/app">{t('Open the planner')}</Link>
            <Link className="button button-quiet" to="/technology">{t('Technology')}</Link>
          </div>
          <div className="landing-meta">
            <span>Ollama</span>
            <span>{t('Stored in your browser')}</span>
            <span>{t('8 interface languages')}</span>
          </div>
        </div>

        <div className="hero-art" aria-label={t('Illustration of an editorial calendar and article draft')}>
          <div className="paper paper-back">
            <span className="paper-kicker">{t('STYLE GUIDE')}</span>
            <span className="paper-line wide" />
            <span className="paper-line" />
            <span className="paper-line short" />
            <span className="paper-stamp">{t('YOUR VOICE')}</span>
          </div>
          <div className="paper paper-front">
            <div className="paper-topline"><span>{t('DRAFT 12 OF 50')}</span><span>{t('GARDEN')}</span></div>
            <span className="paper-headline">{t('Plan a garden as a small experiment')}</span>
            <span className="paper-line wide" />
            <span className="paper-line" />
            <span className="paper-line wide" />
            <div className="paper-highlight">{t('Needs review')}</div>
          </div>
          <div className="calendar-chip"><span>{t('THU')}</span><strong>18</strong><small>{t('scheduled')}</small></div>
          <span className="hero-spark" aria-hidden="true">✳</span>
        </div>
      </section>

      <section className="workflow-section" id="workflow">
        <div className="section-heading">
          <h2>{t('How it works')}</h2>
        </div>
        <div className="workflow-grid">
          <article className="workflow-card">
            <span className="step-number">01</span>
            <h3>{t('Write a style guide')}</h3>
            <p>{t('Describe the voice, the reader, the article structure, and how to handle research. Every draft is generated from this guide.')}</p>
          </article>
          <article className="workflow-card">
            <span className="step-number">02</span>
            <h3>{t('Generate drafts')}</h3>
            <p>{t('Choose how many drafts to write for each topic, up to 50. The model writes one at a time, and each draft is saved as it finishes.')}</p>
          </article>
          <article className="workflow-card">
            <span className="step-number">03</span>
            <h3>{t('Review and schedule')}</h3>
            <p>{t('Edit each draft and check its search preview, then approve or decline it. Approved drafts get a Tuesday or Thursday date.')}</p>
          </article>
        </div>
      </section>

      <section className="principles-section" id="limits">
        <div>
          <h2>{t('What it doesn’t do')}</h2>
        </div>
        <p>{t('It doesn’t publish or send anything: the schedule is a plan kept in your browser. It doesn’t check facts or find sources, so research notes are a list of things to verify. Its scores are the model’s own estimates.')}</p>
      </section>
    </div>
  )
}
