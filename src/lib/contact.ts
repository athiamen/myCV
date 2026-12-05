/* Contact form delivery.
   GitHub Pages is static (no server), so messages are relayed by FormSubmit
   (https://formsubmit.co), a free service that forwards form posts by email.

   The recipient comes from the environment variable VITE_CONTACT_EMAIL:
     - locally: file .env.local (git-ignored, see .env.example)
     - on GitHub Pages: repository secret CONTACT_EMAIL (see deploy workflow)
   First message ever: FormSubmit sends an ACTIVATION e-mail to that address.
   After activating, you can replace the address with the random alias
   FormSubmit gives you, so the real address never appears in the site.       */
export const CONTACT_TARGET = (import.meta.env.VITE_CONTACT_EMAIL ?? '').trim()
export const CONTACT_CONFIGURED = CONTACT_TARGET.length > 0

export type ContactMessage = {
  lastName: string
  firstName: string
  email: string
  phone: string
  message: string
}

export async function sendContactMessage(m: ContactMessage, honeypot: string) {
  if (!CONTACT_CONFIGURED) throw new Error('formulaire non configuré : VITE_CONTACT_EMAIL manquant')
  const res = await fetch(`https://formsubmit.co/ajax/${CONTACT_TARGET}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      Nom: m.lastName,
      Prénom: m.firstName,
      email: m.email, // FormSubmit uses this field as "Reply-To"
      Téléphone: m.phone || '—',
      Message: m.message,
      _subject: `Nouveau message de ${m.firstName} ${m.lastName} via votre site CV`,
      _template: 'table',
      _honey: honeypot, // anti-spam: bots fill this hidden field, humans don't
    }),
  })
  const data = (await res.json().catch(() => ({}))) as { success?: string | boolean; message?: string }
  if (!res.ok || String(data.success) !== 'true') {
    throw new Error(data.message || `Erreur ${res.status}`)
  }
}
