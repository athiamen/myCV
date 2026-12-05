import { useEffect, useLayoutEffect, useRef } from 'react'
import ForceGraph from 'force-graph'
import GraphShell, { type EngineProps } from '../components/GraphShell'
import type { GLink, GNode } from '../lib/graph'
import { cssVar } from '../lib/theme'

const endId = (x: unknown) => (typeof x === 'object' && x ? (x as GNode).id : String(x))
const radius = (n: GNode) => Math.sqrt(n.val ?? 3) * 2.4

function Engine2D({ data, palette, hidden, selectedId, neighbourIds, onSelect, focus }: EngineProps) {
  const el = useRef<HTMLDivElement>(null)
  const fg = useRef<ForceGraph<GNode, GLink> | null>(null)
  // canvas callbacks read the latest UI state through this ref
  const state = useRef({ hidden, selectedId, neighbourIds, hover: null as string | null })
  const onSelectRef = useRef(onSelect)
  useLayoutEffect(() => {
    state.current = { ...state.current, hidden, selectedId, neighbourIds }
    onSelectRef.current = onSelect
  })

  useEffect(() => {
    const host = el.current!
    const text = cssVar('--text')
    const muted = cssVar('--muted')
    const linkCol = cssVar('--graph-link')
    const bg = cssVar('--graph-label-bg')

    const lit = (n: GNode) => {
      const s = state.current
      const active = s.hover ?? s.selectedId
      return !active || n.id === active || s.neighbourIds.has(n.id) || (s.hover !== null && n.id === s.hover)
    }

    const g = new ForceGraph<GNode, GLink>(host)
      .backgroundColor('rgba(0,0,0,0)')
      .nodeId('id')
      .nodeVal(n => n.val ?? 3)
      .nodeLabel(n => (n.detail ? `${n.name} — ${n.detail}` : n.name))
      .nodeVisibility(n => !state.current.hidden.has(n.group))
      .linkVisibility(l => {
        const h = state.current.hidden
        const s = l.source as unknown as GNode
        const t = l.target as unknown as GNode
        return !h.has(s.group) && !h.has(t.group)
      })
      .linkColor(l => {
        const s = state.current
        const active = s.hover ?? s.selectedId
        if (active && endId(l.source) !== active && endId(l.target) !== active) return 'rgba(128,128,128,0.08)'
        return l.kind === 'uses' ? palette.skill : linkCol
      })
      .linkLineDash(l => (l.kind === 'uses' ? [3, 3] : null))
      .linkWidth(l => {
        const a = state.current.hover ?? state.current.selectedId
        return a && (endId(l.source) === a || endId(l.target) === a) ? 2 : 0.8
      })
      .linkDirectionalParticles(l => {
        const a = state.current.hover ?? state.current.selectedId
        return a && (endId(l.source) === a || endId(l.target) === a) ? 2 : 0
      })
      .linkDirectionalParticleWidth(2.5)
      .nodeCanvasObject((n, ctx, scale) => {
        const r = radius(n)
        const on = lit(n)
        ctx.globalAlpha = on ? 1 : 0.15
        ctx.beginPath()
        ctx.arc(n.x!, n.y!, r, 0, 2 * Math.PI)
        ctx.fillStyle = palette[n.group]
        ctx.fill()
        if (n.id === state.current.selectedId) {
          ctx.lineWidth = 2 / scale
          ctx.strokeStyle = text
          ctx.stroke()
        }
        const important = n.group === 'person' || n.group === 'hub'
        const active = state.current.hover ?? state.current.selectedId
        if (important || scale > 1.8 || (active && on)) {
          const fs = (important ? 13 : 11) / scale
          ctx.font = `${important ? 600 : 400} ${fs}px Inter, system-ui, sans-serif`
          const label = n.name.length > 34 ? n.name.slice(0, 32) + '…' : n.name
          const w = ctx.measureText(label).width
          ctx.fillStyle = bg
          ctx.fillRect(n.x! - w / 2 - 2 / scale, n.y! + r + 1.5 / scale, w + 4 / scale, fs + 3 / scale)
          ctx.fillStyle = on ? text : muted
          ctx.textAlign = 'center'
          ctx.textBaseline = 'top'
          ctx.fillText(label, n.x!, n.y! + r + 3 / scale)
        }
        ctx.globalAlpha = 1
      })
      .nodePointerAreaPaint((n, color, ctx) => {
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.arc(n.x!, n.y!, radius(n) + 2, 0, 2 * Math.PI)
        ctx.fill()
      })
      .onNodeHover(n => {
        state.current.hover = n?.id ?? null
        host.style.cursor = n ? 'pointer' : 'default'
      })
      .onNodeClick(n => {
        onSelectRef.current(n)
        g.centerAt(n.x, n.y, 600)
        g.zoom(Math.max(g.zoom(), 2.2), 600)
      })
      .onBackgroundClick(() => onSelectRef.current(null))
      .cooldownTicks(200)
      .autoPauseRedraw(false)

    g.d3Force('charge')?.strength?.(-140)
    // frame the whole graph once the layout has settled (only the first time)
    let fitted = false
    g.onEngineStop(() => {
      if (!fitted) g.zoomToFit(700, 40)
      fitted = true
    })

    const ro = new ResizeObserver(() => g.width(host.clientWidth).height(host.clientHeight))
    ro.observe(host)
    fg.current = g
    return () => {
      ro.disconnect()
      g._destructor()
      fg.current = null
    }
  }, [palette])

  useEffect(() => {
    const g = fg.current
    if (!g) return
    g.graphData(data)
    const t = setTimeout(() => g.zoomToFit(700, 40), 2500)
    return () => clearTimeout(t)
  }, [data])

  useEffect(() => {
    if (!focus || !fg.current) return
    const n = data.nodes.find(n => n.id === focus.id)
    if (n?.x !== undefined) {
      fg.current.centerAt(n.x, n.y, 800)
      fg.current.zoom(3, 800)
    }
  }, [focus, data])

  return <div className="graph-canvas" ref={el} />
}

export default function Graph2D() {
  return <GraphShell Engine={Engine2D} hint="Survolez un nœud pour voir ses liens · cliquez pour le détail · molette pour zoomer · glissez pour déplacer." />
}
