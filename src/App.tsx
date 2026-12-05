import { useEffect, useState } from 'react'
import Header from './components/Header'
import SearchPalette from './components/SearchPalette'
import { useRoute } from './lib/router'
import { useTheme } from './lib/theme'
import { cv } from './lib/cv'
import Home from './pages/Home'
import CVPage from './pages/CVPage'
import Projects from './pages/Projects'
import Assistant from './pages/Assistant'
import Contact from './pages/Contact'

export default function App() {
  const route = useRoute()
  const [theme, setTheme] = useTheme()
  const [paletteOpen, setPaletteOpen] = useState(false)

  // Ctrl/⌘+K opens the search palette
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen(o => !o)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // ?focus=<id> scrolls to the element and makes it flash (used by search results)
  const focus = route.params.get('focus')
  useEffect(() => {
    if (!focus) {
      window.scrollTo({ top: 0 })
      return
    }
    let tries = 0
    let timer = 0
    const attempt = () => {
      const el = document.getElementById(`item-${focus}`)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        el.classList.remove('flash')
        void el.offsetWidth
        el.classList.add('flash')
      } else if (tries++ < 20) timer = window.setTimeout(attempt, 100)
    }
    attempt()
    return () => clearTimeout(timer)
  }, [route.path, focus])

  const top = route.path.split('/')[1] ?? ''
  let page
  if (top === 'cv') page = <CVPage view={route.path.split('/')[2]} theme={theme} />
  else if (top === 'projets') page = <Projects params={route.params} />
  else if (top === 'assistant') page = <Assistant key={route.params.get('q') ?? ''} initial={route.params.get('q') ?? ''} />
  else if (top === 'contact') page = <Contact />
  else page = <Home />

  return (
    <div className="app">
      <div className="backdrop" aria-hidden="true">
        <span className="blob b1" />
        <span className="blob b2" />
        <span className="blob b3" />
      </div>
      <Header path={route.path} theme={theme} setTheme={setTheme} onSearch={() => setPaletteOpen(true)} />
      <main className="main">{page}</main>
      <footer className="footer">
        <span>
          © {new Date().getFullYear()} {cv.name} — site généré à partir d’un graphe RDF (<code>cv.ttl</code>)
        </span>
        <a href={`mailto:${cv.email}`}>{cv.email}</a>
      </footer>
      {paletteOpen && <SearchPalette onClose={() => setPaletteOpen(false)} />}
    </div>
  )
}
