import { Parser, Store, type Quad, type Term } from 'n3'
import cvTtl from '../data/cv.ttl?raw'

/* ------------------------------------------------------------------ */
/*  Typed CV model built from the Turtle file (single source of truth) */
/* ------------------------------------------------------------------ */

export const NS = {
  cv: 'https://athiamen.github.io/myCV/ns#',
  schema: 'http://schema.org/',
  rdf: 'http://www.w3.org/1999/02/22-rdf-syntax-ns#',
  vcard: 'http://www.w3.org/2006/vcard/ns#',
}

export const PREFIXES: Record<string, string> = {
  cv: NS.cv,
  schema: NS.schema,
  rdf: NS.rdf,
  vcard: NS.vcard,
  foaf: 'http://xmlns.com/foaf/0.1/',
  dct: 'http://purl.org/dc/terms/',
  xsd: 'http://www.w3.org/2001/XMLSchema#',
}

export type Org = { id: string; name: string; short?: string; location?: string; logo?: string }

export type Skill = {
  id: string
  name: string
  categoryId: string
  categoryName: string
  order: number
  /** ids of projects / experiences using this skill */
  usedBy: string[]
}

export type SkillCategory = { id: string; name: string; order: number; skills: Skill[] }

export type Experience = {
  id: string
  role: string
  org: Org
  start?: string
  end?: string
  tasks: string[]
  skills: string[]
}

export type Education = {
  id: string
  name: string
  org: Org
  start?: string
  end?: string
  description?: string
  honors?: string
}

export type Award = { id: string; name: string; start?: string; description?: string }

export type Project = {
  id: string
  name: string
  description: string
  keywords: string[]
  domain: string
  skills: string[]
}

export type Language = { id: string; name: string; level: string }

export type CV = {
  name: string
  givenName: string
  familyName: string
  title: string
  track: string
  summary: string
  photo: string
  phone: string
  email: string
  city: string
  postalCode: string
  country: string
  interests: string[]
  languages: Language[]
  education: Education[]
  experiences: Experience[]
  awards: Award[]
  projects: Project[]
  skillCategories: SkillCategory[]
  skills: Record<string, Skill>
  modified?: string
}

