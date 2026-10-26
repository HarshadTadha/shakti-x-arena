/** Warm up a page's code when the visitor hovers / touches a link, so clicking feels instant. */
const loaders: Record<string, () => Promise<unknown>> = {
  '/zones': () => import('../pages/SitePages'),
  '/games': () => import('../pages/SitePages'),
  '/pricing': () => import('../pages/SitePages'),
  '/gallery': () => import('../pages/SitePages'),
  '/about': () => import('../pages/SitePages'),
  '/contact': () => import('../pages/SitePages'),
  '/book': () => import('../pages/Book'),
  '/virtual-pc': () => import('../pc/VirtualPC'),
}
const done = new Set<string>()

export function prefetch(path: string) {
  const key = path.split('?')[0].replace(/\/$/, '') || '/'
  const fn = loaders[key] ?? (key.startsWith('/zones/') ? () => import('../pages/ZoneDetail') : undefined)
  if (!fn || done.has(key)) return
  done.add(key)
  fn().catch(() => done.delete(key))
}

/** After the first page has settled, quietly preload the most-visited pages. */
export function prefetchIdle() {
  const run = () => ['/zones', '/book', '/games'].forEach(prefetch)
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }
  if (w.requestIdleCallback) w.requestIdleCallback(run, { timeout: 5000 })
  else setTimeout(run, 3000)
}
