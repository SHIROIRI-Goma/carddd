import { useEffect, useState } from 'react'

export type Route =
  | { name: 'home' }
  | { name: 'card'; title: string }
  | { name: 'new'; title: string }
  | { name: 'edit'; title: string }
  | { name: 'settings' }

function parse(hash: string): Route {
  const [, kind, rest] = /^#\/([^/]*)\/?(.*)$/.exec(hash) ?? []
  const title = rest ? decodeURIComponent(rest).normalize('NFC') : ''
  switch (kind) {
    case 'c': return title ? { name: 'card', title } : { name: 'home' }
    case 'new': return { name: 'new', title }
    case 'edit': return title ? { name: 'edit', title } : { name: 'home' }
    case 'settings': return { name: 'settings' }
    default: return { name: 'home' }
  }
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parse(location.hash))
  useEffect(() => {
    const on = () => {
      setRoute(parse(location.hash))
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}

export const go = (hash: string) => {
  location.hash = hash
}
