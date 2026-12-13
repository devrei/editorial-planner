import { Link } from 'react-router-dom'
import { useTranslation } from '../localization'

export function LandingPage() {
  const { t } = useTranslation()

  return (
    <div className="landing-page">
      <section className="landing-hero">
        <div className="landing-copy">
          <p className="eyebrow"><span className="eyebrow-dot" /> {t('A LOCAL-FIRST AI EDITORIAL WORKSPACE')}</p>
          <h1>{t('Make room for the ideas worth finishing.')}</h1>
          <p className="landing-lede">
            {t('Set a writing guide, generate a batch of original article drafts, and decide what deserves a place in your publishing queue. AI helps with the work. You stay in charge.')}
          </p>
          <div className="landing-cta">
            <Link className="button button-primary" to="/app">{t('Open the planner')}</Link>
            <Link className="button button-quiet" to="/technology">{t('How it works')}</Link>
          </div>
          <div className="landing-meta">
            <span>{t('Human-reviewed')}</span>
            <span>{t('Local-first by design')}</span>
            <span>{t('No auto-publishing')}</span>
          </div>
        </div>

        <div className="hero-art" aria-label={t('Illustration of an editorial calendar and article draft')}>
          <div className="paper paper-back">
            <span className="paper-kicker">{t('BRAND NOTES')}</span>
            <span className="paper-line wide" />
            <span className="paper-line" />
            <span className="paper-line short" />
            <span className="paper-stamp">{t('YOUR VOICE')}</span>
          </div>
          <div className="paper paper-front">
            <div className="paper-topline"><span>{t('ISSUE 04')}</span><span>{t('FIELD NOTES')}</span></div>
            <span className="paper-headline">{t('A small system that makes room')}</span>
            <span className="paper-line wide" />
            <span className="paper-line" />
            <span className="paper-line wide" />
            <div className="paper-highlight">{t('Draft · needs your eye')}</div>
          </div>
          <div className="calendar-chip"><span>{t('THU')}</span><strong>18</strong><small>{t('scheduled')}</small></div>
          <span className="hero-spark" aria-hidden="true">✳</span>
        </div>
      </section>

      <section className="workflow-section" id="workflow">
        <div className="section-heading">
          <p className="eyebrow">{t('THE WORKFLOW')}</p>
          <h2>{t('From a clear voice to a considered queue.')}</h2>
        </div>
        <div className="workflow-grid">
          <article className="workflow-card">
            <span className="step-number">01</span>
            <h3>{t('Set your guide')}</h3>
            <p>{t('Set your guide description')}</p>
          </article>
          <article className="workflow-card">
            <span className="step-number">02</span>
            <h3>{t('Generate a batch')}</h3>
            <p>{t('Generate a batch description')}</p>
          </article>
          <article className="workflow-card">
            <span className="step-number">03</span>
            <h3>{t('Make the call')}</h3>
            <p>{t('Make the call description')}</p>
          </article>
        </div>
      </section>

      <section className="principles-section" id="principles">
        <div>
          <p className="eyebrow">{t('A TOOL, NOT A GHOSTWRITER')}</p>
          <h2>{t('Useful AI leaves the editor in the loop.')}</h2>
        </div>
        <p>
          {t('Drafts and writing preferences stay in your browser. The demo’s one-minute publishing clock is simulated; it never sends posts to a newsletter. Scores explain a suggestion, not a verdict.')}
        </p>
      </section>
    </div>
  )
}
