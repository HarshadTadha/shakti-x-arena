import { useEffect, useRef, useState, type ReactNode } from 'react'

/**
 * Renders its children only when the visitor scrolls near them.
 * Keeps the first page load light: below-the-fold sections cost nothing until needed.
 */
export function Deferred({ children, minHeight = 600, margin = '800px' }: { children: ReactNode; minHeight?: number; margin?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [show, setShow] = useState(false)
  useEffect(() => {
    if (show) return
    const el = ref.current
    if (!el || !('IntersectionObserver' in window)) return setShow(true)
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setShow(true), { rootMargin: margin })
    io.observe(el)
    return () => io.disconnect()
  }, [show, margin])
  if (show) return <>{children}</>
  return <div ref={ref} style={{ minHeight }} aria-hidden />
}
