import { NS, compact, cv, data, fmtRange, shortId } from './cv'
import { cssVar } from './theme'

export type GNode = {
  id: string
  name: string
  group: Group
  detail?: string
  route?: string
  val?: number
  // set by the force engine
  x?: number
  y?: number
  z?: number
}
export type GLink = { source: string; target: string; label: string; kind?: 'uses' | 'struct' }
export type GraphData = { nodes: GNode[]; links: GLink[] }

export const GROUPS = {
  person: 'Personne',
  hub: 'Rubrique',
  experience: 'Expérience',
  education: 'Formation',
  org: 'Organisation',
  project: 'Projet',
  skill: 'Compétence',
  language: 'Langue',
  interest: 'Intérêt',
  award: 'Distinction',
  // raw RDF mode
  iri: 'Ressource (IRI)',
  blank: 'Nœud anonyme',
  literal: 'Littéral',
  class: 'Classe',
} as const
export type Group = keyof typeof GROUPS

export const groupColor = (g: Group) => cssVar(`--g-${g}`) || '#888'

/* ---------------- semantic graph: what a recruiter wants to see ---------------- */

export function semanticGraph(): GraphData {
  const nodes: GNode[] = []
  const links: GLink[] = []
  const seen = new Set<string>()
  const node = (n: GNode) => {
    if (!seen.has(n.id)) {
      seen.add(n.id)
      nodes.push(n)
    }
  }
  const link = (source: string, target: string, label: string, kind: GLink['kind'] = 'struct') =>
    links.push({ source, target, label, kind })

  node({ id: 'me', name: cv.name, group: 'person', val: 28, detail: `${cv.title} — ${cv.track}`, route: '/cv/classique?focus=profil' })

  const hubs: Array<[string, string]> = [
    ['hub_exp', 'Expériences'],
    ['hub_edu', 'Formation'],
    ['hub_proj', 'Projets'],
    ['hub_skill', 'Compétences'],
    ['hub_lang', 'Langues'],
    ['hub_int', 'Centres d’intérêt'],
  ]
  for (const [id, name] of hubs) {
    node({ id, name, group: 'hub', val: 12 })
    link('me', id, name)
  }

  for (const e of cv.experiences) {
    node({ id: e.id, name: e.role, group: 'experience', val: 9, detail: `${e.org.name} · ${fmtRange(e.start, e.end)}`, route: `/cv/classique?focus=${e.id}` })
    link('hub_exp', e.id, 'expérience')
    node({ id: 'org_' + e.org.id, name: e.org.short ?? e.org.name, group: 'org', val: 5, detail: `${e.org.name} — ${e.org.location ?? ''}` })
    link(e.id, 'org_' + e.org.id, 'chez')
    for (const s of e.skills) link(e.id, s, 'mobilise', 'uses')
  }

  for (const ed of cv.education) {
    node({ id: ed.id, name: ed.name, group: 'education', val: 9, detail: `${ed.org.name} · ${fmtRange(ed.start, ed.end)}`, route: `/cv/classique?focus=${ed.id}` })
    link('hub_edu', ed.id, 'formation')
    node({ id: 'org_' + ed.org.id, name: ed.org.short ?? ed.org.name, group: 'org', val: 5, detail: `${ed.org.name} — ${ed.org.location ?? ''}` })
    link(ed.id, 'org_' + ed.org.id, 'à')
  }

  for (const a of cv.awards) {
    node({ id: a.id, name: a.name, group: 'award', val: 7, detail: a.description, route: `/cv/classique?focus=${a.id}` })
    link('hub_edu', a.id, 'distinction')
  }

  for (const cat of cv.skillCategories) {
    node({ id: cat.id, name: cat.name, group: 'hub', val: 8 })
    link('hub_skill', cat.id, 'catégorie')
    for (const s of cat.skills) {
      node({
        id: s.id,
        name: s.name,
        group: 'skill',
        val: 3 + s.usedBy.length * 1.5,
        detail: s.usedBy.length ? `Utilisée dans ${s.usedBy.length} projet(s)/expérience(s)` : cat.name,
        route: `/cv/competences?focus=${s.id}`,
      })
      link(cat.id, s.id, 'compétence')
    }
  }

  for (const p of cv.projects) {
    node({ id: p.id, name: p.name, group: 'project', val: 6, detail: `${p.domain} — ${p.description}`, route: `/projets?focus=${p.id}` })
    link('hub_proj', p.id, 'projet')
    for (const s of p.skills) link(p.id, s, 'utilise', 'uses')
  }

  for (const l of cv.languages) {
    node({ id: l.id, name: `${l.name} · ${l.level}`, group: 'language', val: 5 })
    link('hub_lang', l.id, 'langue')
  }
  cv.interests.forEach((it, i) => {
    node({ id: 'int_' + i, name: it, group: 'interest', val: 4 })
    link('hub_int', 'int_' + i, 'intérêt')
  })

  return { nodes, links }
}

/* ---------------- raw RDF graph: every triple of cv.ttl ---------------- */

export function rdfGraph(): GraphData {
  const nodes = new Map<string, GNode>()
  const links: GLink[] = []
  const classes = new Set(data.quads.filter(q => q.predicate.value.endsWith('#type')).map(q => q.object.value))
  let litCount = 0

  const termNode = (t: { termType: string; value: string }) => {
    if (t.termType === 'Literal') {
      const id = `lit_${litCount++}`
      const v = t.value.length > 48 ? t.value.slice(0, 45) + '…' : t.value
      nodes.set(id, { id, name: `"${v}"`, group: 'literal', val: 1.5, detail: t.value })
      return id
    }
    const id = t.termType === 'BlankNode' ? `_:${t.value}` : t.value
    if (!nodes.has(id)) {
      const group: Group = t.termType === 'BlankNode' ? 'blank' : classes.has(t.value) ? 'class' : 'iri'
      const local = shortId(t.value)
      const known = data.cv.projects.some(p => p.id === local)
        ? `/projets?focus=${local}`
        : data.cv.skills[local]
          ? `/cv/competences?focus=${local}`
          : undefined
      nodes.set(id, { id, name: t.termType === 'BlankNode' ? '[ ]' : compact(t.value), group, val: group === 'class' ? 5 : 3, detail: t.value, route: known })
    }
    return id
  }

  for (const q of data.quads) {
    const s = termNode(q.subject)
    const o = termNode(q.object)
    links.push({ source: s, target: o, label: compact(q.predicate.value) })
  }
  const me = nodes.get(NS.cv + 'me')
  if (me) me.val = 14
  return { nodes: [...nodes.values()], links }
}

export function neighbours(g: GraphData) {
  const m = new Map<string, Set<string>>()
  const id = (x: unknown) => (typeof x === 'object' && x ? (x as GNode).id : String(x))
  for (const l of g.links) {
    const s = id(l.source)
    const t = id(l.target)
    if (!m.has(s)) m.set(s, new Set())
    if (!m.has(t)) m.set(t, new Set())
    m.get(s)!.add(t)
    m.get(t)!.add(s)
  }
  return m
}
