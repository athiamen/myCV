import { useState } from 'react'
import { cv } from '../lib/cv'
import { CONTACT_CONFIGURED, CONTACT_TARGET, sendContactMessage, type ContactMessage } from '../lib/contact'
import Icon from '../components/Icon'

const EMPTY: ContactMessage = { lastName: '', firstName: '', email: '', phone: '', message: '' }
const MAX = 3000

type Status = { kind: 'idle' } | { kind: 'sending' } | { kind: 'sent' } | { kind: 'error'; message: string }

function validate(f: ContactMessage) {
  const e: Partial<Record<keyof ContactMessage, string>> = {}
  if (!f.lastName.trim()) e.lastName = 'Indiquez votre nom.'
  if (!f.firstName.trim()) e.firstName = 'Indiquez votre prénom.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) e.email = 'Adresse e-mail invalide.'
  if (f.phone.trim() && !/^[+()\d\s.-]{6,20}$/.test(f.phone.trim())) e.phone = 'Numéro de téléphone invalide.'
  if (f.message.trim().length < 10) e.message = 'Votre message doit contenir au moins 10 caractères.'
  return e
}

export default function Contact() {
  const [form, setForm] = useState<ContactMessage>(EMPTY)
  const [touched, setTouched] = useState(false)
  const [honey, setHoney] = useState('')
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const errors = validate(form)
  const show = (k: keyof ContactMessage) => (touched ? errors[k] : undefined)

  const set = (k: keyof ContactMessage) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (Object.keys(errors).length) return
    setStatus({ kind: 'sending' })
    try {
      await sendContactMessage(
        { ...form, lastName: form.lastName.trim(), firstName: form.firstName.trim(), email: form.email.trim(), phone: form.phone.trim() },
        honey,
      )
      setStatus({ kind: 'sent' })
      setForm(EMPTY)
      setTouched(false)
    } catch (err) {
      setStatus({ kind: 'error', message: err instanceof Error ? err.message : String(err) })
    }
  }

  const fallback = CONTACT_TARGET.includes('@') ? CONTACT_TARGET : cv.email
  const mailto = `mailto:${fallback}?subject=${encodeURIComponent('Contact depuis votre site CV')}&body=${encodeURIComponent(form.message)}`

  return (
    <div className="page contact">
      <header className="page-head">
        <h1>
          Me <span className="grad">contacter</span>
        </h1>
        <p className="lead">Une offre de stage, une question sur un projet ? Laissez-moi un message, je vous réponds rapidement.</p>
      </header>

      <div className="contact-layout">
        <form className="card contact-form" onSubmit={submit} noValidate>
          {status.kind === 'sent' ? (
            <div className="sent">
              <span className="sent-icon">
                <Icon name="send" size={26} />
              </span>
              <h2>Message envoyé, merci !</h2>
              <p className="muted">Je vous répondrai à l’adresse e-mail que vous avez indiquée.</p>
              <button type="button" className="btn" onClick={() => setStatus({ kind: 'idle' })}>
                Écrire un autre message
              </button>
            </div>
          ) : (
            <>
              <div className="field-row">
                <Field label="Nom" error={show('lastName')}>
                  <input value={form.lastName} onChange={set('lastName')} autoComplete="family-name" maxLength={80} required />
                </Field>
                <Field label="Prénom" error={show('firstName')}>
                  <input value={form.firstName} onChange={set('firstName')} autoComplete="given-name" maxLength={80} required />
                </Field>
              </div>
              <div className="field-row">
                <Field label="E-mail" error={show('email')}>
                  <input type="email" value={form.email} onChange={set('email')} autoComplete="email" maxLength={120} required />
                </Field>
                <Field label="Téléphone" optional error={show('phone')}>
                  <input type="tel" value={form.phone} onChange={set('phone')} autoComplete="tel" maxLength={20} />
                </Field>
              </div>
              <Field label="Message" error={show('message')} hint={`${form.message.length} / ${MAX}`}>
                <textarea value={form.message} onChange={set('message')} rows={7} maxLength={MAX} required />
              </Field>

              {/* honeypot: invisible to humans, filled by spam bots */}
              <input className="hp" tabIndex={-1} autoComplete="off" value={honey} onChange={e => setHoney(e.target.value)} aria-hidden="true" name="_honey" />

              {!CONTACT_CONFIGURED && (
                <p className="form-error" role="status">
                  Le formulaire n’est pas encore configuré. Écrivez-moi directement : <a href={mailto}>{fallback}</a>
                </p>
              )}
              {status.kind === 'error' && (
                <p className="form-error" role="alert">
                  L’envoi a échoué ({status.message}). Vous pouvez aussi m’écrire directement : <a href={mailto}>{fallback}</a>
                </p>
              )}

              <div className="form-foot">
                <p className="small muted">Vos informations servent uniquement à vous répondre ; elles ne sont ni stockées sur ce site ni partagées.</p>
                <button className="btn primary" type="submit" disabled={status.kind === 'sending'}>
                  <Icon name="send" size={16} /> {status.kind === 'sending' ? 'Envoi…' : 'Envoyer'}
                </button>
              </div>
            </>
          )}
        </form>

        <aside className="card contact-side">
          <h3 className="card-title">
            <Icon name="info" /> Coordonnées
          </h3>
          <ul className="contact-list">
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
        </aside>
      </div>
    </div>
  )
}

function Field({ label, error, hint, optional, children }: { label: string; error?: string; hint?: string; optional?: boolean; children: React.ReactNode }) {
  return (
    <label className={`field ${error ? 'invalid' : ''}`}>
      <span className="field-label">
        {label}
        {optional ? <em> (facultatif)</em> : <b aria-hidden="true"> *</b>}
        {hint && <small>{hint}</small>}
      </span>
      {children}
      {error && <span className="field-error">{error}</span>}
    </label>
  )
}
