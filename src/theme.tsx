import { createContext, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'

export type Theme = 'light' | 'dark'
const THEME_STORAGE_KEY = 'editorial-planner.theme.v1'

function readThemePreference(): { theme: Theme; error: string } {
  try {
    return {
      theme: localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light',
      error: '',
    }
  } catch (reason) {
    const detail = reason instanceof Error ? reason.message : String(reason)
    return { theme: 'light', error: `Theme preference could not be read. ${detail}` }
  }
}

type ThemeContextValue = { theme: Theme; error: string; toggleTheme: () => void }
const ThemeContext = createContext<ThemeContextValue | null>(null)

// Shared by the site and workspace layouts so both switch the same saved theme.
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = useState(readThemePreference)
  const { theme, error } = preference

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  const value = useMemo<ThemeContextValue>(() => ({
    theme,
    error,
    toggleTheme() {
      const nextTheme = theme === 'dark' ? 'light' : 'dark'
      try {
        localStorage.setItem(THEME_STORAGE_KEY, nextTheme)
        setPreference({ theme: nextTheme, error: '' })
      } catch (reason) {
        const detail = reason instanceof Error ? reason.message : String(reason)
        setPreference({ theme: nextTheme, error: `Theme changed, but the preference could not be saved. ${detail}` })
      }
    },
  }), [theme, error])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used within ThemeProvider.')
  return context
}
