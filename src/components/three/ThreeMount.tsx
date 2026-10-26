import { Suspense, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react'
import { lazyRetry as lazy } from '../../lib/lazy'
import { useIsMobile, usePrefersReducedMotion } from '../../hooks/useMedia'

const scenes = {
  hero: lazy(() => import('./scenes').then((m) => ({ default: m.HeroScene }))),
  rig: lazy(() => import('./scenes').then((m) => ({ default: m.RigScene }))),
  crystal: lazy(() => import('./scenes').then((m) => ({ default: m.CrystalScene }))),
}

/** Skip 3D on devices that ask to save data or report very little memory / few cores. */
function lowEnd() {
  const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  return !!n.connection?.saveData || (n.deviceMemory !== undefined && n.deviceMemory <= 2) || (navigator.hardwareConcurrency ?? 8) <= 2
}

let webglOk: boolean | null = null
function hasWebGL() {
  if (webglOk !== null) return webglOk
  try {
    const c = document.createElement('canvas')
    webglOk = !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    webglOk = false
  }
  return webglOk
}

/**
 * Mounts a 3D scene only when it scrolls near the viewport, pauses rendering when it's off-screen,
 * uses lighter settings on phones, and shows `fallback` for reduced-motion users or no WebGL.
 */
export function ThreeMount({
  scene,
  fallback,
  className,
  progress,
}: {
  scene: keyof typeof scenes
  fallback: ReactNode
  className?: string
  progress?: MutableRefObject<number>
}) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = usePrefersReducedMotion()
  const mobile = useIsMobile()
  const [near, setNear] = useState(false)
  const [idle, setIdle] = useState(false)
  const [visible, setVisible] = useState(false)
  const [ok] = useState(() => typeof window !== 'undefined' && hasWebGL())

  // Wait until the browser is idle so 3D never delays the first paint
  useEffect(() => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }
    if (w.requestIdleCallback) w.requestIdleCallback(() => setIdle(true), { timeout: 2500 })
    else setTimeout(() => setIdle(true), 1200)
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([e]) => {
        setVisible(e.isIntersecting)
        if (e.isIntersecting) setNear(true)
      },
      { rootMargin: '200px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const Scene = scenes[scene]
  return (
    <div ref={ref} className={className}>
      {!ok || reduce || mobile || lowEnd() ? (
        fallback
      ) : near && idle ? (
        <Suspense fallback={fallback}>
          <Scene lowPower={mobile} active={visible} progress={progress} />
        </Suspense>
      ) : (
        fallback
      )}
    </div>
  )
}