/** Short id from an IRI: https://…/ns#we_epsf -> we_epsf */
export const shortId = (iri: string) => iri.replace(/^.*[#/]/, '')

/** Compact an IRI using the known prefixes (schema:name …) */
export function compact(iri: string) {
  for (const [p, ns] of Object.entries(PREFIXES)) if (iri.startsWith(ns)) return `${p}:${iri.slice(ns.length)}`
  return iri
}

function load() {
  const parser = new Parser({ baseIRI: NS.cv })
  const store = new Store(parser.parse(cvTtl))
  const lists = store.extractLists({ remove: false }) as Record<string, Term[]>

  const iri = (local: string, ns = NS.cv) => ns + local
  const objs = (s: string | Term, p: string): Term[] => store.getObjects(s, p, null)
  const lit = (s: string | Term, p: string) => objs(s, p)[0]?.value ?? ''
  const order = (s: string) => Number(lit(s, NS.cv + 'order') || 999)
  const S = (local: string) => iri(local, NS.schema)
  const C = (local: string) => iri(local, NS.cv)

  const orgCache = new Map<string, Org>()
  const org = (id: string): Org => {
    if (!orgCache.has(id)) {
      orgCache.set(id, {
        id: shortId(id),
        name: lit(id, S('name')),
        short: lit(id, S('alternateName')) || undefined,
        location: lit(id, S('location')) || undefined,
        logo: lit(id, S('logo')) || undefined,
      })
    }
    return orgCache.get(id)!
  }

  const listOf = (s: string, p: string) => {
    const head = objs(s, p)[0]
    if (!head) return []
    return (lists[head.value] ?? []).map(t => t.value)
  }

  const me = C('me')
  const byOrder = (a: string, b: string) => order(a) - order(b)

  // Skills
  const skills: Record<string, Skill> = {}
  const catIds = store.getSubjects(iri('type', NS.rdf), C('SkillCategory'), null).map(t => t.value).sort(byOrder)
  const skillCategories: SkillCategory[] = catIds.map(cid => ({
    id: shortId(cid),
    name: lit(cid, S('name')),
    order: order(cid),
    skills: [],
  }))
  for (const sid of store.getSubjects(iri('type', NS.rdf), C('Skill'), null).map(t => t.value).sort(byOrder)) {
    const catIri = objs(sid, C('category'))[0]?.value ?? ''
    const cat = skillCategories.find(c => c.id === shortId(catIri))
    const sk: Skill = {
      id: shortId(sid),
      name: lit(sid, S('name')),
      categoryId: cat?.id ?? '',
      categoryName: cat?.name ?? '',
      order: order(sid),
      usedBy: store.getSubjects(C('usesSkill'), sid, null).map(t => shortId(t.value)),
    }
    skills[sk.id] = sk
    cat?.skills.push(sk)
  }
  const skillIds = (s: string) => objs(s, C('usesSkill')).map(t => shortId(t.value))

  const address: Term | string = objs(me, S('address'))[0] ?? ''

  const cv: CV = {
    name: lit(me, S('name')),
    givenName: lit(me, S('givenName')),
    familyName: lit(me, S('familyName')),
    title: lit(me, S('jobTitle')),
    track: lit(me, C('track')),
    summary: lit(me, S('description')),
    photo: lit(me, S('image')),
    phone: lit(me, S('telephone')),
    email: lit(me, S('email')),
    city: lit(address, NS.vcard + 'locality'),
    postalCode: lit(address, NS.vcard + 'postal-code'),
    country: lit(address, NS.vcard + 'country-name'),
    interests: objs(me, C('interest')).map(t => t.value),
    languages: objs(me, S('knowsLanguage'))
      .map(t => t.value)
      .sort(byOrder)
      .map(l => ({ id: shortId(l), name: lit(l, S('name')), level: lit(l, C('proficiency')) })),
    education: objs(me, C('hasEducation'))
      .map(t => t.value)
      .sort(byOrder)
      .map(e => ({
        id: shortId(e),
        name: lit(e, S('name')),
        org: org(objs(e, S('provider'))[0]?.value ?? ''),
        start: lit(e, S('startDate')) || undefined,
        end: lit(e, S('endDate')) || undefined,
        description: lit(e, S('description')) || undefined,
        honors: lit(e, C('honors')) || undefined,
      })),
    experiences: objs(me, C('hasExperience'))
      .map(t => t.value)
      .sort(byOrder)
      .map(e => ({
        id: shortId(e),
        role: lit(e, S('roleName')),
        org: org(objs(e, S('memberOf'))[0]?.value ?? ''),
        start: lit(e, S('startDate')) || undefined,
        end: lit(e, S('endDate')) || undefined,
        tasks: listOf(e, C('tasks')),
        skills: skillIds(e),
      })),
    awards: objs(me, C('hasAward')).map(t => ({
      id: shortId(t.value),
      name: lit(t.value, S('name')),
      start: lit(t.value, S('startDate')) || undefined,
      description: lit(t.value, S('description')) || undefined,
    })),
    projects: objs(me, C('hasProject'))
      .map(t => t.value)
      .sort(byOrder)
      .map(p => ({
        id: shortId(p),
        name: lit(p, S('name')),
        description: lit(p, S('description')),
        keywords: lit(p, S('keywords'))
          .split(',')
          .map(k => k.trim())
          .filter(Boolean),
        domain: lit(p, C('domain')),
        skills: skillIds(p),
      })),
    skillCategories,
    skills,
    modified: lit(me, 'http://purl.org/dc/terms/modified') || undefined,
  }

  // RDF list cells (rdf:first / rdf:rest) are noise for the explorers: hide them.
  const quads: Quad[] = store
    .getQuads(null, null, null, null)
    .filter(q => q.predicate.value !== NS.rdf + 'first' && q.predicate.value !== NS.rdf + 'rest')

  return { cv, store, quads, lists, ttl: cvTtl }
}

export const data = load()
export const cv = data.cv

/* ---------------------------- formatting ---------------------------- */

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']

export function fmtDate(d?: string) {
  if (!d) return ''
  const [y, m] = d.split('-')
  return m ? `${MONTHS[Number(m) - 1]} ${y}` : y
}

export function fmtRange(start?: string, end?: string) {
  if (start && end) return `${fmtDate(start)} – ${fmtDate(end)}`
  return fmtDate(end || start)
}

/** Fractional year, used by the timeline: "2025-09" -> 2025.67 */
export function toYear(d?: string, endOfPeriod = false) {
  if (!d) return NaN
  const [y, m] = d.split('-').map(Number)
  if (!m) return y + (endOfPeriod ? 0.99 : 0)
  return y + (m - 1 + (endOfPeriod ? 1 : 0)) / 12
}

export const findById = (id: string) =>
  cv.projects.find(p => p.id === id) ??
  cv.experiences.find(e => e.id === id) ??
  cv.education.find(e => e.id === id)

export const labelOf = (id: string) => {
  const it = findById(id)
  if (!it) return cv.skills[id]?.name ?? id
  return 'role' in it ? `${it.role} — ${it.org.short ?? it.org.name}` : it.name
}
