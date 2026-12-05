import { useEffect, useState } from 'react'
import { cv, fmtRange } from '../lib/cv'
import { asset } from '../lib/asset'
import { useRoute } from '../lib/router'
import { DOC_COLORS } from '../pdf/colors'
import { downloadCvPdf, generateCvPdf } from '../pdf/generate'
import Icon from '../components/Icon'

export default function DocumentView() {
  const { params } = useRoute()
  const [accent, setAccent] = useState(DOC_COLORS[0])
  const [mode, setMode] = useState<'web' | 'pdf'>(params.get('mode') === 'pdf' ? 'pdf' : 'web')
  const [pdfUrl, setPdfUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // (Re)generate the PDF from the CV data whenever the PDF tab or the colour changes
  useEffect(() => {
    if (mode !== 'pdf') return
    let url: string | null = null
    let cancelled = false
    setPdfUrl(null)
    setError(null)
    generateCvPdf(accent)
      .then(blob => {
        if (cancelled) return
        url = URL.createObjectURL(blob)
        setPdfUrl(url)
      })
      .catch(e => !cancelled && setError(String(e)))
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [mode, accent])

  const download = async () => {
    setBusy(true)
    try {
      await downloadCvPdf(accent)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="docview">
      <div className="doc-toolbar card no-print">
        <div className="seg">
          <button className={mode === 'web' ? 'active' : ''} onClick={() => setMode('web')}>
            Version web
          </button>
          <button className={mode === 'pdf' ? 'active' : ''} onClick={() => setMode('pdf')}>
            PDF généré
          </button>
        </div>
        <div className="accent-picker" role="radiogroup" aria-label="Couleur du document">
          {DOC_COLORS.map(a => (
            <button
              key={a.id}
              role="radio"
              aria-checked={a.id === accent.id}
              title={a.label}
              className={a.id === accent.id ? 'active' : ''}
              style={{ background: `linear-gradient(135deg, ${a.side} 50%, ${a.accent} 50%)` }}
              onClick={() => setAccent(a)}
            />
          ))}
        </div>
        <div className="doc-actions">
          {mode === 'web' && (
            <button className="btn" onClick={() => window.print()}>
              <Icon name="print" size={16} /> Imprimer
            </button>
          )}
          <button className="btn primary" onClick={download} disabled={busy}>
            <Icon name="download" size={16} /> {busy ? 'Génération…' : 'Télécharger le PDF'}
          </button>
        </div>
      </div>

      {mode === 'pdf' ? (
        error ? (
          <p className="card">La génération du PDF a échoué : {error}</p>
        ) : pdfUrl ? (
          <iframe className="pdf-frame" src={pdfUrl} title="CV généré au format PDF" />
        ) : (
          <div className="loading">Génération du PDF à partir de cv.ttl…</div>
        )
      ) : (
        <div className="a4-scroller">
          <article className="a4" style={{ ['--doc-side' as string]: accent.side, ['--doc-accent' as string]: accent.accent }}>
            <aside className="a4-side">
              <img className="a4-photo" src={asset(cv.photo)} alt="" />
              <h4>Coordonnées</h4>
              <ul className="a4-contact">
                <li>
                  <Icon name="phone" size={14} /> {cv.phone}
                </li>
                <li>
                  <Icon name="mail" size={14} /> {cv.email}
                </li>
                <li>
                  <Icon name="home" size={14} /> {cv.city}
                </li>
              </ul>
              <h4>Compétences</h4>
              {cv.skillCategories.map(c => (
                <div key={c.id} className="a4-skillcat">
                  <h5>{c.name}</h5>
                  <ul>
                    {c.skills.map(s => (
                      <li key={s.id}>{s.name}</li>
                    ))}
                  </ul>
                </div>
              ))}
              <h4>Langues</h4>
              <ul className="a4-plain">
                {cv.languages.map(l => (
                  <li key={l.id}>
                    <b>{l.name}</b> — {l.level}
                  </li>
                ))}
              </ul>
              <h4>Centres d’intérêt</h4>
              <ul>
                {cv.interests.map(i => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
            </aside>

            <div className="a4-main">
              <h1>
                {cv.givenName} <b>{cv.familyName}</b>
              </h1>
              <p className="a4-title">{cv.title}</p>
              <p className="a4-track">{cv.track}</p>
              <p className="a4-summary">{cv.summary}</p>

              <h2>Expériences professionnelles</h2>
              {cv.experiences.map(e => (
                <div key={e.id} className="a4-entry">
                  <div className="a4-entry-head">
                    <div>
                      <b>{e.role}</b>
                      <i>
                        {e.org.name} / {e.org.location?.split(',')[0]}
                      </i>
                    </div>
                    <span>{fmtRange(e.start, e.end)}</span>
                  </div>
                  <ul>
                    {e.tasks.map(t => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </div>
              ))}

              <h2>Formation</h2>
              {cv.education.map(ed => (
                <div key={ed.id} className="a4-entry">
                  <div className="a4-entry-head">
                    <div>
                      <b>{ed.name}</b>
                      <i>
                        {ed.org.name}, {ed.org.location}
                        {ed.honors ? ` · ${ed.honors}` : ''}
                      </i>
                    </div>
                    <span>{fmtRange(ed.start, ed.end)}</span>
                  </div>
                </div>
              ))}
              {cv.awards.map(a => (
                <div key={a.id} className="a4-entry">
                  <div className="a4-entry-head">
                    <div>
                      <b>{a.name}</b>
                      <i>{a.description}</i>
                    </div>
                    <span>{fmtRange(a.start)}</span>
                  </div>
                </div>
              ))}

              <h2>Projets</h2>
              <ul className="a4-projects">
                {cv.projects.map(p => (
                  <li key={p.id}>
                    <i>{p.name}</i>
                    <small>{p.keywords.slice(0, 4).join(', ')}</small>
                  </li>
                ))}
              </ul>
            </div>
          </article>
        </div>
      )}
    </div>
  )
}
