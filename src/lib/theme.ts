import { useEffect, useState } from 'react'

export const THEMES = [
  { id: 'aurora', label: 'Aurore', colors: ['#0b1024', '#8b5cf6', '#22d3ee', '#f472b6'] },
  { id: 'sunset', label: 'Crépuscule', colors: ['#1a0e14', '#ff7a59', '#ffc857', '#ff4d8d'] },
  { id: 'jungle', label: 'Jungle', colors: ['#07140f', '#34d399', '#bef264', '#2dd4bf'] },
  { id: 'paper', label: 'Papier', colors: ['#f6f1e7', '#2b2f45', '#e4572e', '#2a9d8f'] },
] as const

export type ThemeId = (typeof THEMES)[number]['id']

const KEY = 'cv-theme'

export function useTheme() {
  const [theme, setTheme] = useState<ThemeId>(() => {
    const saved = localStorage.getItem(KEY) as ThemeId | null
    if (saved && THEMES.some(t => t.id === saved)) return saved
    return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'paper' : 'aurora'
  })
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem(KEY, theme)
  }, [theme])
  return [theme, setTheme] as const
}

/** Read a CSS custom property from the current theme (used by canvas graphs). */
export const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()
