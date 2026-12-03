import { motion } from 'framer-motion'
import { ArrowUpRight, Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useSiteData } from '../../lib/SiteData'
import { zonePrice, zonePriceLabel } from '../../lib/pricing'
import { zoneMeta } from '../../lib/zoneMeta'
import { SectionHeading, Reveal, Tilt } from '../ui/Motion'
import { SmartImage } from '../ui/SmartImage'
import { ZoneIcon } from '../ui/Icons'

export function Zones() {
  const { zones, games } = useSiteData()

  return (
    <section id="zones" className="relative mx-auto max-w-7xl px-5 py-24 md:px-6 md:py-32">
      <SectionHeading
        eyebrow="Choose your battlefield"
        title={
          <>
            Four zones. <span className="text-gradient">One arena.</span>
          </>
        }
        sub="Whether you live for headshots, hairpin bends or settling scores with your friends on the couch — there’s a station waiting for you."
      />

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {zones.map((z, i) => {
          const m = zoneMeta(z)
          const zGames = games.filter((g) => g.zone_id === z.id)
          return (
            <Reveal key={z.id} delay={(i % 4) * 0.08} className="h-full">
              <Tilt className="group h-full">
                <article
                  className="glass shine relative flex h-full flex-col overflow-hidden"
                  style={{ ['--acc' as string]: m.accent }}
                >
                  <div className="relative h-40 shrink-0 overflow-hidden rounded-t-[1.25rem]">
                    <SmartImage
                      src={m.image}
                      alt={`${z.name} at SHAKTI X ARENA`}
                      wrapperClassName="absolute inset-0"
                      className="transition-transform duration-[1.2s] group-hover:scale-110"
                      sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-void-2 via-void/30 to-transparent" />
                  </div>
                  {/* hover glow that follows the pointer */}
                  <div
                    className="pointer-events-none absolute inset-0 rounded-[1.25rem] opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                    style={{ background: `radial-gradient(500px circle at calc(var(--gx,50)*1%) calc(var(--gy,50)*1%), ${m.accent}22, transparent 45%)` }}
                  />

                  <div className="relative -mt-8 flex items-end justify-between px-5 [transform:translateZ(40px)]">
                    <span
                      className="grid h-14 w-14 place-items-center rounded-2xl border bg-void/80 backdrop-blur"
                      style={{ borderColor: `${m.accent}66`, background: `${m.accent}14`, color: m.accent, boxShadow: `0 0 30px ${m.accent}33` }}
                    >
                      <ZoneIcon kind={m.kind} size={28} />
                    </span>
                    <div className="text-right">
                      <p className="font-[family-name:var(--font-tech)] text-2xl font-black text-white">{zonePriceLabel(zonePrice(z, zGames), '—')}</p>
                      <p className="text-[10px] uppercase tracking-[0.2em] text-mute">per hour</p>
                    </div>
                  </div>

                  <div className="relative flex flex-1 flex-col px-5 pb-5 pt-4 [transform:translateZ(30px)]">
                    <p className="font-[family-name:var(--font-tech)] text-[10px] uppercase tracking-[0.25em]" style={{ color: m.accent }}>
                      {m.tagline}
                    </p>
                    <h3 className="mt-2 font-display text-lg font-black uppercase leading-tight tracking-tight text-white">
                      <Link to={`/zones/${z.slug}`} className="transition hover:text-cyan">
                        {z.name}
                      </Link>
                    </h3>
                    <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-ink/70">{z.description}</p>

                    <ul className="mt-4 flex flex-wrap gap-1.5">
                      {zGames.slice(0, 4).map((g) => (
                        <li key={g.id} className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-0.5 text-[11px] text-ink/90">
                          {g.name}
                        </li>
                      ))}
                      {zGames.length > 4 && <li className="px-1 py-0.5 text-[11px] text-cyan">+{zGames.length - 4} more</li>}
                    </ul>

                    <div className="mt-auto flex items-center justify-between gap-2 border-t border-white/10 pt-4">
                      <span className="flex items-center gap-1.5 text-[11px] text-mute">
                        <Check size={12} style={{ color: m.accent }} /> {m.perks[0]}
                      </span>
                      <span className="flex items-center gap-2">
                      <Link to={`/zones/${z.slug}`} className="hidden rounded-full border border-white/15 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.12em] text-white transition hover:border-cyan 2xl:inline-block">
                        Details
                      </Link>
                      <motion.span whileHover={{ x: 3 }}>
                        <Link
                          to={`/book?zone=${z.id}`}
                          className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-display text-[10px] font-bold uppercase tracking-[0.12em] text-void transition"
                          style={{ background: `linear-gradient(100deg, ${m.accent}, ${m.accent2})`, boxShadow: `0 0 24px ${m.accent}55` }}
                        >
                          Book <ArrowUpRight size={14} strokeWidth={2.5} />
                        </Link>
                      </motion.span>
                      </span>
                    </div>
                  </div>
                </article>
              </Tilt>
            </Reveal>
          )
        })}
      </div>
    </section>
  )
}
