import { useEffect, useRef, useState } from 'react'
import { answer, chunks, SUGGESTIONS, type Answer } from '../lib/rag'
import { href } from '../lib/router'
import Icon from '../components/Icon'
import Highlight from '../components/Highlight'

function AnswerCard({ a }: { a: Answer }) {
  const [details, setDetails] = useState(false)
  return (
    <div className="msg bot">
      <span className="msg-avatar">
        <Icon name="spark" size={16} />
      </span>
      <div className="msg-body card">
        <p>{a.intro}</p>
        {a.points.length > 0 && (
          <ol className="answer-points">
            {a.points.map(p => (
              <li key={p.ref}>
                <b>{p.title}</b> — <Highlight text={p.text} terms={a.terms} /> <sup className="cite">[{p.ref}]</sup>
              </li>
            ))}
          </ol>
        )}
        {a.sources.length > 0 && (
          <div className="sources">
            <span className="muted small">Sources :</span>
            {a.sources.map((h, i) => (
              <a key={h.chunk.id} className="source" href={href(h.chunk.route)}>
                <span className="cite">[{i + 1}]</span> {h.chunk.kind} · {h.chunk.title.length > 42 ? h.chunk.title.slice(0, 40) + '…' : h.chunk.title}
                <Icon name="arrow" size={14} />
              </a>
            ))}
          </div>
        )}
        {a.found && (
          <button className="linkish small" onClick={() => setDetails(d => !d)}>
            {details ? 'Masquer' : 'Voir'} le détail de la recherche
          </button>
        )}
        {details && (
          <div className="retrieval">
            <p className="small muted">
              Termes recherchés (après normalisation, synonymes et correction) : <code>{a.terms.join(' · ')}</code>
            </p>
            <table>
              <thead>
                <tr>
                  <th>Fragment</th>
                  <th>Score BM25</th>
                  <th>Termes trouvés</th>
                </tr>
              </thead>
              <tbody>
                {a.sources.map(h => (
                  <tr key={h.chunk.id}>
                    <td>{h.chunk.title}</td>
                    <td>
                      <span className="score-bar" style={{ width: `${(h.score / a.sources[0].score) * 60}px` }} /> {h.score.toFixed(2)}
                    </td>
                    <td>
                      <code>{h.matched.join(', ')}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default function Assistant({ initial }: { initial: string }) {
  const [msgs, setMsgs] = useState<Answer[]>(() => (initial.trim() ? [answer(initial)] : []))
  const [q, setQ] = useState('')
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (msgs.length) end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [msgs.length])

  const ask = (text: string) => {
    if (!text.trim()) return
    setMsgs(m => [...m, answer(text)])
    setQ('')
  }

  return (
    <div className="page assistant">
      <header className="page-head">
        <h1>
          Assistant <span className="grad">CV</span>
        </h1>
        <p className="lead">Posez une question en français (ou en anglais) : l’assistant retrouve les passages pertinents du CV et compose une réponse sourcée.</p>
      </header>

      <div className="assistant-layout">
        <section className="chat">
          {msgs.length === 0 && (
            <div className="card empty-chat">
              <Icon name="spark" size={28} />
              <p>Commencez par une suggestion :</p>
              <div className="chips">
                {SUGGESTIONS.map(s => (
                  <button key={s} className="chip" onClick={() => ask(s)}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          {msgs.map((a, i) => (
            <div key={i} className="exchange">
              <div className="msg user">
                <div className="msg-body">{a.query}</div>
              </div>
              <AnswerCard a={a} />
            </div>
          ))}
          <div ref={end} />
          <form
            className="ask-form sticky"
            onSubmit={e => {
              e.preventDefault()
              ask(q)
            }}
          >
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Votre question…" aria-label="Votre question" autoFocus />
            <button className="btn primary" type="submit" aria-label="Envoyer">
              <Icon name="send" size={16} />
            </button>
          </form>
          {msgs.length > 0 && (
            <div className="chips">
              {SUGGESTIONS.filter(s => !msgs.some(m => m.query === s))
                .slice(0, 4)
                .map(s => (
                  <button key={s} className="chip small" onClick={() => ask(s)}>
                    {s}
                  </button>
                ))}
            </div>
          )}
        </section>

        <aside className="card how">
          <h3 className="card-title">
            <Icon name="info" /> Comment ça marche ?
          </h3>
          <ol className="pipeline">
            <li>
              <b>Découpage</b>
              <span>Le CV (cv.ttl) est découpé en {chunks.length} fragments : expériences, projets, compétences…</span>
            </li>
            <li>
              <b>Indexation</b>
              <span>Normalisation du français (accents, mots vides, racines) et index inversé BM25.</span>
            </li>
            <li>
              <b>Recherche</b>
              <span>Expansion de la requête (synonymes FR/EN), tolérance aux fautes de frappe, classement BM25.</span>
            </li>
            <li>
              <b>Génération</b>
              <span>Les phrases les plus pertinentes des meilleurs fragments composent la réponse, chaque point est cité.</span>
            </li>
          </ol>
          <p className="small muted">Tout s’exécute dans votre navigateur : aucune donnée n’est envoyée à un serveur.</p>
        </aside>
      </div>
    </div>
  )
}
