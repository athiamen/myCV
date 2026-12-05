import { useMemo, useState } from 'react'
import { cv } from '../lib/cv'
import { normalize } from '../lib/rag'
import Icon from '../components/Icon'

export default function Projects({ params }: { params: URLSearchParams }) {
  const [domain, setDomain] = useState<string | null>(null)
  const [skill, setSkill] = useState<string | null>(params.get('skill'))
  const [q, setQ] = useState('')

  const domains = useMemo(() => [...new Set(cv.projects.map(p => p.domain))], [])
  const usedSkills = useMemo(() => Object.values(cv.skills).filter(s => s.usedBy.some(id => id.startsWith('p_'))), [])
  const domainIndex = (d: string) => domains.indexOf(d) % 6

  const list = cv.projects.filter(
    p =>
      (!domain || p.domain === domain) &&
      (!skill || p.skills.includes(skill)) &&
      (!q.trim() || normalize(`${p.name} ${p.description} ${p.keywords.join(' ')}`).includes(normalize(q.trim()))),
  )

  return (
    <div className="page projects">
      <header className="page-head">
        <h1>
          Projets <span className="grad">réalisés</span>
        </h1>
        <p className="lead">
          {cv.projects.length} projets académiques et personnels — filtrez par domaine, par compétence ou par mot-clé.
        </p>
      </header>

      <div className="card filters">
        <div className="node-search">
          <Icon name="search" size={16} />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Filtrer : Java, robot, sécurité…" />
        </div>
        <div className="chips">
          <button className={`chip ${!domain ? 'on' : ''}`} onClick={() => setDomain(null)}>
            Tous les domaines
          </button>
          {domains.map(d => (
            <button key={d} className={`chip d${domainIndex(d)} ${domain === d ? 'on' : ''}`} onClick={() => setDomain(x => (x === d ? null : d))}>
              {d}
            </button>
          ))}
        </div>
        <div className="chips">
          <span className="muted small">Compétence :</span>
          {usedSkills.map(s => (
            <button key={s.id} className={`chip small ${skill === s.id ? 'on' : ''}`} onClick={() => setSkill(x => (x === s.id ? null : s.id))}>
              {s.name}
            </button>
          ))}
        </div>
      </div>

      <p className="muted small">{list.length} projet(s)</p>
      <div className="project-grid">
        {list.map(p => (
          <article key={p.id} id={`item-${p.id}`} className={`card project d${domainIndex(p.domain)}`}>
            <span className="tag">{p.domain}</span>
            <h3>{p.name}</h3>
            <p>{p.description}</p>
            <div className="kw">
              {p.keywords.map(k => (
                <span key={k}>#{k}</span>
              ))}
            </div>
            {p.skills.length > 0 && (
              <div className="chips">
                {p.skills.map(s => (
                  <button key={s} className="chip small" onClick={() => setSkill(s)}>
                    {cv.skills[s]?.name}
                  </button>
                ))}
              </div>
            )}
          </article>
        ))}
        {list.length === 0 && <p className="card">Aucun projet ne correspond à ces filtres.</p>}
      </div>
    </div>
  )
}
