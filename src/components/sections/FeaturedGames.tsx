import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Play, Zap } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import clsx from 'clsx'
import { useSiteData } from '../../lib/SiteData'
import { gameRate } from '../../lib/pricing'
import { gameMedia } from '../../config/gameMedia'
import { zoneMeta } from '../../lib/zoneMeta'
import { formatINR } from '../../lib/format'
import { GameBanner, GameCover, GameLogo } from '../ui/GameImage'
import { TrailerModal } from '../ui/Trailer'
import { ZoneIcon } from '../ui/Icons'

const INTERVAL = 6500

/** Cinematic, auto-playing banner slider of the arena's games using official key art + logos. */
export function FeaturedGames({ className }: { className?: string }) {
  const { games, zones } = useSiteData()
  const reduce = useReducedMotion()
  const list = useMemo(() => {
    const seen = new Set<string>()
    return games.filter((g) => {
      const k = g.name.toLowerCase()
      if (seen.has(k)) return false
      seen.add(k)
      return true
    })
  }, [games])
  const [i, setI] = useState(0)
  const [dir, setDir] = useState(1)
  const [paused, setPaused] = useState(false)
  const [trailer, setTrailer] = useState(false)
  const n = list.length

  const go = useCallback(
    (d: number) => {
      setDir(d)
      setI((v) => (v + d + n) % n)
    },
    [n],
  )

  useEffect(() => {
    if (paused || trailer || reduce || n < 2) return
    const t = setTimeout(() => go(1), INTERVAL)
    return () => clearTimeout(t)
  }, [i, paused, trailer, reduce, go, n])

  if (!n) return null
  const g = list[Math.min(i, n - 1)]
  const zone = zones.find((z) => z.id === g.zone_id)
  const zm = zone ? zoneMeta(zone) : null
  const gm = gameMedia(g.name)
  const accent = gm?.color ?? '#00E5FF'

  return (
    <section className={clsx('relative mx-auto max-w-7xl px-5 md:px-6', className)} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} aria-roledescription="carousel" aria-label="Featured games">
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-void-2 shadow-[0_40px_120px_-40px_rgba(0,0,0,.9)]">
        <div className="relative aspect-[4/5] sm:aspect-[16/9] lg:aspect-[21/9]">
          <AnimatePresence initial={false} custom={dir}>
            <motion.div
              key={g.id}
              custom={dir}
              className="absolute inset-0"
              initial={{ opacity: 0, scale: 1.08, x: dir * 60 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              exit={{ opacity: 0, scale: 1.02, x: dir * -60 }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.2}
              onDragEnd={(_, info) => {
                if (info.offset.x < -80) go(1)
                if (info.offset.x > 80) go(-1)
              }}
            >
              <motion.div className="absolute inset-0 will-change-transform" animate={reduce ? undefined : { scale: [1, 1.08] }} transition={{ duration: INTERVAL / 1000 + 1, ease: 'linear' }}>
                <GameBanner name={g.name} uploaded={g.image_url} eager hero className="absolute inset-0" />
              </motion.div>
            </motion.div>
          </AnimatePresence>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-void via-void/70 to-transparent" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-void via-transparent to-void/30" />
          <div className="pointer-events-none absolute inset-0 opacity-50 mix-blend-screen" style={{ background: `radial-gradient(ellipse at 15% 85%, ${accent}33, transparent 55%)` }} />

          <div className="absolute inset-0 flex items-end p-5 sm:items-center md:p-12">
            <AnimatePresence mode="wait">
              <motion.div key={g.id} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.5, delay: 0.15 }} className="max-w-md">
                <p className="mb-4 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] backdrop-blur" style={{ borderColor: `${accent}66`, color: accent, background: `${accent}14` }}>
                  {zm && <ZoneIcon kind={zm.kind} size={12} />} {zone?.name ?? 'Featured'}
                </p>
                <div className="flex h-20 items-end md:h-28">
                  <GameLogo name={g.name} className="max-h-20 max-w-[280px] md:max-h-28 md:max-w-[360px]" textClassName="text-3xl md:text-5xl" />
                </div>
                {gm?.logo && <h3 className="mt-4 font-display text-lg font-black uppercase tracking-wide text-white md:text-xl">{g.name}</h3>}
                <p className={`${gm?.logo ? 'mt-1' : 'mt-4'} text-xs uppercase tracking-[0.2em] text-mute`}>
                  {gm?.genre} {gm?.developer && <>· {gm.developer}</>}
                </p>
                <p className="mt-3 hidden text-sm leading-relaxed text-ink/80 sm:block md:text-base">{g.description}</p>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <Link to={`/book?zone=${g.zone_id}&game=${g.id}`} className="btn-neon">
                    <Zap size={15} /> Book to play {gameRate(g, zone) !== null && `· ${formatINR(gameRate(g, zone))}/hr`}
                  </Link>
                  {gm?.youtube && (
                    <button onClick={() => setTrailer(true)} className="btn-ghost !bg-void/50 backdrop-blur">
                      <Play size={15} className="fill-current" /> Trailer
                    </button>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="absolute right-4 top-4 flex gap-2 md:right-6 md:top-6">
            <button onClick={() => go(-1)} className="grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-void/50 text-white backdrop-blur transition hover:border-cyan" aria-label="Previous game">
              <ChevronLeft size={20} />
            </button>
            <button onClick={() => go(1)} className="grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-void/50 text-white backdrop-blur transition hover:border-cyan" aria-label="Next game">
              <ChevronRight size={20} />
            </button>
          </div>
        </div>

        {/* Thumbnail rail with progress */}
        <div className="relative flex gap-2 overflow-x-auto border-t border-white/10 bg-void/80 p-3 backdrop-blur [scrollbar-width:none]">
          {list.map((x, k) => (
            <button
              key={x.id}
              onClick={() => {
                setDir(k > i ? 1 : -1)
                setI(k)
              }}
              className={clsx('group relative h-24 w-16 shrink-0 overflow-hidden rounded-lg border transition md:h-[120px] md:w-20', k === i ? 'border-cyan shadow-[0_0_16px_rgba(0,229,255,.5)]' : 'border-white/10 opacity-70 hover:opacity-100')}
              aria-label={`Show ${x.name}`}
              title={x.name}
              aria-current={k === i}
            >
              <GameCover labelled name={x.name} uploaded={x.image_url} small className="absolute inset-0" />
              <span className="absolute inset-x-0 bottom-0 line-clamp-2 bg-gradient-to-t from-black via-black/80 to-transparent px-1 pb-1.5 pt-4 text-center text-[8px] font-bold uppercase leading-tight text-white md:text-[9px]">
                {x.name}
              </span>
              {k === i && !reduce && !paused && !trailer && (
                <motion.span key={`p-${i}`} className="absolute inset-x-0 bottom-0 h-1 origin-left bg-cyan" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: INTERVAL / 1000, ease: 'linear' }} />
              )}
            </button>
          ))}
        </div>
      </div>
      <TrailerModal open={trailer} onClose={() => setTrailer(false)} title={g.name} youtube={gm?.youtube} mp4={gm?.mp4} />
    </section>
  )
}
