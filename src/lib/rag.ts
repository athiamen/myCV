import { cv, fmtRange, labelOf } from './cv'

/* ======================================================================
   Client-side RAG (Retrieval-Augmented Generation) over the CV.

   1. Chunking   – the CV model is cut into small self-contained documents
                   (one per experience, project, skill, education, …).
   2. Indexing   – French-aware normalisation (accents, stop-words, light
                   stemming) + BM25 inverted index.
   3. Retrieval  – query expansion (synonyms FR/EN), fuzzy matching for
                   typos, BM25 ranking.
   4. Generation – an extractive answer is composed from the best sentences
                   of the top chunks, each one cited [n] with its source.

   Everything runs in the browser: no server, no API key — so it works on
   GitHub Pages.
   ====================================================================== */

export type Chunk = {
  id: string
  kind: string
  title: string
  subtitle?: string
  text: string
  route: string
}

export type Hit = { chunk: Chunk; score: number; matched: string[] }

export type AnswerPoint = { ref: number; title: string; text: string }

export type Answer = {
  query: string
  intro: string
  points: AnswerPoint[]
  sources: Hit[]
  terms: string[]
  found: boolean
}

/* ----------------------------- chunking ------------------------------ */

function buildChunks(): Chunk[] {
  const chunks: Chunk[] = []
  const skillNames = (ids: string[]) => ids.map(id => cv.skills[id]?.name).filter(Boolean).join(', ')

  chunks.push({
    id: 'profil',
    kind: 'Profil',
    title: `${cv.name} — ${cv.title}`,
    subtitle: cv.track,
    text: `${cv.name} est élève ingénieur en génie informatique à l'UTC et recherche un ${cv.title.toLowerCase()} (${cv.track}). ${cv.summary}`,
    route: '/cv/classique?focus=profil',
  })

  chunks.push({
    id: 'contact',
    kind: 'Contact',
    title: 'Coordonnées',
    text: `Email : ${cv.email}. Téléphone : ${cv.phone}. Ville : ${cv.city} (${cv.postalCode}), ${cv.country}. Pour contacter ou joindre Antoine, utiliser le formulaire de contact du site (message), écrire un mail ou appeler.`,
    route: '/contact',
  })

  for (const e of cv.experiences) {
    chunks.push({
      id: e.id,
      kind: 'Expérience',
      title: `${e.role} — ${e.org.name}`,
      subtitle: `${e.org.location ?? ''} · ${fmtRange(e.start, e.end)}`,
      text:
        `Expérience professionnelle : ${e.role} chez ${e.org.name}${e.org.short ? ` (${e.org.short})` : ''}, ${e.org.location ?? ''}, de ${fmtRange(e.start, e.end)}. ` +
        e.tasks.join(' ') +
        (e.skills.length ? ` Compétences mobilisées : ${skillNames(e.skills)}.` : ''),
      route: `/cv/classique?focus=${e.id}`,
    })
  }

  for (const ed of cv.education) {
    chunks.push({
      id: ed.id,
      kind: 'Formation',
      title: `${ed.name} — ${ed.org.short ?? ed.org.name}`,
      subtitle: `${ed.org.location ?? ''} · ${fmtRange(ed.start, ed.end)}`,
      text: `Formation, études : ${ed.name} à ${ed.org.name}, ${ed.org.location ?? ''} (${fmtRange(ed.start, ed.end)}). ${ed.description ?? ''} ${ed.honors ? `Obtenu avec ${ed.honors}.` : ''}`,
      route: `/cv/classique?focus=${ed.id}`,
    })
  }

  for (const a of cv.awards) {
    chunks.push({
      id: a.id,
      kind: 'Distinction',
      title: a.name,
      subtitle: fmtRange(a.start),
      text: `Distinction, bourse, prix : ${a.name} (${fmtRange(a.start)}). ${a.description ?? ''}`,
      route: `/cv/classique?focus=${a.id}`,
    })
  }

  for (const p of cv.projects) {
    chunks.push({
      id: p.id,
      kind: 'Projet',
      title: p.name,
      subtitle: p.domain,
      text:
        `Projet (${p.domain}) : ${p.name}. ${p.description} Technologies et mots-clés : ${p.keywords.join(', ')}.` +
        (p.skills.length ? ` Compétences : ${skillNames(p.skills)}.` : ''),
      route: `/projets?focus=${p.id}`,
    })
  }

  for (const cat of cv.skillCategories) {
    for (const s of cat.skills) {
      const uses = s.usedBy.map(labelOf)
      chunks.push({
        id: s.id,
        kind: 'Compétence',
        title: s.name,
        subtitle: cat.name,
        text:
          `Compétence ${cat.name.toLowerCase()} : ${s.name}. ` +
          (uses.length
            ? `${s.name} est utilisé dans : ${uses.join(' ; ')}.`
            : `${s.name} fait partie des compétences techniques d'Antoine.`),
        route: `/cv/competences?focus=${s.id}`,
      })
    }
    chunks.push({
      id: cat.id,
      kind: 'Compétences',
      title: cat.name,
      text: `Compétences — ${cat.name} : ${cat.skills.map(s => s.name).join(', ')}.`,
      route: '/cv/competences',
    })
  }

  chunks.push({
    id: 'langues',
    kind: 'Langues',
    title: 'Langues parlées',
    text: `Langues : ${cv.languages.map(l => `${l.name} (${l.level})`).join(', ')}. Antoine parle ${cv.languages.map(l => l.name.toLowerCase()).join(' et ')}.`,
    route: '/cv/classique?focus=langues',
  })

  chunks.push({
    id: 'interets',
    kind: 'Centres d’intérêt',
    title: 'Centres d’intérêt',
    text: `Centres d'intérêt, loisirs, hobbies : ${cv.interests.join(', ')}.`,
    route: '/cv/classique?focus=interets',
  })

  return chunks
}

