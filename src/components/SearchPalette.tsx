import { useMemo, useState } from 'react'
import { search } from '../lib/rag'
import { navigate } from '../lib/router'
import Icon from './Icon'
import Highlight from './Highlight'

/** Ctrl/⌘ + K quick search over the whole site (same index as the assistant). */
export default function SearchPalette({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const { hits, terms } = useMemo(() => (q.trim() ? search(q, 8) : { hits: [], terms: [] }), [q])

  const go = (route: string) => {
    navigate(route)
    onClose()
  }
  const askAssistant = () => go(`/assistant?q=${encodeURIComponent(q)}`)

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onClose()
    else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSel(s => Math.min(s + 1, hits.length))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSel(s => Math.max(s - 1, 0))
    } else if (e.key === 'Enter') {
      if (sel < hits.length) go(hits[sel].chunk.route)
      else if (q.trim()) askAssistant()
    }
  }

  return (
    <div className="palette-backdrop" onMouseDown={onClose}>
      <div className="palette" role="dialog" aria-label="Recherche" onMouseDown={e => e.stopPropagation()}>
        <div className="palette-input">
          <Icon name="search" />
          <input
            autoFocus
            value={q}
            onChange={e => {
              setQ(e.target.value)
              setSel(0)
            }}
            onKeyDown={onKey}
            placeholder="Rechercher dans le site : stage, React, cybersécurité…"
          />
          <kbd>Échap</kbd>
        </div>
        <ul className="palette-list">
          {hits.map((h, i) => (
            <li key={h.chunk.id}>
              <button className={i === sel ? 'active' : ''} onMouseEnter={() => setSel(i)} onClick={() => go(h.chunk.route)}>
                <span className="tag">{h.chunk.kind}</span>
                <span className="palette-title">
                  <Highlight text={h.chunk.title} terms={terms} />
                </span>
                <Icon name="arrow" size={16} />
              </button>
            </li>
          ))}
          {q.trim() && (
            <li>
              <button className={sel === hits.length ? 'active ask' : 'ask'} onMouseEnter={() => setSel(hits.length)} onClick={askAssistant}>
                <Icon name="spark" />
                <span className="palette-title">Demander à l’assistant : « {q} »</span>
                <Icon name="arrow" size={16} />
              </button>
            </li>
          )}
          {!q.trim() && <li className="palette-empty">Tapez un mot-clé — ↑ ↓ pour naviguer, Entrée pour ouvrir.</li>}
        </ul>
      </div>
    </div>
  )
}
