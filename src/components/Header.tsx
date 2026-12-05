import type { ThemeId } from '../lib/theme'
import { href } from '../lib/router'
import Icon from './Icon'

const NAV = [
  { to: '/', label: 'Accueil', icon: 'home' },
  { to: '/cv', label: 'CV', icon: 'doc' },
  { to: '/projets', label: 'Projets', icon: 'folder' },
  { to: '/assistant', label: 'Assistant', icon: 'spark' },
  { to: '/contact', label: 'Contact', icon: 'mail' },
]

type Props = { path: string; theme: ThemeId; setTheme: (t: ThemeId) => void; onSearch: () => void }

export default function Header({ path, theme, setTheme, onSearch }: Props) {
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
        <button
          className="icon-btn theme-toggle"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          aria-label={theme === 'dark' ? 'Passer au thème clair' : 'Passer au thème sombre'}
          title={theme === 'dark' ? 'Thème clair' : 'Thème sombre'}
        >
          <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
        </button>
      </div>
    </header>
  )
}
