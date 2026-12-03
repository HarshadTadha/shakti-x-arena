import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { ChevronRight, Play, Zap } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import clsx from 'clsx'
import { SmartImage } from './SmartImage'
import { LogoMark } from './Logo'
import { Magnetic } from './Motion'
import { GameBanner, GameCover, GameLogo } from './GameImage'
import { gameMedia } from '../../config/gameMedia'
import { TrailerModal } from './Trailer'
import { ZoneIcon } from './Icons'
import type { Game, Zone } from '../../lib/types'
import { zoneMeta } from '../../lib/zoneMeta'
import { formatINR } from '../../lib/format'
import { gameRate } from '../../lib/pricing'

/* ───────── Extruded 3D icon tile ───────── */
export function Icon3D({ children, color = '#00E5FF', size = 56, className }: { children: ReactNode; color?: string; size?: number; className?: string }) {
  return (
    <span
      className={clsx('icon-3d shrink-0', className)}
      style={{
        width: size,
        height: size,
        color,
        background: `linear-gradient(145deg, ${color}40, ${color}0d 60%, rgba(255,255,255,.03))`,
        border: `1px solid ${color}55`,
      }}
      aria-hidden
    >
      <span className="grid place-items-center" style={{ filter: `drop-shadow(0 0 10px ${color})` }}>
        {children}
      </span>
    </span>
  )
}

/* ───────── Sub-page hero with 3D brand crystal ───────── */
export function PageHero({
  eyebrow,
  title,
  accent,
  sub,
  image,
  crumbs,
  children,
}: {
  eyebrow: string
  title: string
  accent?: string
  sub?: ReactNode
  image: string
  crumbs: { label: string; to?: string }[]
  children?: ReactNode
}) {
  const ref = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '30%'])
  const fade = useTransform(scrollYProgress, [0, 0.9], [1, 0])
  const words = title.split(' ')

  return (
    <section ref={ref} className="noise relative isolate overflow-clip pb-16 pt-32 md:pb-24 md:pt-40">
      <motion.div style={{ y: reduce ? 0 : y }} className="absolute inset-0 -z-20">
        <SmartImage src={image} alt="" priority wrapperClassName="h-full w-full" className="opacity-40" />
      </motion.div>
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,rgba(0,170,255,.22),transparent_55%),linear-gradient(180deg,rgba(7,7,12,.55),rgba(7,7,12,.85)_60%,#07070C)]" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-void via-void/80 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-1/2 grid-bg opacity-40 [mask-image:linear-gradient(to_top,black,transparent)]" />

      <motion.div style={{ opacity: fade }} className="mx-auto grid max-w-7xl items-center gap-8 px-5 md:px-6 lg:grid-cols-[1.3fr_.7fr]">
        <div>
          <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-mute">
            {crumbs.map((c, i) => (
              <span key={c.label} className="flex items-center gap-1.5">
                {c.to ? (
                  <Link to={c.to} className="hover:text-cyan">
                    {c.label}
                  </Link>
                ) : (
                  <span className="text-white">{c.label}</span>
                )}
                {i < crumbs.length - 1 && <ChevronRight size={12} />}
              </span>
            ))}
          </nav>
          <motion.span initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }} className="eyebrow">
            {eyebrow}
          </motion.span>
          <h1 className="mt-5 font-display text-4xl font-black uppercase leading-[0.95] tracking-tight text-white sm:text-6xl lg:text-7xl">
            {words.map((w, i) => (
              <span key={i} className="inline-block overflow-hidden pb-1 align-bottom">
                <motion.span
                  className="inline-block"
                  initial={reduce ? false : { y: '110%', rotateX: -60 }}
                  animate={{ y: '0%', rotateX: 0 }}
                  transition={{ duration: 0.9, delay: 0.1 + i * 0.07, ease: [0.16, 1, 0.3, 1] }}
                >
                  {w}&nbsp;
                </motion.span>
              </span>
            ))}
            {accent && (
              <span className="inline-block overflow-hidden pb-1 align-bottom">
                <motion.span
                  className="inline-block text-gradient-anim"
                  initial={reduce ? false : { y: '110%' }}
                  animate={{ y: '0%' }}
                  transition={{ duration: 0.9, delay: 0.1 + words.length * 0.07, ease: [0.16, 1, 0.3, 1] }}
                >
                  {accent}
                </motion.span>
              </span>
            )}
          </h1>
          {sub && (
            <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.7 }} className="mt-6 max-w-2xl text-base leading-relaxed text-ink/75 md:text-lg">
              {sub}
            </motion.p>
          )}
          {children && (
            <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.65, duration: 0.7 }} className="mt-8">
              {children}
            </motion.div>
          )}
        </div>
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3, duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
          className="relative mx-auto hidden aspect-square w-full max-w-[380px] lg:block"
        >
          <div className="absolute inset-[18%] rounded-full bg-cyan/20 blur-3xl" />
          <div className="absolute inset-[6%] rounded-full border border-dashed border-cyan/20 animate-spin-slow" />
          <LogoMark size={260} glow className="absolute inset-0 m-auto animate-float" />
        </motion.div>
      </motion.div>
    </section>
  )
}

