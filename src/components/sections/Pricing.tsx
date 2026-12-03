import { Check, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import clsx from 'clsx'
import { useSiteData } from '../../lib/SiteData'
import { zonePrice } from '../../lib/pricing'
import { formatINR } from '../../lib/format'
import { zoneMeta } from '../../lib/zoneMeta'
import { Reveal, SectionHeading } from '../ui/Motion'
import { ZoneIcon } from '../ui/Icons'

export function Pricing({ heading = true }: { heading?: boolean }) {
  const { zones, games } = useSiteData()
  const featured = zones.find((z) => zoneMeta(z).kind === 'racing')?.id

  return (
    <section id="pricing" className="cv-auto relative overflow-clip py-24 md:py-32">
      <div className="pointer-events-none absolute inset-0 grid-bg opacity-25 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
      <div className="relative mx-auto max-w-7xl px-5 md:px-6">
        {heading && (
        <SectionHeading
          align="center"
          eyebrow="Simple hourly pricing"
          title={
            <>
              Pay by the hour. <span className="text-gradient">Play like a pro.</span>
            </>
          }
          sub="No memberships, no hidden charges. Price is per seat, per hour — pick a slot, pay at the counter, play."
        />
        )}

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {zones.map((z, i) => {
            const m = zoneMeta(z)
            const isFeatured = z.id === featured
            const zGames = games.filter((g) => g.zone_id === z.id)
            const zp = zonePrice(z, zGames)
            return (
              <Reveal key={z.id} delay={i * 0.08} className="h-full">
                <div
                  className={clsx(
                    'glass group relative flex h-full flex-col p-7 transition duration-500 hover:-translate-y-2',
                    isFeatured && 'lg:-translate-y-4 lg:hover:-translate-y-6',
                  )}
                  style={isFeatured ? { boxShadow: `0 0 0 1px ${m.accent}66, 0 30px 80px -20px ${m.accent}55` } : undefined}
                >
                  {isFeatured && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-gradient-to-r from-magenta to-purple px-3 py-1 font-display text-[10px] font-bold tracking-[0.2em] text-white shadow-[0_0_20px_rgba(168,85,247,.5)]">
                      FIRST IN NAROL
                    </span>
                  )}
                  <div className="flex items-center gap-3">
                    <span className="grid h-11 w-11 place-items-center rounded-xl" style={{ background: `${m.accent}18`, color: m.accent }}>
                      <ZoneIcon kind={m.kind} size={22} />
                    </span>
                    <h3 className="font-display text-sm font-bold uppercase leading-tight tracking-wider text-white">{z.name}</h3>
                  </div>
                  <div className="mt-7 flex items-end gap-1">
                    {zp.varies && <span className="mb-2 text-sm text-mute">from</span>}
                    <span className="font-display text-5xl font-black text-white">{zp.min === null ? '—' : formatINR(zp.min)}</span>
                    <span className="mb-2 text-sm text-mute">/ hour</span>
                  </div>
                  <p className="mt-1 text-xs text-mute">{zp.varies ? 'per seat · price depends on the game' : zp.min === null ? 'ask us for prices' : 'per seat'}</p>
                  <div className="my-6 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />
                  <ul className="space-y-2.5 text-sm text-ink/80">
                    {m.perks.map((p) => (
                      <li key={p} className="flex items-start gap-2.5">
                        <Check size={16} className="mt-0.5 shrink-0" style={{ color: m.accent }} /> {p}
                      </li>
                    ))}
                    <li className="flex items-start gap-2.5">
                      <Check size={16} className="mt-0.5 shrink-0" style={{ color: m.accent }} /> {zGames.length} game{zGames.length === 1 ? '' : 's'} ready to play
                    </li>
                  </ul>
                  <Link
                    to={`/book?zone=${z.id}`}
                    className={clsx('mt-8 w-full', isFeatured ? 'btn-neon' : 'btn-ghost')}
                  >
                    <Zap size={14} /> Book {m.label}
                  </Link>
                </div>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}
