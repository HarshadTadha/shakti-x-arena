import { lazy, type ComponentType } from 'react'

const KEY = 'sxa-chunk-reload'

/**
 * React.lazy that survives redeploys: if a visitor still has the old page open and the
 * old code files were replaced, the import fails — we reload once to fetch the new version
 * instead of leaving them stuck on a loading screen.
 */
export function lazyRetry<T extends ComponentType<any>>(factory: () => Promise<{ default: T }>) { // eslint-disable-line @typescript-eslint/no-explicit-any
  return lazy(async () => {
    try {
      const mod = await factory()
      sessionStorage.removeItem(KEY)
      return mod
    } catch (err) {
      let reloaded = false
      try {
        reloaded = sessionStorage.getItem(KEY) === '1'
        if (!reloaded) sessionStorage.setItem(KEY, '1')
      } catch {
        /* storage blocked */
      }
      if (!reloaded) {
        window.location.reload()
        return new Promise<{ default: T }>(() => {})
      }
      throw err
    }
  })
}
