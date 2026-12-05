import { useEffect, useLayoutEffect, useRef } from 'react'
import ForceGraph3D, { type ForceGraph3DInstance } from '3d-force-graph'
import SpriteText from 'three-spritetext'
import GraphShell, { type EngineProps } from '../components/GraphShell'
import type { GLink, GNode } from '../lib/graph'
import { cssVar } from '../lib/theme'

const endId = (x: unknown) => (typeof x === 'object' && x ? (x as GNode).id : String(x))

function Engine3D({ data, palette, hidden, selectedId, neighbourIds, onSelect, focus }: EngineProps) {
  const el = useRef<HTMLDivElement>(null)
  const fg = useRef<ForceGraph3DInstance<GNode, GLink> | null>(null)
  const state = useRef({ hidden, selectedId, neighbourIds })
  const onSelectRef = useRef(onSelect)
  useLayoutEffect(() => {
    state.current = { hidden, selectedId, neighbourIds }
    onSelectRef.current = onSelect
  })

  const flyTo = (n: GNode) => {
    const g = fg.current
    if (!g || n.x === undefined) return
    const d = 90
    const ratio = 1 + d / Math.max(1, Math.hypot(n.x, n.y ?? 0, n.z ?? 0))
    g.cameraPosition({ x: n.x * ratio, y: (n.y ?? 0) * ratio, z: (n.z ?? 0) * ratio }, { x: n.x, y: n.y ?? 0, z: n.z ?? 0 }, 1400)
  }

  useEffect(() => {
    const host = el.current!
    const text = cssVar('--text')
    const linkCol = cssVar('--graph-link')
    const lit = (id: string) => {
      const s = state.current
      return !s.selectedId || id === s.selectedId || s.neighbourIds.has(id)
    }

    const g = new ForceGraph3D(host, { controlType: 'orbit' }) as unknown as ForceGraph3DInstance<GNode, GLink>
    g.backgroundColor('rgba(0,0,0,0)')
      .showNavInfo(false)
      .nodeId('id')
      .nodeVal(n => n.val ?? 3)
      .nodeLabel(n => `<div class="g3-tip"><b>${n.name}</b>${n.detail ? `<br/>${n.detail}` : ''}</div>`)
      .nodeColor(n => (lit(n.id) ? palette[n.group] : 'rgba(120,120,140,0.25)'))
      .nodeOpacity(0.95)
      .nodeResolution(16)
      .nodeVisibility(n => !state.current.hidden.has(n.group))
      .linkVisibility(l => {
        const h = state.current.hidden
        return !h.has((l.source as unknown as GNode).group) && !h.has((l.target as unknown as GNode).group)
      })
      .nodeThreeObjectExtend(true)
      .nodeThreeObject(n => {
        if (n.group !== 'person' && n.group !== 'hub') return null as unknown as never
        const sp = new SpriteText(n.name, n.group === 'person' ? 7 : 5, text)
        sp.fontWeight = '600'
        sp.position.y = -(Math.cbrt(n.val ?? 3) * 4 + 4)
        return sp
      })
      .linkColor(l => {
        const s = state.current.selectedId
        if (s && endId(l.source) !== s && endId(l.target) !== s) return 'rgba(128,128,128,0.08)'
        return l.kind === 'uses' ? palette.skill : linkCol
      })
      .linkOpacity(0.55)
      .linkWidth(l => (state.current.selectedId && (endId(l.source) === state.current.selectedId || endId(l.target) === state.current.selectedId) ? 1.6 : 0.4))
      .linkDirectionalParticles(l => (l.kind === 'uses' ? 2 : 0))
      .linkDirectionalParticleWidth(1.6)
      .linkDirectionalParticleColor(() => palette.skill)
      .onNodeClick(n => {
        onSelectRef.current(n)
        flyTo(n)
      })
      .onBackgroundClick(() => onSelectRef.current(null))
      .cooldownTicks(150)

    // frame the whole graph once the layout has settled (only the first time)
    let fitted = false
    g.onEngineStop(() => {
      if (!fitted) g.zoomToFit(800, 30)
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
    fg.current?.graphData(data)
  }, [data])

  // refresh colours / visibility when the selection or filters change
  useEffect(() => {
    const g = fg.current
    if (!g) return
    g.nodeColor(g.nodeColor()).linkColor(g.linkColor()).linkWidth(g.linkWidth()).nodeVisibility(g.nodeVisibility()).linkVisibility(g.linkVisibility())
  }, [selectedId, hidden])

  useEffect(() => {
    if (!focus) return
    const n = data.nodes.find(n => n.id === focus.id)
    if (n) flyTo(n)
  }, [focus, data])

  return <div className="graph-canvas" ref={el} />
}

export default function Graph3D() {
  return <GraphShell Engine={Engine3D} hint="Glissez pour tourner · clic droit pour déplacer · molette pour zoomer · cliquez sur un nœud pour vous en approcher." />
}
