import { useEffect, useState } from 'react'

export function parseHash(hash) {
  const h = hash ?? ''
  if (h === '' || h === '#' || h === '#/') return { page: 'home' }
  if (h === '#/preview') return { page: 'preview' }
  if (h === '#/battle') return { page: 'battle' }
  const m = /^#\/lesson\/([a-z0-9-]+)$/.exec(h)
  if (m) return { page: 'lesson', id: m[1] }
  return { page: 'notFound' }
}

export function navigate(path, { replace = false } = {}) {
  const hash = '#' + path
  if (replace) {
    history.replaceState(null, '', hash)
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  } else {
    window.location.hash = hash
  }
}

export function useRoute() {
  const [route, setRoute] = useState(() => parseHash(window.location.hash))
  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}
