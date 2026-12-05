import { useState } from 'react'
import { THEMES, type ThemeId } from '../lib/theme'
import { href } from '../lib/router'
import Icon from './Icon'

const NAV = [
  { to: '/', label: 'Accueil', icon: 'home' },
  { to: '/cv', label: 'CV', icon: 'doc' },
  { to: '/projets', label: 'Projets', icon: 'folder' },
  { to: '/assistant', label: 'Assistant', icon: 'spark' },
]

type Props = { path: string; theme: ThemeId; setTheme: (t: ThemeId) => void; onSearch: () => void }

export default function Header({ path, theme, setTheme, onSearch }: Props) {
  const [themesOpen, setThemesOpen] = useState(false)
  const active = (to: string) => (to === '/' ? path === '/' : path === to || path.startsWith(to + '/'))

  return (
    <header className="topbar">
      <a className="brand" href={href('/')} aria-label="Accueil">
        <span className="brand-mark">AT</span>
        <span className="brand-name">
          Antoine <b>Thiameny</b>
        </span>
      </a>

      <nav className="nav" aria-label="Navigation principale">
        {NAV.map(n => (
          <a key={n.to} href={href(n.to)} className={active(n.to) ? 'active' : ''}>
            <Icon name={n.icon} size={17} />
            <span>{n.label}</span>
          </a>
        ))}
      </nav>

      <div className="topbar-actions">
        <button className="search-trigger" onClick={onSearch} aria-label="Rechercher">
          <Icon name="search" size={16} />
          <span>Rechercher</span>
          <kbd>Ctrl K</kbd>
        </button>
        <div className="theme-picker">
          <button className="icon-btn" onClick={() => setThemesOpen(o => !o)} aria-label="Changer de thème" aria-expanded={themesOpen}>
            <Icon name="palette" />
          </button>
          {themesOpen && (
            <div className="theme-menu" onMouseLeave={() => setThemesOpen(false)}>
              {THEMES.map(t => (
                <button
                  key={t.id}
                  className={t.id === theme ? 'active' : ''}
                  onClick={() => {
                    setTheme(t.id)
                    setThemesOpen(false)
                  }}
                >
                  <span className="swatches">
                    {t.colors.map(c => (
                      <i key={c} style={{ background: c }} />
                    ))}
                  </span>
                  {t.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
