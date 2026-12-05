import { useState } from 'react'
import { cv, labelOf } from '../lib/cv'
import { href, useRoute } from '../lib/router'

export default function Skills() {
  const { params } = useRoute()
  const focus = params.get('focus')
  const [open, setOpen] = useState<string | null>(focus)
  const [prevFocus, setPrevFocus] = useState(focus)
  if (focus !== prevFocus) {
    // a new ?focus= in the URL opens that skill
    setPrevFocus(focus)
    setOpen(focus)
  }

  const all = Object.values(cv.skills)
  const max = Math.max(1, ...all.map(s => s.usedBy.length))
  const items = [...cv.experiences.map(e => ({ id: e.id, name: e.role, skills: e.skills, exp: true })), ...cv.projects.map(p => ({ id: p.id, name: p.name, skills: p.skills, exp: false }))]
  const matrixSkills = all.filter(s => s.usedBy.length > 0).sort((a, b) => b.usedBy.length - a.usedBy.length)

  return (
    <div className="skills-view">
      <p className="hint">
        La longueur de chaque barre correspond au nombre de projets et d’expériences du CV qui utilisent la compétence — cliquez pour les voir.
      </p>
      <div className="skill-cats">
        {cv.skillCategories.map(c => (
          <section key={c.id} className="card">
            <h3 className="card-title">{c.name}</h3>
            <ul className="skill-bars">
              {c.skills.map(s => (
                <li key={s.id} id={`item-${s.id}`} className={open === s.id ? 'open' : ''}>
                  <button onClick={() => setOpen(o => (o === s.id ? null : s.id))} aria-expanded={open === s.id}>
                    <span className="skill-name">{s.name}</span>
                    <span className="bar-track">
                      <span className="bar-fill" style={{ width: `${Math.max(6, (s.usedBy.length / max) * 100)}%` }} />
                    </span>
                    <span className="count">{s.usedBy.length}</span>
                  </button>
                  {open === s.id && (
                    <div className="skill-uses">
                      {s.usedBy.length ? (
                        s.usedBy.map(id => (
                          <a key={id} className="chip small" href={href(id.startsWith('p_') ? `/projets?focus=${id}` : `/cv/classique?focus=${id}`)}>
                            {labelOf(id)}
                          </a>
                        ))
                      ) : (
                        <span className="muted">Compétence déclarée, pas encore reliée à un projet du CV.</span>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <section className="card matrix-card">
        <h3 className="card-title">Matrice projets × compétences</h3>
        <div className="matrix-scroll">
          <table className="matrix">
            <thead>
              <tr>
                <th />
                {matrixSkills.map(s => (
                  <th key={s.id} className="rot">
                    <span>{s.name}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map(it => (
                <tr key={it.id}>
                  <th>
                    <a href={href(it.exp ? `/cv/classique?focus=${it.id}` : `/projets?focus=${it.id}`)}>
                      {it.exp && <span className="tag">Exp.</span>} {it.name}
                    </a>
                  </th>
                  {matrixSkills.map(s => (
                    <td key={s.id} className={it.skills.includes(s.id) ? 'on' : ''} title={it.skills.includes(s.id) ? `${it.name} — ${s.name}` : ''}>
                      {it.skills.includes(s.id) ? <i /> : null}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
