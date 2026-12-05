import { lazy, Suspense } from 'react'
import { href } from '../lib/router'
import type { ThemeId } from '../lib/theme'
import Icon from '../components/Icon'
import Classic from '../views/Classic'
import DocumentView from '../views/DocumentView'
import Timeline from '../views/Timeline'
import Skills from '../views/Skills'
import RdfExplorer from '../views/RdfExplorer'

// three.js / canvas graph libraries are heavy: only load them when needed
const Graph2D = lazy(() => import('../views/Graph2D'))
const Graph3D = lazy(() => import('../views/Graph3D'))

const VIEWS = [
  { id: 'classique', label: 'Classique', icon: 'list' },
  { id: 'document', label: 'Document', icon: 'doc' },
  { id: 'chronologie', label: 'Chronologie', icon: 'time' },
  { id: 'competences', label: 'Compétences', icon: 'bars' },
  { id: 'graphe-2d', label: 'Graphe 2D', icon: 'graph' },
  { id: 'graphe-3d', label: 'Graphe 3D', icon: 'cube' },
  { id: 'rdf', label: 'Données RDF', icon: 'code' },
]

export default function CVPage({ view, theme }: { view?: string; theme: ThemeId }) {
  const current = VIEWS.some(v => v.id === view) ? view! : 'classique'
  let content
  switch (current) {
    case 'document':
      content = <DocumentView />
      break
    case 'chronologie':
      content = <Timeline />
      break
    case 'competences':
      content = <Skills />
      break
    case 'graphe-2d':
      content = <Graph2D key={theme} />
      break
    case 'graphe-3d':
      content = <Graph3D key={theme} />
      break
    case 'rdf':
      content = <RdfExplorer />
      break
    default:
      content = <Classic />
  }

  return (
    <div className="page cv-page">
      <div className="subnav-wrap">
        <nav className="subnav" aria-label="Vues du CV">
          {VIEWS.map(v => (
            <a key={v.id} href={href(`/cv/${v.id}`)} className={v.id === current ? 'active' : ''}>
              <Icon name={v.icon} size={16} />
              {v.label}
            </a>
          ))}
        </nav>
      </div>
      <Suspense fallback={<div className="loading">Chargement de la visualisation…</div>}>{content}</Suspense>
    </div>
  )
}
