import { AnimatePresence, LayoutGroup, motion, useScroll, useTransform } from 'framer-motion'
import { ArrowRight, Search } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import clsx from 'clsx'
import { useSiteData } from '../../lib/SiteData'
import { zoneMeta } from '../../lib/zoneMeta'
import { SectionHeading } from '../ui/Motion'
import { GameFlipCard } from '../ui/Kit'
import { FeaturedGames } from './FeaturedGames'

/** Full, filterable library of 3D flip cards (used on /games). */
export function GamesGrid({ initialZone = 'all' }: { initialZone?: string }) {
  const { zones, games } = useSiteData()
  const [filter, setFilter] = useState<string>(initialZone)
  const [q, setQ] = useState('')

  const tabs = useMemo(() => [{ id: 'all', label: 'All Games' }, ...zones.map((z) => ({ id: z.id, label: zoneMeta(z).label }))], [zones])
  const zoneById = useMemo(() => new Map(zones.map((z) => [z.id, z])), [zones])
  const visible = games.filter(
    (g) => (filter === 'all' ? zoneById.has(g.zone_id) : g.zone_id === filter) && g.name.toLowerCase().includes(q.trim().toLowerCase()),
  )

  return (
    <section className="relative mx-auto max-w-7xl px-5 py-16 md:px-6 md:py-20">
      <LayoutGroup>
        <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div role="tablist" aria-label="Filter games by zone" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0">
            {tabs.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={filter === t.id}
                onClick={() => setFilter(t.id)}
                className={clsx('relative shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold transition', filter === t.id ? 'text-void' : 'text-ink/70 hover:text-white')}
              >
                {filter === t.id && (
                  <motion.span layoutId="game-tab" className="absolute inset-0 rounded-full bg-gradient-to-r from-cyan to-blue shadow-[0_0_24px_rgba(0,229,255,.4)]" transition={{ type: 'spring', stiffness: 380, damping: 30 }} />
                )}
                {filter !== t.id && <span className="absolute inset-0 rounded-full border border-white/10 bg-white/[0.03]" />}
                <span className="relative">{t.label}</span>
              </button>
            ))}
          </div>
          <label className="relative md:w-72">
            <span className="sr-only">Search games</span>
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-mute" />
            <input className="field !rounded-full !pl-11" placeholder="Search games…" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
        </div>

        <motion.ul layout className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {visible.map((g, i) => (
              <motion.li
                layout
                key={g.id}
                initial={{ opacity: 0, y: 30, rotateX: -25 }}
                animate={{ opacity: 1, y: 0, rotateX: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.5, delay: Math.min(i * 0.04, 0.4), ease: [0.16, 1, 0.3, 1] }}
                style={{ transformPerspective: 900 }}
              >
                <GameFlipCard game={g} zone={zoneById.get(g.zone_id)} />
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
        {!visible.length && <p className="py-16 text-center text-mute">No games match “{q}”.</p>}
      </LayoutGroup>
    </section>
  )
}

/** Home page: a horizontal, scroll-linked 3D carousel of game cards. */
export function GamesShowcase() {
  const { zones, games } = useSiteData()
  const zoneById = useMemo(() => new Map(zones.map((z) => [z.id, z])), [zones])
  const track = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: track, offset: ['start end', 'end start'] })
  const xRaw = useTransform(scrollYProgress, [0, 1], ['8%', '-38%'])

  return (
    <section ref={track} id="games" className="relative overflow-clip py-24 md:py-32">
      <div className="pointer-events-none absolute right-0 top-20 h-80 w-80 rounded-full bg-blue/15 blur-[120px]" />
      <div className="mx-auto max-w-7xl px-5 md:px-6">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading
            eyebrow="The game library"
            title={
              <>
                Pick your <span className="text-gradient">poison</span>
              </>
            }
            sub="Official trailers, the full library and one-tap booking. Hover a card to flip it."
          />
          <Link to="/games" className="btn-ghost mb-12 md:mb-16">
            All games <ArrowRight size={16} />
          </Link>
        </div>
      </div>
      <FeaturedGames className="mb-14" />
      <motion.div style={{ x: xRaw }} className="flex w-max gap-5 will-change-transform pl-5 md:pl-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))]">
        {games.map((g, i) => (
          <motion.div
            key={g.id}
            className="w-[220px] md:w-[260px]"
            initial={{ opacity: 0, rotateY: -35, y: 40 }}
            whileInView={{ opacity: 1, rotateY: 0, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.8, delay: (i % 6) * 0.06, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformPerspective: 1000 }}
          >
            <GameFlipCard game={g} zone={zoneById.get(g.zone_id)} />
          </motion.div>
        ))}
      </motion.div>
    </section>
  )
}
