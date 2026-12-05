import { useMemo, useState, type ComponentType } from 'react'
import { GROUPS, groupColor, neighbours, rdfGraph, semanticGraph, type GNode, type GraphData, type Group } from '../lib/graph'
import { normalize } from '../lib/rag'
import { href } from '../lib/router'
import Icon from './Icon'

export type EngineProps = {
  data: GraphData
  palette: Record<Group, string>
  hidden: Set<Group>
  selectedId: string | null
  neighbourIds: Set<string>
  onSelect: (n: GNode | null) => void
  focus: { id: string; t: number } | null
}

export default function GraphShell({ Engine, hint }: { Engine: ComponentType<EngineProps>; hint: string }) {
  const [mode, setMode] = useState<'semantic' | 'rdf'>('semantic')
  const data = useMemo(() => (mode === 'semantic' ? semanticGraph() : rdfGraph()), [mode])
  const nb = useMemo(() => neighbours(data), [data])
  const palette = useMemo(() => Object.fromEntries(Object.keys(GROUPS).map(g => [g, groupColor(g as Group)])) as Record<Group, string>, [])
  const [hidden, setHidden] = useState<Set<Group>>(new Set())
  const [selected, setSelected] = useState<GNode | null>(null)
  const [q, setQ] = useState('')
  const [focus, setFocus] = useState<{ id: string; t: number } | null>(null)

  const groupsPresent = useMemo(() => {
    const c = new Map<Group, number>()
    for (const n of data.nodes) c.set(n.group, (c.get(n.group) ?? 0) + 1)
    return [...c.entries()]
  }, [data])

  const matches = useMemo(() => {
    const nq = normalize(q.trim())
    if (!nq) return []
    return data.nodes.filter(n => normalize(n.name).includes(nq)).slice(0, 6)
  }, [q, data])

  const toggle = (g: Group) =>
    setHidden(h => {
      const n = new Set(h)
      if (n.has(g)) n.delete(g)
      else n.add(g)
      return n
    })

  const pick = (n: GNode) => {
    setSelected(n)
    setFocus(f => ({ id: n.id, t: (f?.t ?? 0) + 1 }))
    setQ('')
  }

  const neighbourIds = selected ? (nb.get(selected.id) ?? new Set<string>()) : new Set<string>()
  const linked = selected ? data.nodes.filter(n => neighbourIds.has(n.id)) : []

  return (
    <div className="graph-shell">
      <div className="graph-stage card">
        <Engine
          data={data}
          palette={palette}
          hidden={hidden}
          selectedId={selected?.id ?? null}
          neighbourIds={neighbourIds}
          onSelect={setSelected}
          focus={focus}
        />
        <p className="graph-hint">{hint}</p>
      </div>

      <aside className="graph-side">
        <div className="card">
          <div className="seg full">
            <button
              className={mode === 'semantic' ? 'active' : ''}
              onClick={() => {
                setMode('semantic')
                setSelected(null)
                setHidden(new Set())
              }}
            >
              Sémantique
            </button>
            <button
              className={mode === 'rdf' ? 'active' : ''}
              onClick={() => {
                setMode('rdf')
                setSelected(null)
                setHidden(new Set())
              }}
            >
              Triplets RDF
            </button>
          </div>
          <p className="muted small">
            {mode === 'semantic'
              ? 'Le CV organisé par rubriques ; les liens en pointillés relient projets et expériences aux compétences utilisées.'
              : `Les ${data.links.length} triplets bruts du fichier cv.ttl, sans interprétation.`}
          </p>
          <div className="node-search">
            <Icon name="search" size={16} />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Trouver un nœud…" />
          </div>
          {matches.length > 0 && (
            <ul className="node-matches">
              {matches.map(n => (
                <li key={n.id}>
                  <button onClick={() => pick(n)}>
                    <i style={{ background: palette[n.group] }} /> {n.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <h4 className="card-title small">Légende (cliquer pour masquer)</h4>
          <ul className="legend">
            {groupsPresent.map(([g, count]) => (
              <li key={g}>
                <button className={hidden.has(g) ? 'off' : ''} onClick={() => toggle(g)} disabled={g === 'person'}>
                  <i style={{ background: palette[g] }} />
                  {GROUPS[g]}
                  <span className="count">{count}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        {selected && (
          <div className="card node-detail">
            <button className="icon-btn close" onClick={() => setSelected(null)} aria-label="Fermer">
              <Icon name="close" size={16} />
            </button>
            <span className="tag" style={{ background: palette[selected.group] }}>
              {GROUPS[selected.group]}
            </span>
            <h3>{selected.name}</h3>
            {selected.detail && <p className="muted">{selected.detail}</p>}
            {selected.route && (
              <a className="btn small primary" href={href(selected.route)}>
                Voir dans le CV <Icon name="arrow" size={14} />
              </a>
            )}
            {linked.length > 0 && (
              <>
                <h4 className="card-title small">Relié à ({linked.length})</h4>
                <div className="chips">
                  {linked.slice(0, 24).map(n => (
                    <button key={n.id} className="chip small" onClick={() => pick(n)}>
                      <i className="dot-i" style={{ background: palette[n.group] }} />
                      {n.name.length > 38 ? n.name.slice(0, 36) + '…' : n.name}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </aside>
    </div>
  )
}
