import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion'
import { ArrowRight, Calculator, Check, Cpu, Crown, Gamepad2, HeartHandshake, MessageCircle, Minus, Plus, Send, Swords, Trophy, Users, Zap } from 'lucide-react'
import { useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import clsx from 'clsx'
import { useSiteData } from '../../lib/SiteData'
import { zonePrice, zonePriceLabel } from '../../lib/pricing'
import { zoneMeta } from '../../lib/zoneMeta'
import { formatINR } from '../../lib/format'
import { Reveal, SectionHeading, Tilt } from '../ui/Motion'
import { Icon3D } from '../ui/Kit'
import { SmartImage } from '../ui/SmartImage'
import { ZoneIcon } from '../ui/Icons'
import { CountUp } from './Hero'
import { site, waLink } from '../../config/site'

/* ───────── Play · Compete · Connect (from the logo) ───────── */
export function Values() {
  const items = [
    { icon: <Gamepad2 size={28} />, color: '#00E5FF', title: 'Play', text: 'Drop in after college or work and play the biggest titles on proper gear — no setup, no downloads, no waiting.' },
    { icon: <Trophy size={28} />, color: '#2B6BFF', title: 'Compete', text: 'Settle it on the track, the pitch or the ring. Lap-time challenges and friendly tournaments keep the arena buzzing.' },
    { icon: <Users size={28} />, color: '#A855F7', title: 'Connect', text: 'Narol’s new hangout for gamers. Bring your squad, meet rivals, and make the next session a plan.' },
  ]
  return (
    <section className="relative mx-auto max-w-7xl px-5 py-20 md:px-6 md:py-28">
      <SectionHeading
        align="center"
        eyebrow="What we stand for"
        title={
          <>
            Play. Compete. <span className="text-gradient">Connect.</span>
          </>
        }
      />
      <div className="grid gap-5 md:grid-cols-3">
        {items.map((v, i) => (
          <Reveal key={v.title} delay={i * 0.1}>
            <Tilt className="group h-full">
              <div className="glass shine relative h-full p-8 text-center">
                <div className="pointer-events-none absolute inset-x-10 top-0 h-px" style={{ background: `linear-gradient(90deg,transparent,${v.color},transparent)` }} />
                <Icon3D size={76} color={v.color} className="mx-auto">
                  {v.icon}
                </Icon3D>
                <h3 className="mt-8 font-display text-2xl font-black uppercase tracking-wide text-white">{v.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-ink/70">{v.text}</p>
              </div>
            </Tilt>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

/* ───────── Animated stats band ───────── */
export function StatsBand() {
  const { zones, games } = useSiteData()
  const titles = new Set(games.map((g) => g.name)).size
  const stats = [
    { n: zones.length, s: '', l: 'Gaming zones', icon: <Crown size={22} /> },
    { n: titles, s: '+', l: 'Top titles', icon: <Gamepad2 size={22} /> },
    { n: site.totalSeats, s: '+', l: 'Gaming seats', icon: <Cpu size={22} /> },
    { n: 900, s: '°', l: 'Wheel rotation', icon: <Swords size={22} /> },
  ]
  return (
    <section className="relative border-y border-white/5 bg-gradient-to-r from-cyan/[0.04] via-blue/[0.06] to-purple/[0.04] py-14">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-5 md:grid-cols-4 md:px-6">
        {stats.map((s, i) => (
          <Reveal key={s.l} delay={i * 0.08} className="flex items-center gap-4">
            <Icon3D size={52} color={['#00E5FF', '#2B6BFF', '#A855F7', '#00E5FF'][i]}>
              {s.icon}
            </Icon3D>
            <div>
              <p className="font-[family-name:var(--font-tech)] text-3xl font-black text-white md:text-4xl">
                <CountUp to={s.n} suffix={s.s} />
              </p>
              <p className="text-xs uppercase tracking-[0.2em] text-mute">{s.l}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

/* ───────── Price calculator ───────── */
export function PriceCalculator() {
  const { zones, games } = useSiteData()
  const [zoneId, setZoneId] = useState(zones[0]?.id ?? '')
  const [hours, setHours] = useState(2)
  const [seats, setSeats] = useState(1)
  const zone = zones.find((z) => z.id === zoneId) ?? zones[0]
  const price = zone ? zonePrice(zone, games) : null
  const rate = price?.min ?? null
  const total = rate !== null ? rate * hours * seats : 0

  const Stepper = ({ label, value, set, min, max, unit }: { label: string; value: number; set: (n: number) => void; min: number; max: number; unit: string }) => (
    <div>
      <span className="label">{label}</span>
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => set(Math.max(min, value - 1))} className="grid h-11 w-11 place-items-center rounded-xl border border-white/10 bg-white/5 text-white hover:border-cyan" aria-label={`Less ${label}`}>
          <Minus size={16} />
        </button>
        <span className="min-w-[90px] text-center font-[family-name:var(--font-tech)] text-2xl font-black text-white">
          {value} <span className="text-xs font-normal text-mute">{unit}</span>
        </span>
        <button type="button" onClick={() => set(Math.min(max, value + 1))} className="grid h-11 w-11 place-items-center rounded-xl border border-white/10 bg-white/5 text-white hover:border-cyan" aria-label={`More ${label}`}>
          <Plus size={16} />
        </button>
      </div>
    </div>
  )

  return (
    <section className="relative mx-auto max-w-7xl px-5 py-20 md:px-6 md:py-24">
      <div className="glass grid overflow-hidden md:grid-cols-[1.2fr_.8fr]">
        <div className="p-6 md:p-10">
          <div className="flex items-center gap-4">
            <Icon3D size={54}>
              <Calculator size={24} />
            </Icon3D>
            <div>
              <span className="eyebrow">Session calculator</span>
              <h2 className="mt-1 font-display text-2xl font-black uppercase text-white md:text-3xl">How much will it cost?</h2>
            </div>
          </div>
          <div className="mt-8 grid gap-2 sm:grid-cols-2">
            {zones.map((z) => {
              const m = zoneMeta(z)
              const on = z.id === zone?.id
              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => setZoneId(z.id)}
                  aria-pressed={on}
                  className={clsx('flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition', on ? 'bg-white/[0.06] text-white' : 'border-white/10 text-ink/70 hover:border-white/25')}
                  style={on ? { borderColor: m.accent, boxShadow: `0 0 24px ${m.accent}33` } : undefined}
                >
                  <ZoneIcon kind={m.kind} size={18} style={{ color: m.accent }} />
                  <span className="flex-1 font-semibold">{z.name}</span>
                  <span className="text-mute">{zonePriceLabel(zonePrice(z, games), '—')}</span>
                </button>
              )
            })}
          </div>
          <div className="mt-8 flex flex-wrap gap-8">
            <Stepper label="Hours" value={hours} set={setHours} min={1} max={8} unit="hr" />
            <Stepper label="Seats / players" value={seats} set={setSeats} min={1} max={10} unit="seat" />
          </div>
        </div>
        <div className="relative flex flex-col justify-center overflow-hidden border-t border-white/10 bg-gradient-to-br from-cyan/10 via-blue/10 to-purple/10 p-6 text-center md:border-l md:border-t-0 md:p-10">
          <div className="pointer-events-none absolute inset-0 grid-bg opacity-30" />
          <p className="relative text-xs uppercase tracking-[0.3em] text-mute">Estimated total</p>
          <AnimatePresence mode="popLayout">
            <motion.p
              key={total}
              initial={{ y: 30, opacity: 0, rotateX: -60 }}
              animate={{ y: 0, opacity: 1, rotateX: 0 }}
              exit={{ y: -30, opacity: 0, rotateX: 60 }}
              transition={{ duration: 0.35 }}
              className="relative mt-2 font-[family-name:var(--font-tech)] text-5xl font-black text-white md:text-6xl"
            >
              {formatINR(total)}
            </motion.p>
          </AnimatePresence>
          <p className="relative mt-2 text-sm text-mute">
            {rate !== null && `${price?.varies ? 'From ' : ''}${formatINR(rate)}/hr × ${hours} hr × ${seats} seat${seats > 1 ? 's' : ''}`}
            {price?.varies && <span className="block text-[11px]">Some games are priced higher — see the zone page.</span>}
          </p>
          <Link to={zone ? `/book?zone=${zone.id}` : '/book'} className="btn-neon relative mx-auto mt-8">
            <Zap size={16} /> Book this
          </Link>
          <p className="relative mt-4 text-[11px] text-mute">Pay at the arena. Final price is confirmed when you book.</p>
        </div>
      </div>
    </section>
  )
}

/* ───────── FAQ accordion ───────── */
const FAQS = [
  { q: 'Do I need to book in advance?', a: 'Walk-ins are welcome when seats are free, but booking online guarantees your seat — especially for the racing wheel on evenings and weekends.' },
  { q: 'How do I pay?', a: 'Book online for free and pay at the counter when you arrive. Show your booking code (e.g. SXA-7F3K9Q) to the staff.' },
  { q: 'Is the price per person?', a: 'Prices are per seat, per hour. For a group, choose the number of seats while booking and the total is calculated for you.' },
  { q: 'Which steering wheel do you have?', a: 'A Logitech G29 force-feedback wheel with a three-pedal set, playable on PS5 and PC. Staff will help you adjust the seat and settings.' },
  { q: 'Can I cancel or change my slot?', a: 'Just WhatsApp us with your booking code and we’ll cancel or move it for you.' },
]

export function FAQ({ items = FAQS }: { items?: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(0)
  return (
    <section className="relative mx-auto max-w-4xl px-5 py-20 md:px-6 md:py-24">
      <SectionHeading align="center" eyebrow="Good to know" title={<>Frequently asked <span className="text-gradient">questions</span></>} />
      <div className="space-y-3">
        {items.map((f, i) => {
          const on = open === i
          return (
            <Reveal key={f.q} delay={i * 0.04}>
              <div className={clsx('glass-soft overflow-hidden transition', on && 'border-cyan/40 shadow-[0_0_30px_rgba(0,229,255,.1)]')}>
                <button onClick={() => setOpen(on ? null : i)} aria-expanded={on} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left">
                  <span className="font-semibold text-white">{f.q}</span>
                  <motion.span animate={{ rotate: on ? 45 : 0 }} className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/15 text-cyan">
                    <Plus size={16} />
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {on && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}>
                      <p className="px-5 pb-5 text-sm leading-relaxed text-ink/75">{f.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </Reveal>
          )
        })}
      </div>
    </section>
  )
}

/* ───────── WhatsApp enquiry form ───────── */
export function WhatsAppForm() {
  const { contact, zones } = useSiteData()
  const [name, setName] = useState('')
  const [zone, setZone] = useState('')
  const [msg, setMsg] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const text = [`Hi SHAKTI X ARENA! I'm ${name || 'interested'}.`, zone && `Zone: ${zone}`, msg].filter(Boolean).join('\n')
    window.open(waLink(contact.whatsapp, text), '_blank', 'noopener')
  }
  return (
    <form onSubmit={submit} className="glass grid gap-4 p-6 md:p-8">
      <div className="flex items-center gap-4">
        <Icon3D size={52} color="#25D366">
          <MessageCircle size={24} />
        </Icon3D>
        <div>
          <h3 className="font-display text-xl font-black uppercase text-white">Quick message</h3>
          <p className="text-sm text-mute">Opens WhatsApp with your message ready to send.</p>
        </div>
      </div>
      <label>
        <span className="label">Your name</span>
        <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Rahul" />
      </label>
      <label>
        <span className="label">Interested in</span>
        <select className="field" value={zone} onChange={(e) => setZone(e.target.value)}>
          <option value="">Anything / not sure</option>
          {zones.map((z) => (
            <option key={z.id}>{z.name}</option>
          ))}
          <option>Birthday / group party</option>
          <option>Tournament</option>
        </select>
      </label>
      <label>
        <span className="label">Message</span>
        <textarea className="field min-h-[110px]" value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Tell us the date, time and how many players…" />
      </label>
      <button className="btn-neon !bg-none !bg-[#25D366] !text-white !shadow-[0_0_30px_rgba(37,211,102,.35)]">
        <Send size={16} /> Send on WhatsApp
      </button>
    </form>
  )
}

/* ───────── Alternating zone rows for /zones ───────── */
export function ZoneRows() {
  const { zones, games } = useSiteData()
  return (
    <section className="relative mx-auto max-w-7xl space-y-24 px-5 py-20 md:space-y-32 md:px-6 md:py-28">
      {zones.map((z, i) => (
        <ZoneRow key={z.id} index={i} zoneId={z.id} gamesCount={games.filter((g) => g.zone_id === z.id).length} />
      ))}
    </section>
  )
}

function ZoneRow({ zoneId, index, gamesCount }: { zoneId: string; index: number; gamesCount: number }) {
  const { zones, games } = useSiteData()
  const z = zones.find((x) => x.id === zoneId)!
  const m = zoneMeta(z)
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], ['-12%', '12%'])
  const rot = useTransform(scrollYProgress, [0, 0.5, 1], [index % 2 ? -6 : 6, 0, index % 2 ? 6 : -6])
  const flip = index % 2 === 1
  const zGames = useMemo(() => games.filter((g) => g.zone_id === z.id), [games, z.id])
  const zp = zonePrice(z, zGames)

  return (
    <div ref={ref} className={clsx('grid items-center gap-10 lg:grid-cols-2 lg:gap-16', flip && 'lg:[&>*:first-child]:order-2')}>
      <motion.div style={{ rotateY: rot, transformPerspective: 1200 }} className="relative">
        <div className="absolute -inset-4 rounded-[2rem] opacity-40 blur-2xl" style={{ background: `linear-gradient(135deg, ${m.accent}55, ${m.accent2}33)` }} />
        <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-white/10">
          <motion.div style={{ y }} className="absolute -inset-y-[12%] inset-x-0">
            <SmartImage src={m.image} alt={`${z.name} at SHAKTI X ARENA`} wrapperClassName="h-full w-full" />
          </motion.div>
          <div className="absolute inset-0 bg-gradient-to-t from-void/80 via-transparent to-transparent" />
          <div className="absolute bottom-5 left-5 flex items-end gap-2">
            {zp.varies && <span className="mb-1 text-sm text-mute">from</span>}
            <span className="font-[family-name:var(--font-tech)] text-4xl font-black text-white">{zp.min === null ? '—' : formatINR(zp.min)}</span>
            <span className="mb-1 text-sm text-mute">/ hour</span>
          </div>
          <span className="absolute right-5 top-5 font-[family-name:var(--font-tech)] text-6xl font-black text-white/10">0{index + 1}</span>
        </div>
      </motion.div>

      <Reveal>
        <div className="flex items-center gap-4">
          <Icon3D size={60} color={m.accent}>
            <ZoneIcon kind={m.kind} size={28} />
          </Icon3D>
          <p className="font-[family-name:var(--font-tech)] text-[11px] uppercase tracking-[0.3em]" style={{ color: m.accent }}>
            {m.tagline}
          </p>
        </div>
        <h2 className="mt-6 font-display text-3xl font-black uppercase leading-tight text-white md:text-5xl">{z.name}</h2>
        <p className="mt-4 text-ink/75">{z.description}</p>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {m.features.slice(0, 4).map((f) => (
            <li key={f.title} className="flex gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <Check size={18} className="mt-0.5 shrink-0" style={{ color: m.accent }} />
              <span>
                <span className="block text-sm font-semibold text-white">{f.title}</span>
                <span className="block text-xs text-mute">{f.text}</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap gap-2">
          {zGames.map((g) => (
            <span key={g.id} className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-ink/90">
              {g.name}
            </span>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to={`/book?zone=${z.id}`} className="btn-neon">
            <Zap size={16} /> Book {m.label}
          </Link>
          <Link to={`/zones/${z.slug}`} className="btn-ghost">
            Explore zone <ArrowRight size={16} />
          </Link>
        </div>
        <p className="mt-4 text-xs text-mute">{gamesCount} games ready to play</p>
      </Reveal>
    </div>
  )
}

/* ───────── Small feature list used on zone detail ───────── */
export function FeatureGrid({ items, accent }: { items: { title: string; text: string }[]; accent: string }) {
  const icons: ReactNode[] = [<Zap size={24} />, <Cpu size={24} />, <Trophy size={24} />, <HeartHandshake size={24} />]
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((f, i) => (
        <Reveal key={f.title} delay={i * 0.08}>
          <Tilt className="group h-full">
            <div className="glass shine h-full p-6">
              <Icon3D size={56} color={accent}>
                {icons[i % icons.length]}
              </Icon3D>
              <h3 className="mt-6 font-display text-lg font-extrabold uppercase text-white">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink/70">{f.text}</p>
            </div>
          </Tilt>
        </Reveal>
      ))}
    </div>
  )
}