/* --------------------------- text processing ------------------------- */

const STOP = new Set(
  `a au aux avec ce ces dans de des du elle en et eux il je la le les leur lui ma mais me meme mes moi mon ne nos notre nous on ou par pas pour qu que qui sa se ses son sur ta te tes toi ton tu un une vos votre vous c d j l m n s t y est sont ete etre avoir ai as avez ont fait faire quel quelle quels quelles quoi comment combien est-ce ce cet cette il-a t-il y-a the of and to in is are what which who how does do did his he has have antoine thiameny son sa ses moi peux peut-il donne dis montre liste`.split(
    /\s+/,
  ),
)

export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/œ/g, 'oe')
    .replace(/['’]/g, ' ')

const SUFFIXES = [
  'issements', 'issement', 'ations', 'ation', 'ements', 'ement', 'ances', 'ance', 'ences', 'ence',
  'ites', 'ite', 'iques', 'ique', 'ismes', 'isme', 'istes', 'iste', 'eurs', 'eur', 'euses', 'euse',
  'ables', 'able', 'ments', 'ment', 'ees', 'ee', 'es', 's', 'x', 'e',
]

export function stem(t: string) {
  if (t.length <= 4 || /\d/.test(t)) return t
  for (const suf of SUFFIXES) {
    if (t.endsWith(suf) && t.length - suf.length >= 4) return t.slice(0, -suf.length)
  }
  return t
}

export function tokenize(s: string) {
  return normalize(s)
    .split(/[^a-z0-9+#]+/)
    .filter(t => t && !STOP.has(t) && (t.length > 1 || t === 'c'))
}

const terms = (s: string) => tokenize(s).map(stem)

/** Query expansion: synonyms, English words, related notions. */
const SYNONYMS: Record<string, string> = {
  stage: 'stage assistant ingenieur epsf experience',
  stagiaire: 'stage assistant ingenieur',
  internship: 'stage experience',
  job: 'experience professionnelle',
  travail: 'experience professionnelle',
  emploi: 'experience professionnelle',
  boulot: 'experience professionnelle',
  entreprise: 'experience professionnelle',
  experience: 'experience professionnelle stage',
  work: 'experience professionnelle',
  ecole: 'formation utc etudes',
  etude: 'formation utc',
  etudes: 'formation utc',
  diplome: 'formation baccalaureat ingenieur',
  universite: 'formation utc',
  school: 'formation',
  education: 'formation',
  bac: 'baccalaureat',
  prepa: 'prepa integree',
  skill: 'competence',
  skills: 'competence',
  techno: 'technologie competence',
  technos: 'technologie competence',
  langage: 'langages competence',
  programmation: 'langages competence',
  coder: 'langages competence',
  projet: 'projet',
  projects: 'projet',
  project: 'projet',
  securite: 'cybersecurite cryptographie',
  security: 'cybersecurite cryptographie',
  cyber: 'cybersecurite',
  crypto: 'cryptographie',
  chiffrement: 'cryptographie',
  hacking: 'cybersecurite',
  robot: 'turtlebot automatique capteurs vehicule',
  robotique: 'turtlebot automatique capteurs vehicule',
  embarque: 'automatique capteurs',
  ia: 'intelligence artificielle',
  ai: 'intelligence artificielle',
  web: 'web react spring html javascript',
  site: 'web html react',
  frontend: 'react typescript javascript',
  backend: 'spring java go',
  mobile: 'mobile react native expo',
  android: 'mobile react native',
  jeu: 'jeu unity qt',
  jeux: 'jeu unity qt',
  game: 'jeu',
  vr: 'realite virtuelle',
  data: 'donnees analyse',
  donnee: 'donnees',
  bdd: 'base donnees sql',
  database: 'base donnees sql',
  sql: 'sql base donnees',
  rdf: 'sparql shacl',
  semantique: 'sparql shacl',
  distribue: 'systemes repartis',
  distributed: 'systemes repartis',
  cloud: 'docker',
  conteneur: 'docker',
  langue: 'langues francais anglais',
  langues: 'langues francais anglais',
  english: 'anglais',
  anglais: 'anglais langues',
  parle: 'langues',
  contact: 'email telephone contacter formulaire message',
  message: 'formulaire contact',
  ecrire: 'formulaire contact email',
  contacter: 'email telephone',
  joindre: 'email telephone',
  mail: 'email',
  courriel: 'email',
  tel: 'telephone',
  numero: 'telephone',
  phone: 'telephone',
  habite: 'ville compiegne',
  ville: 'ville compiegne',
  loisir: 'centres interet loisirs',
  loisirs: 'centres interet loisirs',
  hobby: 'centres interet loisirs',
  hobbies: 'centres interet loisirs',
  passion: 'centres interet loisirs',
  sport: 'escalade scoutisme',
  bourse: 'bourse fondation bouygues distinction marche',
  prix: 'distinction bourse',
  ferroviaire: 'epsf ferroviaire',
  train: 'ferroviaire epsf',
  qualite: 'qualite donnees',
  gestion: 'gestion projet',
  management: 'gestion projet',
  qui: 'profil',
  profil: 'profil',
  presente: 'profil',
  presentation: 'profil',
}

/* ------------------------------- index ------------------------------- */

type Doc = { chunk: Chunk; tf: Map<string, number>; len: number }

class Bm25Index {
  docs: Doc[]
  df = new Map<string, number>()
  avgLen: number
  vocab: string[]
  constructor(chunks: Chunk[]) {
    this.docs = chunks.map(chunk => {
      // title counts double: it is the most informative field
      const toks = terms(`${chunk.title} ${chunk.title} ${chunk.kind} ${chunk.subtitle ?? ''} ${chunk.text}`)
      const tf = new Map<string, number>()
      for (const t of toks) tf.set(t, (tf.get(t) ?? 0) + 1)
      for (const t of tf.keys()) this.df.set(t, (this.df.get(t) ?? 0) + 1)
      return { chunk, tf, len: toks.length }
    })
    this.avgLen = this.docs.reduce((a, d) => a + d.len, 0) / this.docs.length
    this.vocab = [...this.df.keys()]
  }

  idf(t: string) {
    const n = this.df.get(t) ?? 0
    return Math.log(1 + (this.docs.length - n + 0.5) / (n + 0.5))
  }

  /** Map unknown query terms to close vocabulary terms (prefix / 1 typo). */
  fuzzy(t: string): Array<[string, number]> {
    if (this.df.has(t)) return [[t, 1]]
    const out: Array<[string, number]> = []
    for (const v of this.vocab) {
      if (t.length >= 3 && v.startsWith(t)) out.push([v, 0.8])
      else if (t.length >= 5 && Math.abs(v.length - t.length) <= 1 && lev1(t, v)) out.push([v, 0.6])
    }
    return out.slice(0, 6)
  }

  search(query: string, k = 8): { hits: Hit[]; terms: string[] } {
    const raw = tokenize(query)
    const weighted = new Map<string, number>()
    const add = (t: string, w: number) => weighted.set(t, Math.max(weighted.get(t) ?? 0, w))
    for (const r of raw) add(stem(r), 1)
    // synonyms are looked up on every word, stop-words included ("qui es-tu ?")
    for (const r of normalize(query).split(/[^a-z0-9+#]+/).filter(Boolean)) {
      const syn = SYNONYMS[r] ?? SYNONYMS[stem(r)]
      if (syn) for (const s of terms(syn)) add(s, raw.length ? 0.55 : 1)
    }
    const expanded = new Map<string, number>()
    for (const [t, w] of weighted)
      for (const [v, fw] of this.fuzzy(t)) expanded.set(v, Math.max(expanded.get(v) ?? 0, w * fw))

    const k1 = 1.2
    const b = 0.75
    const hits: Hit[] = []
    for (const d of this.docs) {
      let score = 0
      const matched: string[] = []
      for (const [t, w] of expanded) {
        const f = d.tf.get(t)
        if (!f) continue
        score += w * this.idf(t) * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * d.len) / this.avgLen)))
        matched.push(t)
      }
      if (score > 0) hits.push({ chunk: d.chunk, score, matched })
    }
    hits.sort((a, b) => b.score - a.score)
    return { hits: hits.slice(0, k), terms: [...expanded.keys()] }
  }
}

function lev1(a: string, b: string) {
  // true when the (Damerau) edit distance is <= 1
  if (a === b) return true
  let i = 0
  while (i < a.length && i < b.length && a[i] === b[i]) i++
  if (a.length === b.length)
    // one substitution, or two swapped letters ("pyhton" -> "python")
    return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
  if (a.length + 1 === b.length) return a.slice(i) === b.slice(i + 1)
  if (a.length === b.length + 1) return a.slice(i + 1) === b.slice(i)
  return false
}

export const chunks = buildChunks()
export const index = new Bm25Index(chunks)

export const search = (q: string, k?: number) => index.search(q, k)

/* ----------------------------- generation ----------------------------- */

const sentences = (t: string) =>
  t
    // split on sentence ends only (not on "sept. 2025": a digit follows)
    .split(/(?<=[.!?])\s+(?=[A-ZÀ-Ý])/)
    .map(s => s.trim())
    .filter(Boolean)

function bestSentences(text: string, qTerms: Set<string>, max = 2) {
  const sc = sentences(text).map((s, i) => ({
    s,
    i,
    score: terms(s).filter(t => qTerms.has(t)).length + (i === 0 ? 0.3 : 0),
  }))
  return sc
    .filter(x => x.score > 0.3)
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .sort((a, b) => a.i - b.i)
    .map(x => x.s)
}

export function answer(query: string): Answer {
  const { hits, terms: qt } = search(query, 8)
  const qTerms = new Set(qt)
  if (!hits.length) {
    return {
      query,
      intro:
        "Je n'ai rien trouvé dans le CV qui corresponde à cette question. Essayez avec d'autres mots : « stage », « projets web », « cybersécurité », « langues », « contact »…",
      points: [],
      sources: [],
      terms: qt,
      found: false,
    }
  }

  // keep hits that are reasonably close to the best one
  const top = hits[0].score
  const kept = hits.filter(h => h.score >= top * 0.45).slice(0, 4)

  const points: AnswerPoint[] = kept.map((h, i) => {
    const best = bestSentences(h.chunk.text, qTerms)
    return {
      ref: i + 1,
      title: h.chunk.title + (h.chunk.subtitle ? ` (${h.chunk.subtitle.replace(/^ · /, '')})` : ''),
      text: (best.length ? best : sentences(h.chunk.text).slice(0, 1)).join(' '),
    }
  })

  const kinds = [...new Set(kept.map(h => h.chunk.kind))]
  const intro =
    kept.length === 1
      ? `D'après le CV, voici l'élément le plus pertinent (${kinds[0].toLowerCase()}) :`
      : `D'après le CV, ${kept.length} éléments répondent à votre question (${kinds.map(k => k.toLowerCase()).join(', ')}) :`

  return { query, intro, points, sources: kept, terms: qt, found: true }
}

export const SUGGESTIONS = [
  'Quel est son dernier stage ?',
  'Quels projets en cybersécurité ?',
  'Où a-t-il fait ses études ?',
  'Projets web et mobile',
  'Quelles langues parle-t-il ?',
  'Utilise-t-il Docker ou Go ?',
  'Comment le contacter ?',
  'Robotique et capteurs',
]
