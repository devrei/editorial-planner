import { useState } from 'react'
import { defaultProfile, loadBrandProfile, saveBrandProfile, type BrandProfile } from '../brand'
import { useTranslation } from '../localization'
import { INPUT_LIMITS } from '../limits'
import { ToolHeader } from './ToolHeader'

export function BrandGuidePage() {
  const { t } = useTranslation()
  const [initialState] = useState(() => {
    try {
      return { profile: loadBrandProfile(), message: '' }
    } catch {
      return {
        profile: defaultProfile,
        message: t('The saved guide could not be read. You can still edit and save a new one.'),
      }
    }
  })
  const [step, setStep] = useState(0)
  const [profile, setProfile] = useState(initialState.profile)
  const [message, setMessage] = useState(initialState.message)

  function updateProfile<K extends keyof BrandProfile>(key: K, value: BrandProfile[K]) {
    setProfile((current) => ({ ...current, [key]: value }))
  }

  function saveProfile() {
    try {
      saveBrandProfile(profile)
      setMessage(t(window.editorialDesktop ? 'Writing guide saved on this computer.' : 'Writing guide saved in this browser.'))
    } catch (reason) {
      setMessage(t(reason instanceof Error ? reason.message : String(reason)))
    }
  }

  const steps = ['Voice', 'Reader', 'Article shape', 'Research & metadata'].map((label) => t(label))

  return (
    <div className="demo-page">
      <ToolHeader title={t('Brand guide')} copy={t('A short brand wizard creates an editable guide the generation step can reuse.')} />
      <section className="wizard-card">
        <div className="wizard-steps" aria-label={t('Brand guide steps')}>
          {steps.map((label, index) => (
            <button
              className={`wizard-step${step === index ? ' current' : ''}${step > index ? ' complete' : ''}`}
              key={label}
              onClick={() => setStep(index)}
              type="button"
            >
              <span>{step > index ? '✓' : `0${index + 1}`}</span>{label}
            </button>
          ))}
        </div>

        <div className="wizard-content">
          {step === 0 && (
            <>
              <p className="eyebrow">{t('YOUR VOICE')}</p>
              <h2>{t('How should a draft sound?')}</h2>
              <label className="field-label" htmlFor="brand-voice">{t('Voice and tone')}</label>
              <textarea id="brand-voice" maxLength={INPUT_LIMITS.brandVoice} rows={4} value={profile.voice} onChange={(event) => updateProfile('voice', event.target.value)} />
              <p className="field-hint">{t('Try describing what you do want and what you want to avoid.')}</p>
            </>
          )}
          {step === 1 && (
            <>
              <p className="eyebrow">{t('YOUR READER')}</p>
              <h2>{t('Who is each post for?')}</h2>
              <label className="field-label" htmlFor="brand-audience">{t('Intended audience')}</label>
              <textarea id="brand-audience" maxLength={INPUT_LIMITS.brandAudience} rows={4} value={profile.audience} onChange={(event) => updateProfile('audience', event.target.value)} />
              <p className="field-hint">{t('The wizard will keep audience and goal visible on every generated draft.')}</p>
            </>
          )}
          {step === 2 && (
            <>
              <p className="eyebrow">{t('ARTICLE SHAPE')}</p>
              <h2>{t('Give drafts a useful shape.')}</h2>
              <label className="field-label" htmlFor="brand-structure">{t('Article structure')}</label>
              <textarea id="brand-structure" maxLength={INPUT_LIMITS.brandStructure} rows={3} value={profile.structure} onChange={(event) => updateProfile('structure', event.target.value)} />
              <label className="field-label field-label-spaced" htmlFor="brand-visuals">{t('Visuals and featured image')}</label>
              <textarea id="brand-visuals" maxLength={INPUT_LIMITS.brandVisuals} rows={3} value={profile.visuals} onChange={(event) => updateProfile('visuals', event.target.value)} />
            </>
          )}
          {step === 3 && (
            <>
              <p className="eyebrow">{t('RESEARCH & METADATA')}</p>
              <h2>{t('Keep claims and packaging honest.')}</h2>
              <label className="field-label" htmlFor="brand-research">{t('Research and accuracy')}</label>
              <textarea id="brand-research" maxLength={INPUT_LIMITS.brandResearch} rows={3} value={profile.research} onChange={(event) => updateProfile('research', event.target.value)} />
              <label className="field-label field-label-spaced" htmlFor="brand-title-seo">{t('Titles and SEO')}</label>
              <textarea id="brand-title-seo" maxLength={INPUT_LIMITS.brandTitleSeo} rows={2} value={profile.titleSeo} onChange={(event) => updateProfile('titleSeo', event.target.value)} />
              <label className="field-label field-label-spaced" htmlFor="brand-tags">{t('Tags')}</label>
              <textarea id="brand-tags" maxLength={INPUT_LIMITS.brandTags} rows={2} value={profile.tags} onChange={(event) => updateProfile('tags', event.target.value)} />
            </>
          )}
        </div>
        <div className="wizard-actions">
          <span className="status-message" role="status">{message}</span>
          <div className="button-row">
            <button className="button button-quiet" disabled={step === 0} onClick={() => setStep((current) => current - 1)} type="button">{t('Back')}</button>
            {step < steps.length - 1
              ? <button className="button button-primary" onClick={() => setStep((current) => current + 1)} type="button">{t('Continue')}</button>
              : <button className="button button-primary" onClick={saveProfile} type="button">{t('Save writing guide')}</button>}
          </div>
        </div>
      </section>
      <p className="privacy-note"><span aria-hidden="true">●</span> {t(window.editorialDesktop ? 'The guide is saved on this computer only.' : 'This demo saves the guide in this browser only.')}</p>
    </div>
  )
}
