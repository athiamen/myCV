import { useState } from 'react'
import { cv, fmtRange } from '../lib/cv'
import { asset } from '../lib/asset'
import { href, navigate } from '../lib/router'
import { SUGGESTIONS } from '../lib/rag'
import Icon from '../components/Icon'

const VIEWS = [
  { to: '/cv/classique', icon: 'list', title: 'Vue classique', text: 'Le CV en cartes lisibles, section par section.' },
  { to: '/cv/document', icon: 'doc', title: 'Version document', text: 'La feuille A4 et le PDF généré à partir des données.' },
  { to: '/cv/graphe-2d', icon: 'graph', title: 'Graphe de connaissances', text: 'Projets, compétences et expériences reliés entre eux.' },
  { to: '/cv/graphe-3d', icon: 'cube', title: 'Graphe 3D', text: 'Explorer le CV dans l’espace, à la souris.' },
  { to: '/cv/chronologie', icon: 'time', title: 'Chronologie', text: 'Formation et expériences sur une frise.' },
  { to: '/cv/competences', icon: 'bars', title: 'Compétences', text: 'Chaque compétence et les projets qui la prouvent.' },
  { to: '/cv/rdf', icon: 'code', title: 'Données RDF', text: 'Les triplets Turtle qui alimentent tout le site.' },
  { to: '/assistant', icon: 'spark', title: 'Assistant (RAG)', text: 'Posez une question en langage naturel.' },
]

export default function Home() {
  const [q, setQ] = useState('')
  const last = cv.experiences[0]
  const skillCount = Object.keys(cv.skills).length
  const ask = (question: string) => question.trim() && navigate(`/assistant?q=${encodeURIComponent(question)}`)

  return (
    <div className="page home">
      <section className="hero">
        <div className="hero-text">
          <p className="eyebrow">
            <span className="dot" /> {cv.title} · {cv.track}
          </p>
          <h1>
            {cv.givenName} <span className="grad">{cv.familyName}</span>
          </h1>
          <p className="lead">{cv.summary}</p>
          <div className="hero-cta">
            <a className="btn primary" href={href('/cv/classique')}>
              Voir le CV <Icon name="arrow" size={16} />
            </a>
            <a className="btn" href={href('/cv/document')}>
              <Icon name="doc" size={16} /> Version document
            </a>
            <a className="btn" href={href('/contact')}>
              <Icon name="mail" size={16} /> Me contacter
            </a>
            <a className="btn ghost" href={href('/cv/document?mode=pdf')}>
              <Icon name="download" size={16} /> PDF
            </a>
          </div>
          <ul className="hero-contact">
            <li>
              <Icon name="mail" size={16} /> <a href={`mailto:${cv.email}`}>{cv.email}</a>
            </li>
            <li>
              <Icon name="phone" size={16} /> <a href={`tel:${cv.phone.replace(/\s/g, '')}`}>{cv.phone}</a>
            </li>
            <li>
              <Icon name="pin" size={16} /> {cv.city}, {cv.country}
            </li>
          </ul>
        </div>
        <div className="hero-photo">
          <div className="photo-ring">
            <img src={asset(cv.photo)} alt={`Portrait de ${cv.name}`} />
          </div>
          <div className="float-card fc1">
            <Icon name="briefcase" size={16} />
            <div>
              <b>{last.org.short ?? last.org.name}</b>
              <small>{fmtRange(last.start, last.end)}</small>
            </div>
          </div>
          <div className="float-card fc2">
            <Icon name="cap" size={16} />
            <div>
              <b>UTC · Génie Informatique</b>
              <small>Compiègne</small>
            </div>
          </div>
        </div>
      </section>

      <section className="stats">
        <div>
          <b>{cv.projects.length}</b>
          <span>projets</span>
        </div>
        <div>
          <b>{skillCount}</b>
          <span>compétences</span>
        </div>
        <div>
          <b>{cv.experiences.length}</b>
          <span>expériences</span>
        </div>
        <div>
          <b>{cv.languages.length}</b>
          <span>langues</span>
        </div>
      </section>

      <section className="ask-box card">
        <div className="ask-head">
          <Icon name="spark" />
          <div>
            <h2>Une question sur mon parcours ?</h2>
            <p>L’assistant cherche dans tout le CV et répond en citant ses sources.</p>
          </div>
        </div>
        <form
          className="ask-form"
          onSubmit={e => {
            e.preventDefault()
            ask(q)
          }}
        >
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Ex. : quels projets en cybersécurité ?" />
          <button className="btn primary" type="submit">
            <Icon name="send" size={16} /> Demander
          </button>
        </form>
        <div className="chips">
          {SUGGESTIONS.slice(0, 5).map(s => (
            <button key={s} className="chip" onClick={() => ask(s)}>
              {s}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2 className="section-title">Explorer le CV autrement</h2>
        <div className="view-grid">
          {VIEWS.map(v => (
            <a key={v.to} href={href(v.to)} className="view-card">
              <span className="view-icon">
                <Icon name={v.icon} size={22} />
              </span>
              <b>{v.title}</b>
              <span>{v.text}</span>
            </a>
          ))}
        </div>
      </section>
    </div>
  )
}
