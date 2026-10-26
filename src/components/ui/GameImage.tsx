import { useEffect, useRef, useState, type ReactNode } from 'react'
import clsx from 'clsx'
import { gameImages, gameMedia } from '../../config/gameMedia'

/**
 * <img> that tries each candidate URL in order (own copy → resized CDN copy → original)
 * and shows `fallback` only if every one fails. A shimmer is shown while downloading.
 * A URL that hangs (blocked by an ISP, slow CDN…) is skipped after STALL_MS once the image
 * is on screen, so a card never stays empty forever.
 */
const STALL_MS = 8000

export function MultiImg({
  sources,
  alt,
  className,
  fallback = null,
  eager = false,
  shimmer = true,
  onLoaded,
}: {
  sources: string[]
  alt: string
  className?: string
  fallback?: ReactNode
  eager?: boolean
  shimmer?: boolean
  onLoaded?: () => void
}) {
  const key = sources.join('|')
  const [i, setI] = useState(0)
  const [loaded, setLoaded] = useState(false)
  const imgRef = useRef<HTMLImageElement>(null)
  // Reset only when the sources actually change. Resetting in a mount effect would race
  // cached images: their onLoad can fire before the effect, leaving them stuck invisible.
  const [prevKey, setPrevKey] = useState(key)
  if (prevKey !== key) {
    setPrevKey(key)
    setI(0)
    setLoaded(false)
  }

  // A cached image may already be complete before React sees its load event.
  useEffect(() => {
    const el = imgRef.current
    if (!el || loaded || !el.complete || el.naturalWidth < 8) return
    setLoaded(true)
    onLoaded?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, key])

  // Skip a stalled URL — the timer only starts once the (lazy) image is actually visible.
  useEffect(() => {
    const el = imgRef.current
    if (!el || loaded || i >= sources.length) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const start = () => {
      timer ??= setTimeout(() => {
        if (!el.complete || el.naturalWidth === 0) setI((n) => (n === i ? n + 1 : n))
      }, STALL_MS)
    }
    if (eager || typeof IntersectionObserver === 'undefined') {
      start()
      return () => clearTimeout(timer)
    }
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && start(), { rootMargin: '200px' })
    io.observe(el)
    return () => {
      io.disconnect()
      clearTimeout(timer)
    }
  }, [i, loaded, eager, key, sources.length])

  if (i >= sources.length) return <>{fallback}</>
  return (
    <>
      {shimmer && !loaded && <span aria-hidden className="absolute inset-0 animate-pulse bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-transparent" />}
      <img
        ref={imgRef}
        key={sources[i]}
        src={sources[i]}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : 'auto'}
        decoding="async"
        referrerPolicy="no-referrer"
        draggable={false}
        onLoad={(e) => {
          if (e.currentTarget.naturalWidth < 8) return setI((n) => n + 1)
          setLoaded(true)
          onLoaded?.()
        }}
        onError={() => setI((n) => n + 1)}
        className={clsx('transition-opacity duration-300', loaded ? 'opacity-100' : 'opacity-0', className)}
      />
    </>
  )
}

/** Clean branded tile used only if every artwork URL fails — always shows the game's name. */
export function NameTile({ name, className, compact, monogram }: { name: string; className?: string; compact?: boolean; monogram?: boolean }) {
  const m = gameMedia(name)
  const c = m?.color ?? '#00E5FF'
  return (
    <span
      className={clsx('absolute inset-0 flex flex-col items-center justify-center p-3 text-center', className)}
      style={{ background: `radial-gradient(circle at 30% 20%, ${c}55, transparent 60%), radial-gradient(circle at 80% 90%, #2B6BFF44, transparent 55%), #0c0f1a` }}
    >
      {monogram ? (
        // The card already prints the name — show a big faded monogram instead of repeating it.
        <span aria-hidden className={clsx('font-display font-black uppercase leading-none text-white/15', compact ? 'text-2xl' : 'text-6xl')}>
          {name.replace(/[^A-Za-z0-9 ]/g, '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('')}
        </span>
      ) : (
        <span className={clsx('font-display font-black uppercase leading-tight text-white drop-shadow', compact ? 'text-[9px]' : 'text-lg')}>{name}</span>
      )}
      {!compact && !monogram && m && <span className="mt-1 text-[10px] uppercase tracking-[0.2em] text-white/60">{m.genre}</span>}
    </span>
  )
}

/** Official portrait cover art for a game. */
/** `labelled` = the surrounding card already shows the name, so the fallback tile won't repeat it. */
export function GameCover({ name, uploaded, className, eager, small, labelled }: { name: string; uploaded?: string | null; className?: string; eager?: boolean; small?: boolean; labelled?: boolean }) {
  const { cover } = gameImages(name, uploaded, small ? 'thumb' : 'card')
  return (
    <MultiImg
      sources={cover}
      alt={`${name} cover art`}
      eager={eager}
      className={clsx('h-full w-full object-cover', className)}
      fallback={<NameTile name={name} compact={small} monogram={labelled} />}
    />
  )
}

/** Official wide banner / key art. `hero` = full-width size. */
export function GameBanner({ name, uploaded, className, eager, hero }: { name: string; uploaded?: string | null; className?: string; eager?: boolean; hero?: boolean }) {
  const { banner } = gameImages(name, uploaded, 'card', hero ? 'hero' : 'banner')
  return (
    <MultiImg
      sources={banner}
      alt={`${name} key art`}
      eager={eager}
      className={clsx('h-full w-full object-cover', className)}
      fallback={<NameTile name={name} />}
    />
  )
}

/**
 * Official game logo. The game's NAME is always rendered as text first, so it's never
 * missing; when the logo image has loaded it replaces the text.
 */
export function GameLogo({ name, className, textClassName }: { name: string; className?: string; textClassName?: string }) {
  const { logo } = gameImages(name)
  const [ok, setOk] = useState(false)
  const [prevName, setPrevName] = useState(name)
  if (prevName !== name) {
    setPrevName(name)
    setOk(false)
  }
  const text = <span className={clsx('font-display font-black uppercase leading-none tracking-tight text-white drop-shadow-[0_4px_20px_rgba(0,0,0,.8)]', textClassName)}>{name}</span>
  if (!logo.length) return text
  return (
    <span className="relative inline-flex max-w-full items-end">
      {!ok && text}
      <span className={clsx(ok ? 'relative' : 'absolute bottom-0 left-0 opacity-0')}>
        <MultiImg sources={logo} alt={`${name} logo`} shimmer={false} eager onLoaded={() => setOk(true)} className={clsx('block object-contain drop-shadow-[0_6px_24px_rgba(0,0,0,.7)]', className)} fallback={null} />
      </span>
    </span>
  )
}
