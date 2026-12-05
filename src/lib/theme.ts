import { useEffect, useState } from 'react'

export const THEMES = [
  { id: 'light', label: 'Clair' },
  { id: 'dark', label: 'Sombre' },
] as const

export type ThemeId = (typeof THEMES)[number]['id']

const KEY = 'cv-theme'

const systemTheme = (): ThemeId => (window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark')

export function useTheme() {
  const [theme, setTheme] = useState<ThemeId>(() => {
    const saved = localStorage.getItem(KEY)
    return THEMES.some(t => t.id === saved) ? (saved as ThemeId) : systemTheme()
  })
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#09090b' : '#f6f1e7')
    localStorage.setItem(KEY, theme)
  }, [theme])
  return [theme, setTheme] as const
}

/** Read a CSS custom property from the current theme (used by canvas graphs). */
export const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()
