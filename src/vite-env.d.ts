/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Address (or FormSubmit alias) receiving the contact form messages — see .env.example */
  readonly VITE_CONTACT_EMAIL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
