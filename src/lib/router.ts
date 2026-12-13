import { useEffect, useState } from 'react'

// Tiny hash router: "#/recepty", "#/recepty/novy". Hash URLs work on
// GitHub Pages without server rewrites and survive reloads.

export type Route =
  | { name: 'napady' }
  | { name: 'vybrano' }
  | { name: 'tyden' }
  | { name: 'nakup' }
  | { name: 'recepty' }
  | { name: 'novy-recept' }

export function parseRoute(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  switch (parts[0]) {
    case 'napady':
    case 'vybrano':
    case 'tyden':
    case 'nakup':
      return { name: parts[0] }
    case 'recepty':
      if (parts[1] === 'novy') return { name: 'novy-recept' }
      return { name: 'recepty' }
    default:
      // Nápady (swipe) is not built yet; start on recipes.
      return { name: 'recepty' }
  }
}

export function routeHash(route: Route): string {
  if (route.name === 'novy-recept') return '#/recepty/novy'
  return '#/' + route.name
}

export function navigate(route: Route, opts: { replace?: boolean } = {}) {
  const hash = routeHash(route)
  if (opts.replace) history.replaceState(null, '', hash)
  else history.pushState(null, '', hash)
  window.dispatchEvent(new HashChangeEvent('hashchange'))
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseRoute(location.hash))
  useEffect(() => {
    const onChange = () => {
      setRoute(parseRoute(location.hash))
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    window.addEventListener('popstate', onChange)
    return () => {
      window.removeEventListener('hashchange', onChange)
      window.removeEventListener('popstate', onChange)
    }
  }, [])
  return route
}
