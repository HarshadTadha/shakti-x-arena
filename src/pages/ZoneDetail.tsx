import { useEffect, useMemo, useRef } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { ArrowRight, ChevronRight, Clock, Loader2, Zap } from 'lucide-react'
import clsx from 'clsx'
import { useSiteData } from '../lib/SiteData'
import { zonePrice, zonePriceLabel } from '../lib/pricing'
import { zoneMeta } from '../lib/zoneMeta'
import { formatTime, istToday } from '../lib/format'
import { useSlotAvailability } from '../hooks/useSlotAvailability'
import { SmartImage } from '../components/ui/SmartImage'
import { ZoneIcon } from '../components/ui/Icons'
import { CTABand, GameFlipCard, Icon3D } from '../components/ui/Kit'
import { FeatureGrid } from '../components/sections/Extras'
import { RacingSpotlight } from '../components/sections/RacingSpotlight'
import { Reveal, SectionHeading, Tilt } from '../components/ui/Motion'

export default function ZoneDetail() {
  const { slug } = useParams()
  const { zones, games, loading } = useSiteData()
  const zone = zones.find((z) => z.slug === slug)
  const reduce = useReducedMotion()
  const hero = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: hero, offset: ['start start', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '30%'])
  const scale = useTransform(scrollYProgress, [0, 1], [1.05, 1.2])

  const today = istToday()
  const { slots, loading: slotsLoading } = useSlotAvailability(zone?.id ?? null, zone ? today : null)
  const zGames = useMemo(() => games.filter((g) => g.zone_id === zone?.id), [games, zone?.id])

  useEffect(() => {
    if (zone) document.title = `${zone.name} — SHAKTI X ARENA`
  }, [zone])

  if (!zone) {
    if (loading) return <div className="grid min-h-screen place-items-center text-mute"><Loader2 className="animate-spin text-cyan" /></div>
    return <Navigate to="/zones" replace />
  }

  const m = zoneMeta(zone)
  const others = zones.filter((z) => z.id !== zone.id)

  return (
    <>
      {/* Hero */}
      <section ref={hero} className="noise relative isolate flex min-h-[86svh] items-end overflow-clip pb-16 pt-32">
        <motion.div style={{ y: reduce ? 0 : y, scale: reduce ? 1 : scale }} className="absolute inset-0 -z-20">
          <SmartImage src={m.image} alt="" priority wrapperClassName="h-full w-full" className="opacity-55" />
        </motion.div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-void via-void/70 to-void/20" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-void/90 via-void/40 to-transparent" />
        <div className="absolute inset-0 -z-10 opacity-40" style={{ background: `radial-gradient(ellipse at 80% 20%, ${m.accent}44, transparent 55%)` }} />

        <div className="mx-auto w-full max-w-7xl px-5 md:px-6">
          <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1.5 text-xs text-mute">
            <Link to="/" className="hover:text-cyan">Home</Link>
            <ChevronRight size={12} />
            <Link to="/zones" className="hover:text-cyan">Zones</Link>
            <ChevronRight size={12} />
            <span className="text-white">{zone.name}</span>
          </nav>
          <motion.div initial={{ opacity: 0, scale: 0.6, rotateY: -60 }} animate={{ opacity: 1, scale: 1, rotateY: 0 }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }} style={{ transformPerspective: 800 }}>
            <Icon3D size={76} color={m.accent}>
              <ZoneIcon kind={m.kind} size={36} />
            </Icon3D>
          </motion.div>
          <motion.p initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }} className="mt-8 font-[family-name:var(--font-tech)] text-xs uppercase tracking-[0.35em]" style={{ color: m.accent }}>
            {m.tagline}
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="mt-3 max-w-4xl font-display text-4xl font-black uppercase leading-[0.95] text-white sm:text-6xl lg:text-7xl"
          >
            {zone.name}
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.45 }} className="mt-5 max-w-2xl text-lg text-ink/75">
            {zone.description}
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="mt-8 flex flex-wrap items-center gap-4">
            <div className="glass-soft px-5 py-3">
              <span className="font-[family-name:var(--font-tech)] text-3xl font-black text-white">{zonePriceLabel(zonePrice(zone, zGames), '—')}</span>
              <span className="ml-1 text-sm text-mute">/ hour · per seat{zonePrice(zone, zGames).varies ? ' · depends on game' : ''}</span>
            </div>
            <Link to={`/book?zone=${zone.id}`} className="btn-neon">
              <Zap size={16} /> Book this zone
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-5 py-20 md:px-6">
        <SectionHeading eyebrow="What you get" title={<>Built for <span className="text-gradient">{m.label}</span> players</>} />
        <FeatureGrid items={m.features} accent={m.accent} />
      </section>

      {/* Racing gets the full 3D rig showcase */}
      {m.kind === 'racing' && <RacingSpotlight />}

      {/* Live slots today */}
      <section className="mx-auto max-w-7xl px-5 py-16 md:px-6">
        <div className="glass p-6 md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Icon3D size={52} color={m.accent}>
                <Clock size={24} />
              </Icon3D>
              <div>
                <h2 className="font-display text-xl font-black uppercase text-white md:text-2xl">Available today</h2>
                <p className="flex items-center gap-2 text-sm text-mute">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#25D366] opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-[#25D366]" />
                  </span>
                  Live seat count
                </p>
              </div>
            </div>
            <Link to={`/book?zone=${zone.id}`} className="btn-ghost">
              Other dates <ArrowRight size={16} />
            </Link>
          </div>
          <div className="mt-6 flex flex-wrap gap-2.5">
            {slotsLoading && !slots.length ? (
              <span className="flex items-center gap-2 text-sm text-mute">
                <Loader2 size={16} className="animate-spin text-cyan" /> Loading…
              </span>
            ) : slots.length ? (
              slots.map((s, i) => {
                const full = s.seats_left <= 0
                return (
                  <motion.div key={s.slot_id} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.03 }}>
                    <Link
                      to={full ? '#' : `/book?zone=${zone.id}`}
                      aria-disabled={full}
                      className={clsx(
                        'block rounded-xl border px-4 py-2.5 text-sm transition',
                        full ? 'pointer-events-none border-white/5 text-mute line-through' : 'border-white/10 bg-white/[0.03] text-white hover:-translate-y-0.5 hover:border-cyan',
                      )}
                    >
                      <span className="font-semibold">{formatTime(s.start_time)}</span>
                      <span className={clsx('ml-2 text-xs', full ? '' : s.seats_left <= 2 ? 'text-[#c084fc]' : 'text-cyan')}>
                        {full ? 'Full' : `${s.seats_left} left`}
                      </span>
                    </Link>
                  </motion.div>
                )
              })
            ) : (
              <p className="text-sm text-mute">No more slots today — check tomorrow’s availability.</p>
            )}
          </div>
        </div>
      </section>

      {/* Games */}
      {zGames.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 py-16 md:px-6">
          <SectionHeading eyebrow="Games in this zone" title={<>Ready to <span className="text-gradient">play</span></>} sub="Hover a card to flip it, then book to have it loaded for you." />
          <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {zGames.map((g, i) => (
              <motion.div key={g.id} initial={{ opacity: 0, y: 30, rotateX: -25 }} whileInView={{ opacity: 1, y: 0, rotateX: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06, duration: 0.6 }} style={{ transformPerspective: 900 }}>
                <GameFlipCard game={g} zone={zone} />
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {/* Other zones */}
      <section className="mx-auto max-w-7xl px-5 py-16 md:px-6">
        <SectionHeading eyebrow="Explore more" title={<>Other <span className="text-gradient">zones</span></>} />
        <div className="grid gap-4 md:grid-cols-3">
          {others.map((z, i) => {
            const om = zoneMeta(z)
            return (
              <Reveal key={z.id} delay={i * 0.08}>
                <Tilt className="group">
                  <Link to={`/zones/${z.slug}`} className="glass shine relative block h-64 overflow-hidden">
                    <SmartImage src={om.image} alt="" wrapperClassName="absolute inset-0 rounded-[1.25rem]" className="opacity-50 transition-transform duration-700 group-hover:scale-110" />
                    <div className="absolute inset-0 rounded-[1.25rem] bg-gradient-to-t from-void via-void/50 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-6">
                      <ZoneIcon kind={om.kind} size={24} style={{ color: om.accent }} />
                      <h3 className="mt-2 font-display text-xl font-black uppercase text-white">{z.name}</h3>
                      <p className="text-sm text-mute">
                        {zonePrice(z, games).min !== null && `${zonePriceLabel(zonePrice(z, games))}/hr · `}
                        <span className="text-cyan">Explore →</span>
                      </p>
                    </div>
                  </Link>
                </Tilt>
              </Reveal>
            )
          })}
        </div>
      </section>
      <CTABand title={`Ready for ${m.label}?`} />
    </>
  )
}
