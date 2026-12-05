import { Fragment } from 'react'
import { normalize, stem } from '../lib/rag'

/** Highlights words of `text` whose stem matches one of the search terms. */
export default function Highlight({ text, terms }: { text: string; terms: string[] }) {
  if (!terms.length) return <>{text}</>
  const set = new Set(terms)
  const parts = text.split(/([\p{L}\p{N}+#]+)/u)
  return (
    <>
      {parts.map((p, i) => {
        const n = normalize(p)
        const hit = n.length > 1 && (set.has(stem(n)) || set.has(n))
        return hit ? <mark key={i}>{p}</mark> : <Fragment key={i}>{p}</Fragment>
      })}
    </>
  )
}
