import { cv, fmtRange, toYear } from '../lib/cv'
import { href } from '../lib/router'

type Ev = { id: string; lane: number; title: string; sub: string; start: number; end: number; range: string; kind: string; route: string }

const LANES = ['Formation', 'Expériences', 'Distinctions']

function events(): Ev[] {
  const ev: Ev[] = []
  for (const e of cv.education)
    ev.push({
      id: e.id,
      lane: 0,
      title: e.name,
      sub: e.org.short ?? e.org.name,
      start: toYear(e.start ?? e.end),
      end: toYear(e.end, true),
      range: fmtRange(e.start, e.end),
      kind: 'education',
      route: `/cv/classique?focus=${e.id}`,
    })
  for (const e of cv.experiences)
    ev.push({
      id: e.id,
      lane: 1,
      title: e.role,
      sub: e.org.short ?? e.org.name,
      start: toYear(e.start),
      end: toYear(e.end, true),
      range: fmtRange(e.start, e.end),
      kind: 'experience',
      route: `/cv/classique?focus=${e.id}`,
    })
  for (const a of cv.awards)
    ev.push({ id: a.id, lane: 2, title: a.name, sub: '', start: toYear(a.start), end: toYear(a.start, true), range: fmtRange(a.start), kind: 'award', route: `/cv/classique?focus=${a.id}` })
  return ev
}

export default function Timeline() {
  const ev = events()
  const y0 = Math.floor(Math.min(...ev.map(e => e.start)))
  const y1 = Math.ceil(Math.max(...ev.map(e => e.end)))
  const W = 1000
  const L = 120
  const laneH = 64
  const H = 40 + LANES.length * laneH
  const x = (y: number) => L + ((y - y0) / (y1 - y0)) * (W - L - 20)
  const years = Array.from({ length: y1 - y0 + 1 }, (_, i) => y0 + i)

  // stack overlapping bars of the same lane
  const rows = new Map<string, number>()
  for (let lane = 0; lane < LANES.length; lane++) {
    const ends: number[] = []
    for (const e of ev.filter(e => e.lane === lane).sort((a, b) => a.start - b.start)) {
      let r = ends.findIndex(end => end <= e.start)
      if (r === -1) r = ends.push(0) - 1
      ends[r] = e.end
      rows.set(e.id, r)
    }
  }

  const sorted = [...ev].sort((a, b) => b.end - a.end || b.start - a.start)

  return (
    <div className="timeline">
      <div className="card gantt-card">
        <h3 className="card-title">Frise {y0} – {y1}</h3>
        <svg viewBox={`0 0 ${W} ${H}`} className="gantt" role="img" aria-label="Frise chronologique">
          {years.map(y => (
            <g key={y}>
              <line x1={x(y)} x2={x(y)} y1={20} y2={H} className="grid" />
              <text x={x(y)} y={14} className="year">
                {y}
              </text>
            </g>
          ))}
          {LANES.map((l, i) => (
            <text key={l} x={8} y={40 + i * laneH + laneH / 2} className="lane">
              {l}
            </text>
          ))}
          {ev.map(e => {
            const r = rows.get(e.id) ?? 0
            const y = 30 + e.lane * laneH + 6 + r * 26
            const w = Math.max(x(e.end) - x(e.start), 10)
            return (
              <a key={e.id} href={href(e.route)}>
                <g className={`bar ${e.kind}`}>
                  <rect x={x(e.start)} y={y} width={w} height={22} rx={7} />
                  <title>{`${e.title} — ${e.range}`}</title>
                  {w > 90 && (
                    <text x={x(e.start) + 8} y={y + 15}>
                      {e.sub || e.title}
                    </text>
                  )}
                </g>
              </a>
            )
          })}
        </svg>
      </div>

      <ol className="vtl">
        {sorted.map(e => (
          <li key={e.id} className={e.kind}>
            <span className="vtl-dot" />
            <a className="card vtl-card" href={href(e.route)}>
              <span className="date">{e.range}</span>
              <b>{e.title}</b>
              {e.sub && <span className="muted">{e.sub}</span>}
            </a>
          </li>
        ))}
      </ol>
    </div>
  )
}
