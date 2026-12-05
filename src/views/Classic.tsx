import { cv, fmtRange } from '../lib/cv'
import { asset } from '../lib/asset'
import { href } from '../lib/router'
import Icon from '../components/Icon'

export const SkillChip = ({ id }: { id: string }) => (
  <a className="chip small" href={href(`/cv/competences?focus=${id}`)}>
    {cv.skills[id]?.name ?? id}
  </a>
)

export default function Classic() {
  return (
    <div className="classic">
      <aside className="classic-side">
        <div className="card profile-card" id="item-profil">
          <img className="avatar" src={asset(cv.photo)} alt="" />
          <h2>{cv.name}</h2>
          <p className="muted">{cv.title}</p>
          <p className="accent-text">{cv.track}</p>
        </div>

        <div className="card" id="item-contact">
          <h3 className="card-title">
            <Icon name="mail" /> Coordonnées
          </h3>
          <ul className="contact-list">
            <li>
              <Icon name="mail" size={16} /> <a href={`mailto:${cv.email}`}>{cv.email}</a>
            </li>
            <li>
              <Icon name="phone" size={16} /> <a href={`tel:${cv.phone.replace(/\s/g, '')}`}>{cv.phone}</a>
            </li>
            <li>
              <Icon name="pin" size={16} /> {cv.postalCode} {cv.city}, {cv.country}
            </li>
          </ul>
          <a className="btn small primary contact-cta" href={href('/contact')}>
            <Icon name="send" size={14} /> M’envoyer un message
          </a>
        </div>

        <div className="card" id="item-langues">
          <h3 className="card-title">
            <Icon name="globe" /> Langues
          </h3>
          {cv.languages.map(l => (
            <div key={l.id} className="lang-row">
              <span>{l.name}</span>
              <span className="pill">{l.level}</span>
            </div>
          ))}
        </div>

        <div className="card" id="item-interets">
          <h3 className="card-title">
            <Icon name="heart" /> Centres d’intérêt
          </h3>
          <div className="chips">
            {cv.interests.map(i => (
              <span key={i} className="chip small static">
                {i}
              </span>
            ))}
          </div>
        </div>

        <div className="card">
          <h3 className="card-title">
            <Icon name="bars" /> Compétences
          </h3>
          {cv.skillCategories.map(c => (
            <div key={c.id} className="skill-group">
              <h4>{c.name}</h4>
              <div className="chips">
                {c.skills.map(s => (
                  <SkillChip key={s.id} id={s.id} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </aside>

      <div className="classic-main">
        <section className="card">
          <h3 className="card-title">
            <Icon name="info" /> Profil
          </h3>
          <p className="summary">{cv.summary}</p>
        </section>

        <section>
          <h2 className="section-title">
            <Icon name="briefcase" /> Expériences professionnelles
          </h2>
          <div className="stack">
            {cv.experiences.map(e => (
              <article key={e.id} className="card item" id={`item-${e.id}`}>
                <header className="item-head">
                  {e.org.logo ? <img className="logo" src={asset(e.org.logo)} alt="" /> : <span className="logo-ph">{e.org.name[0]}</span>}
                  <div>
                    <h3>{e.role}</h3>
                    <p className="muted">
                      {e.org.name} · {e.org.location}
                    </p>
                  </div>
                  <span className="date">{fmtRange(e.start, e.end)}</span>
                </header>
                <ul className="bullets">
                  {e.tasks.map(t => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                {e.skills.length > 0 && (
                  <div className="chips">
                    {e.skills.map(s => (
                      <SkillChip key={s} id={s} />
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>

        <section>
          <h2 className="section-title">
            <Icon name="cap" /> Formation
          </h2>
          <div className="stack">
            {cv.education.map(ed => (
              <article key={ed.id} className="card item" id={`item-${ed.id}`}>
                <header className="item-head">
                  {ed.org.logo ? <img className="logo" src={asset(ed.org.logo)} alt="" /> : <span className="logo-ph">{ed.org.name[0]}</span>}
                  <div>
                    <h3>{ed.name}</h3>
                    <p className="muted">
                      {ed.org.name} · {ed.org.location}
                    </p>
                  </div>
                  <span className="date">{fmtRange(ed.start, ed.end)}</span>
                </header>
                {ed.description && <p>{ed.description}</p>}
                {ed.honors && <span className="pill accent">{ed.honors}</span>}
              </article>
            ))}
            {cv.awards.map(a => (
              <article key={a.id} className="card item award" id={`item-${a.id}`}>
                <header className="item-head">
                  <span className="logo-ph">
                    <Icon name="award" />
                  </span>
                  <div>
                    <h3>{a.name}</h3>
                    <p className="muted">{a.description}</p>
                  </div>
                  <span className="date">{fmtRange(a.start)}</span>
                </header>
              </article>
            ))}
          </div>
        </section>

        <section>
          <h2 className="section-title">
            <Icon name="folder" /> Projets
          </h2>
          <div className="project-mini-grid">
            {cv.projects.map(p => (
              <a key={p.id} className="card project-mini" href={href(`/projets?focus=${p.id}`)}>
                <span className="tag">{p.domain}</span>
                <b>{p.name}</b>
                <small>{p.keywords.slice(0, 4).join(' · ')}</small>
              </a>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
