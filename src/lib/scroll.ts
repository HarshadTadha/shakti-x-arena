/**
 * Native scrolling (fastest on every device). The getLenis() shim is kept so components that
 * pause scrolling for modals keep working without a smooth-scroll library.
 */
interface ScrollLock {
  stop: () => void
  start: () => void
}

const lock: ScrollLock = {
  stop: () => {
    document.documentElement.style.overflow = 'hidden'
  },
  start: () => {
    document.documentElement.style.overflow = ''
  },
}

export const getLenis = (): ScrollLock => lock

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Smooth-scroll to an element id. */
export function scrollToId(id: string, offset = -80) {
  const el = document.getElementById(id)
  if (!el) return false
  const top = el.getBoundingClientRect().top + window.scrollY + offset
  window.scrollTo({ top, behavior: reduced() ? 'auto' : 'smooth' })
  return true
}

export function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'auto' })
}