/* ───────── Big call-to-action band ───────── */
export function CTABand({ title = 'Ready to power up?', sub = 'Pick your zone, lock your slot, show up and play. Booking takes under a minute.' }: { title?: string; sub?: string }) {
  return (
    <section className="cv-auto relative mx-auto max-w-7xl px-5 py-20 md:px-6 md:py-28">
      <div className="clip-corner relative overflow-hidden rounded-3xl border border-cyan/20 bg-gradient-to-br from-[#0a1a33] via-void-2 to-[#120a2a] px-6 py-14 md:px-16 md:py-20">
        <div className="pointer-events-none absolute inset-0 grid-bg opacity-30" />
        <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-cyan/20 blur-[100px]" />
        <div className="pointer-events-none absolute -bottom-24 left-10 h-72 w-72 rounded-full bg-purple/25 blur-[100px]" />
        <div className="relative grid items-center gap-10 md:grid-cols-[1fr_auto]">
          <div>
            <span className="eyebrow">Play · Compete · Connect</span>
            <h2 className="mt-4 font-display text-3xl font-black uppercase leading-tight text-white md:text-5xl">{title}</h2>
            <p className="mt-4 max-w-xl text-ink/75">{sub}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Magnetic>
                <Link to="/book" className="btn-neon">
                  <Zap size={16} /> Book a Slot
                </Link>
              </Magnetic>
              <Link to="/pricing" className="btn-ghost">
                See pricing
              </Link>
            </div>
          </div>
          <div className="relative mx-auto grid h-52 w-52 place-items-center md:h-64 md:w-64">
            <div className="absolute inset-0 rounded-full border border-cyan/25" />
            <div className="absolute inset-5 rounded-full border border-dashed border-cyan/25 animate-spin-slow" />
            <div className="absolute inset-12 rounded-full bg-cyan/25 blur-2xl" />
            <LogoMark size={190} glow className="relative animate-float" />
          </div>
        </div>
      </div>
    </section>
  )
}

/* ───────── 3D flip game card (official cover → back with key art) ───────── */
export function GameFlipCard({ game, zone, className }: { game: Game; zone?: Zone; className?: string }) {
  const m = zone ? zoneMeta(zone) : null
  const gm = gameMedia(game.name)
  const [trailer, setTrailer] = useState(false)
  const [flipped, setFlipped] = useState(false)
  // The back's key art is only loaded once the card is first hovered / focused / tapped, so a row
  // of cards doesn't decode and repaint a dozen hidden banners on every scroll frame.
  const [armed, setArmed] = useState(false)
  const arm = () => setArmed(true)
  return (
    <>
      <div
        className={clsx('flip group aspect-[3/4]', className)}
        data-flipped={flipped}
        tabIndex={0}
        onPointerEnter={arm}
        onFocus={arm}
        onClick={(e) => {
          arm()
          // tap-to-flip on touch screens
          if ((e.target as HTMLElement).closest('a,button')) return
          if (window.matchMedia('(hover: none)').matches) setFlipped((f) => !f)
        }}
      >
        <div className="flip-inner">
          <div className="flip-face border border-white/10 bg-void-3 shadow-[0_20px_50px_-20px_rgba(0,0,0,.8)]">
            <GameCover labelled name={game.name} uploaded={game.image_url} className="absolute inset-0 transition-transform duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-void via-void/10 to-transparent" />
            {m && (
              <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-void/75 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider backdrop-blur" style={{ color: m.accent }}>
                <ZoneIcon kind={m.kind} size={12} /> {m.label}
              </span>
            )}
            <div className="absolute inset-x-0 bottom-0 p-3.5">
              <h3 className="font-display text-sm font-extrabold uppercase leading-tight tracking-wide text-white drop-shadow md:text-[15px]">{game.name}</h3>
              <p className="mt-0.5 text-[10px] uppercase tracking-[0.18em] text-cyan">{gm?.genre ?? 'Hover to flip'}</p>
            </div>
          </div>
          <div className="flip-face flip-back flex flex-col border border-cyan/40 bg-void-2">
            {armed && <GameBanner name={game.name} uploaded={game.image_url} className="absolute inset-0 scale-110 opacity-30" />}
            <div className="absolute inset-0 bg-gradient-to-b from-void/40 via-void/80 to-void" />
            <div className="relative flex h-full flex-col p-4">
              <div className="grid h-16 place-items-center">
                <GameLogo name={game.name} className="max-h-16 max-w-full" textClassName="text-center text-base" />
              </div>
              {gm && <p className="mt-2 text-center text-[10px] uppercase tracking-[0.18em] text-mute">{gm.developer}</p>}
              <p className="mt-3 line-clamp-4 text-[13px] leading-relaxed text-ink/80">{game.description}</p>
              <div className="mt-auto space-y-2">
                {zone && (
                  <p className="text-xs text-mute">
                    {zone.name}
                    {gameRate(game, zone) !== null && (
                      <>
                        {' '}
                        · <span className="font-bold text-white">{formatINR(gameRate(game, zone))}</span>/hr
                      </>
                    )}
                  </p>
                )}
                {gm?.youtube && (
                  <button type="button" onClick={() => setTrailer(true)} className="btn-ghost w-full !py-2.5 !text-[10px]">
                    <Play size={13} /> Watch trailer
                  </button>
                )}
                <Link to={`/book?zone=${game.zone_id}&game=${game.id}`} className="btn-neon w-full !py-2.5 !text-[10px]">
                  <Zap size={13} /> Book to play
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
      <TrailerModal open={trailer} onClose={() => setTrailer(false)} title={game.name} youtube={gm?.youtube} mp4={gm?.mp4} />
    </>
  )
}
