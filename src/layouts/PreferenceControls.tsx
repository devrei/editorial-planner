import { Link } from 'react-router-dom'
import { locales, useTranslation } from '../localization'
import { useTheme } from '../theme'

export function PreferenceControls() {
  const { locale, setLocale, t, error: languageError } = useTranslation()
  const { theme, error: themeError, toggleTheme } = useTheme()
  const switchLabel = t('Switch to {theme} theme', { theme: t(theme === 'dark' ? 'Light' : 'Dark') })

  return (
    <>
      <label className="language-select">
        <span className="visually-hidden">{t('Interface language')}</span>
        <select aria-label={t('Interface language')} onChange={(event) => setLocale(event.target.value as typeof locale)} value={locale}>
          {locales.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
      </label>
      <button
        aria-label={switchLabel}
        aria-pressed={theme === 'dark'}
        className="theme-toggle"
        onClick={toggleTheme}
        title={switchLabel}
        type="button"
      >
        <span aria-hidden="true">{theme === 'dark' ? '☀' : '☾'}</span>
        {t(theme === 'dark' ? 'Light' : 'Dark')}
      </button>
      {themeError && <span className="theme-feedback" role="status">{themeError}</span>}
      {languageError && <span className="theme-feedback" role="status">{languageError}</span>}
    </>
  )
}

export function Wordmark() {
  const { t } = useTranslation()
  return (
    <Link className="wordmark" to="/" aria-label={t('Editorial Planner home')}>
      <span className="wordmark-mark" aria-hidden="true">E</span>
      <span>Editorial<span className="wordmark-light"> Planner</span></span>
    </Link>
  )
}
