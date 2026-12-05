import { useMemo, useState } from 'react'
import { compact, data } from '../lib/cv'
import { normalize } from '../lib/rag'
import Icon from '../components/Icon'

const show = (t: { termType: string; value: string }) =>
  t.termType === 'Literal' ? `"${t.value}"` : t.termType === 'BlankNode' ? `_:${t.value}` : compact(t.value)

const EXAMPLES = [
  { label: 'Tous les projets', s: '', p: 'schema:name', o: '', sf: 'cv:p_' },
  { label: 'Qui utilise Python ?', s: '', p: 'cv:usesSkill', o: 'cv:sk_python' },
  { label: 'Dates', s: '', p: 'Date', o: '' },
  { label: 'Types (rdf:type)', s: '', p: 'rdf:type', o: '' },
]

export default function RdfExplorer() {
  const [s, setS] = useState('')
  const [p, setP] = useState('')
  const [o, setO] = useState('')
  const [tab, setTab] = useState<'triples' | 'turtle'>('triples')
  const [limit, setLimit] = useState(60)

  const rows = useMemo(() => data.quads.map(q => [show(q.subject), show(q.predicate), show(q.object)] as const), [])
  const stats = useMemo(() => {
    const subj = new Set(rows.map(r => r[0]))
    const pred = new Set(rows.map(r => r[1]))
    return { triples: rows.length, subjects: subj.size, predicates: pred.size }
  }, [rows])

  const match = (v: string, f: string) => !f || normalize(v).includes(normalize(f))
  const filtered = rows.filter(r => match(r[0], s) && match(r[1], p) && match(r[2], o))

  const download = () => {
    const blob = new Blob([data.ttl], { type: 'text/turtle' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'cv.ttl'
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <div className="rdf">
      <div className="rdf-head">
        <div className="stats small">
          <div>
            <b>{stats.triples}</b>
            <span>triplets</span>
          </div>
          <div>
            <b>{stats.subjects}</b>
            <span>sujets</span>
          </div>
          <div>
            <b>{stats.predicates}</b>
            <span>prédicats</span>
          </div>
        </div>
        <p className="hint">
          Tout le site est généré à partir de ce graphe RDF (vocabulaires <code>schema.org</code>, <code>foaf</code>, <code>vcard</code>). Filtrez les triplets
          comme un motif SPARQL <code>?s ?p ?o</code>.
        </p>
      </div>

      <div className="seg no-print">
        <button className={tab === 'triples' ? 'active' : ''} onClick={() => setTab('triples')}>
          Triplets
        </button>
        <button className={tab === 'turtle' ? 'active' : ''} onClick={() => setTab('turtle')}>
          Source Turtle
        </button>
      </div>

      {tab === 'turtle' ? (
        <div className="card code-card">
          <div className="code-actions">
            <button className="btn" onClick={() => navigator.clipboard?.writeText(data.ttl)}>
              <Icon name="copy" size={16} /> Copier
            </button>
            <button className="btn primary" onClick={download}>
              <Icon name="download" size={16} /> cv.ttl
            </button>
          </div>
          <pre className="code">{data.ttl}</pre>
        </div>
      ) : (
        <div className="card">
          <div className="pattern">
            <code>SELECT * WHERE {'{'}</code>
            <input value={s} onChange={e => setS(e.target.value)} placeholder="?sujet" aria-label="Filtre sujet" />
            <input value={p} onChange={e => setP(e.target.value)} placeholder="?prédicat" aria-label="Filtre prédicat" />
            <input value={o} onChange={e => setO(e.target.value)} placeholder="?objet" aria-label="Filtre objet" />
            <code>{'}'}</code>
          </div>
          <div className="chips">
            {EXAMPLES.map(ex => (
              <button
                key={ex.label}
                className="chip small"
                onClick={() => {
                  setS(ex.sf ?? ex.s)
                  setP(ex.p)
                  setO(ex.o)
                }}
              >
                {ex.label}
              </button>
            ))}
            <button className="chip small ghost" onClick={() => (setS(''), setP(''), setO(''))}>
              Réinitialiser
            </button>
          </div>
          <p className="muted small">{filtered.length} résultat(s)</p>
          <div className="table-scroll">
            <table className="triples">
              <thead>
                <tr>
                  <th>Sujet</th>
                  <th>Prédicat</th>
                  <th>Objet</th>
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0, limit).map((r, i) => (
                  <tr key={i}>
                    <td>
                      <button className="linkish" onClick={() => setS(r[0])}>
                        {r[0]}
                      </button>
                    </td>
                    <td>
                      <button className="linkish pred" onClick={() => setP(r[1])}>
                        {r[1]}
                      </button>
                    </td>
                    <td className={r[2].startsWith('"') ? 'lit' : ''}>
                      {r[2].startsWith('"') ? (
                        r[2]
                      ) : (
                        <button className="linkish" onClick={() => setS(r[2])}>
                          {r[2]}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filtered.length > limit && (
            <button className="btn" onClick={() => setLimit(l => l + 100)}>
              Afficher plus ({filtered.length - limit} restants)
            </button>
          )}
        </div>
      )}
    </div>
  )
}
