import { useEffect, useState } from 'react'

/* Hash router: works on GitHub Pages without any server configuration.
   URL shape:  #/cv/graphe-2d?focus=p_crypto                              */

export type Route = { path: string; params: URLSearchParams }

const parse = (): Route => {
  const raw = window.location.hash.replace(/^#/, '') || '/'
  const [path, qs] = raw.split('?')
  return { path: path.replace(/\/+$/, '') || '/', params: new URLSearchParams(qs ?? '') }
}

export function useRoute() {
  const [route, setRoute] = useState(parse)
  useEffect(() => {
    const on = () => setRoute(parse())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}

export const href = (to: string) => `#${to.startsWith('/') ? to : '/' + to}`

export function navigate(to: string) {
  window.location.hash = href(to)
}
