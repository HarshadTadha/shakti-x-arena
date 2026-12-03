import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, ArrowLeft, ArrowRight, Check, Copy, Loader2, Share2, Zap } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import clsx from 'clsx'
import { useSiteData } from '../lib/SiteData'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { useSlotAvailability } from '../hooks/useSlotAvailability'
import { DatePicker, GamePicker, SeatStepper, SlotPicker, ZonePicker } from '../components/booking/Pickers'
import { formatDate, formatINR, formatTime, friendlyError, isValidIndianMobile, istToday, normalisePhone, slotHours } from '../lib/format'
import type { SlotAvailability } from '../lib/types'
import { zoneMeta } from '../lib/zoneMeta'
import { gameRate, zonePrice } from '../lib/pricing'
import { ZoneIcon, WhatsAppIcon } from '../components/ui/Icons'
import { waLink } from '../config/site'
import { LogoMark } from '../components/ui/Logo'
import { SmartImage } from '../components/ui/SmartImage'
import { scrollToTop } from '../lib/scroll'

const STEPS = ['Zone', 'Game', 'Date', 'Slot', 'Details', 'Confirm'] as const

interface Result {
  slot: SlotAvailability
  code: string
  total: number
  seats: number
  demo: boolean
}

export default function Book() {
  const { zones, games, contact, loading: dataLoading, live } = useSiteData()
  const [params, setParams] = useSearchParams()
  const [step, setStep] = useState(0)
  const [zoneId, setZoneId] = useState<string | null>(null)
  const [gameId, setGameId] = useState<string | null>(null)
  const [date, setDate] = useState<string | null>(istToday())
  const [slot, setSlot] = useState<SlotAvailability | null>(null)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [seats, setSeats] = useState(1)
  const [touched, setTouched] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<Result | null>(null)

  const backendDown = isSupabaseConfigured && !dataLoading && !live
  const zone = zones.find((z) => z.id === zoneId) ?? null
  const zoneGames = useMemo(() => games.filter((g) => g.zone_id === zoneId), [games, zoneId])
  const game = zoneGames.find((g) => g.id === gameId) ?? null
  const { slots, loading, error: slotError, reload } = useSlotAvailability(zoneId, date)

  useEffect(() => {
    document.title = 'Book a Slot — SHAKTI X ARENA'
  }, [])

  useEffect(() => {
    if (result) scrollToTop()
  }, [result])

  // Pre-select from ?zone=&game= (links from zone & game cards)
  useEffect(() => {
    if (dataLoading) return
    const z = params.get('zone')
    const g = params.get('game')
    if (z && zones.some((x) => x.id === z)) {
      setZoneId(z)
      if (g && games.some((x) => x.id === g && x.zone_id === z)) {
        setGameId(g)
        setStep(2)
      } else setStep(1)
    }
  }, [dataLoading]) // eslint-disable-line react-hooks/exhaustive-deps

  // Keep selected slot in sync with live seat counts
  const liveSlot = slot ? slots.find((s) => s.slot_id === slot.slot_id) ?? null : null
  const seatsLeft = liveSlot?.seats_left ?? 0
  useEffect(() => {
    if (slot && !loading && !liveSlot) setSlot(null) // slot vanished (started / deactivated)
    if (liveSlot && seats > liveSlot.seats_left && liveSlot.seats_left > 0) setSeats(liveSlot.seats_left)
  }, [liveSlot, slot, loading, seats])

  const hours = slot ? slotHours(slot.start_time, slot.end_time) : 0
  // Game price overrides the zone price. A zone with no price of its own needs a game to be chosen.
  const rate = zone ? gameRate(game, zone) : null
  const needsGame = !!zone && zone.price_per_hour == null
  const pricesVary = !!zone && zonePrice(zone, zoneGames).varies
  const total = rate !== null ? rate * hours * seats : 0

  const nameOk = name.trim().length >= 2
  const phoneOk = isValidIndianMobile(phone)
  const emailOk = !email.trim() || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())
  const detailsOk = nameOk && phoneOk && emailOk && seats >= 1 && seats <= seatsLeft

  const canNext = [!!zone, rate !== null, !!date, !!liveSlot && seatsLeft > 0, detailsOk, true][step]

  const go = (s: number) => {
    setError(null)
    setStep(s)
    if (window.scrollY > 300) scrollToTop()
  }

  const pickZone = (id: string) => {
    if (id !== zoneId) {
      setGameId(null)
      setSlot(null)
    }
    setZoneId(id)
    setParams({ zone: id }, { replace: true })
    go(1)
  }

  const submit = async (e?: FormEvent) => {
    e?.preventDefault()
    if (!zone || !slot || !detailsOk) return
    setSubmitting(true)
    setError(null)
    try {
      if (!isSupabaseConfigured) {
        await new Promise((r) => setTimeout(r, 700))
        setResult({ slot, code: `DEMO-${Math.random().toString(36).slice(2, 8).toUpperCase()}`, total, seats, demo: true })
        return
      }
      const { data, error: err } = await supabase.rpc('book_slot', {
        p_slot_id: slot.slot_id,
        p_game_id: gameId,
        p_name: name.trim(),
        p_phone: normalisePhone(phone),
        p_email: email.trim() || null,
        p_seats: seats,
        p_source: 'online',
      })
      if (err) throw err
      const d = data as { booking_code: string; total_amount: number; seats: number }
      setResult({ slot, code: d.booking_code, total: Number(d.total_amount), seats: d.seats, demo: false })
      void reload()
    } catch (err) {
      setError(friendlyError(err))
      void reload()
    } finally {
      setSubmitting(false)
    }
  }

  const reset = () => {
    setResult(null)
    setSlot(null)
    setSeats(1)
    setStep(zone ? 2 : 0)
  }

  if (result && zone)
    return (
      <Success
        result={result}
        zoneName={zone.name}
        gameName={game?.name ?? null}
        date={result.slot.slot_date}
        start={result.slot.start_time}
        end={result.slot.end_time}
        name={name.trim()}
        whatsapp={contact.whatsapp}
        onAgain={reset}
      />
    )

  return (
    <section className="relative min-h-screen overflow-clip pb-24 pt-28 md:pt-36">
      <div className="pointer-events-none absolute inset-0 grid-bg opacity-20 [mask-image:linear-gradient(to_bottom,black,transparent_70%)]" />
      <div className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-cyan/15 blur-[120px]" />
      <div className="pointer-events-none absolute -right-40 top-60 h-96 w-96 rounded-full bg-magenta/10 blur-[120px]" />

      <div className="relative mx-auto max-w-6xl px-5 md:px-6">
        <span className="eyebrow">Book your slot</span>
        <h1 className="mt-4 font-display text-4xl font-black uppercase leading-none tracking-tight text-white md:text-6xl">
          Lock in your <span className="text-gradient">session</span>
        </h1>
        <p className="mt-4 max-w-xl text-mute">Six quick steps. Live seat availability. Instant booking code. Pay at the arena.</p>

        {!isSupabaseConfigured && (
          <Banner tone="warn">
            <b>Demo mode:</b> Supabase is not connected yet, so slots are simulated and bookings are not saved. Add your keys to <code>.env</code> (see README).
          </Banner>
        )}
        {backendDown && (
          <Banner tone="error">
            We can’t reach the booking server right now. Please try again in a moment, or WhatsApp us at {contact.phone}.
          </Banner>
        )}

        {/* Stepper */}
        <ol className="mt-10 flex items-center gap-1 overflow-x-auto pb-2 md:gap-2">
          {STEPS.map((s, i) => {
            const done = i < step
            const cur = i === step
            const reachable = i <= step
            return (
              <li key={s} className="flex shrink-0 items-center gap-1 md:gap-2">
                <button
                  type="button"
                  disabled={!reachable}
                  onClick={() => reachable && go(i)}
                  className={clsx(
                    'flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition',
                    cur && 'border-cyan bg-cyan/10 text-white',
                    done && 'border-white/15 text-ink hover:border-cyan/50',
                    !reachable && 'border-white/5 text-mute/60',
                  )}
                >
                  <span className={clsx('grid h-5 w-5 place-items-center rounded-full text-[10px]', cur ? 'bg-cyan text-void' : done ? 'bg-white/15 text-white' : 'bg-white/5')}>
                    {done ? <Check size={11} strokeWidth={3} /> : i + 1}
                  </span>
                  {s}
                </button>
                {i < STEPS.length - 1 && <span className={clsx('h-px w-4 md:w-8', i < step ? 'bg-cyan/60' : 'bg-white/10')} />}
              </li>
            )
          })}
        </ol>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_340px]">
          <div className="glass min-w-0 p-5 md:p-8">
            {isSupabaseConfigured && dataLoading ? (
              <div className="flex items-center gap-3 py-16 text-mute">
                <Loader2 className="animate-spin text-cyan" /> Loading zones…
              </div>
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={step}
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -24 }}
                  transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                >
                  {step === 0 && (
                    <Step title="Choose your zone" sub="Price is per seat, per hour.">
                      <ZonePicker zones={zones} games={games} value={zoneId} onChange={pickZone} />
                    </Step>
                  )}
                  {step === 1 && (
                    <Step
                      title={needsGame ? 'Choose your game' : 'Preferred game'}
                      sub={needsGame ? 'Prices in this zone depend on the game you play.' : pricesVary ? 'Optional — some games have their own price, shown on each card.' : 'Optional — tell us what you want to play and we’ll have it loaded.'}
                    >
                      {zoneGames.length ? (
                        <GamePicker games={zoneGames} value={gameId} onChange={setGameId} allowNone={!needsGame} priceOf={pricesVary || needsGame ? (g) => gameRate(g, zone) : undefined} />
                      ) : needsGame ? (
                        <p className="text-mute">Pricing for this zone isn’t set up yet — please WhatsApp us at {contact.phone} to book.</p>
                      ) : (
                        <p className="text-mute">No specific games listed for this zone — you can choose at the arena.</p>
                      )}
                    </Step>
                  )}
                  {step === 2 && (
                    <Step title="Pick a date" sub="Bookings open for today and upcoming days.">
                      <DatePicker
                        value={date}
                        onChange={(d) => {
                          setDate(d)
                          setSlot(null)
                        }}
                      />
                    </Step>
                  )}
                  {step === 3 && (
                    <Step title="Choose a time slot" sub={date ? formatDate(date) : ''}>
                      <SlotPicker
                        slots={slots}
                        loading={loading}
                        error={slotError}
                        value={slot?.slot_id ?? null}
                        onRetry={reload}
                        onChange={(s) => {
                          setSlot(s)
                          if (seats > s.seats_left) setSeats(Math.max(1, s.seats_left))
                        }}
                      />
                    </Step>
                  )}
                  {step === 4 && (
                    <Step title="Your details" sub="We’ll only use these to confirm your booking.">
                      <form
                        className="grid gap-5 md:grid-cols-2"
                        onSubmit={(e) => {
                          e.preventDefault()
                          setTouched(true)
                          if (detailsOk) go(5)
                        }}
                        noValidate
                      >
                        <Field label="Full name" error={touched && !nameOk ? 'Please enter your name.' : null}>
                          <input className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="e.g. Rahul Patel" maxLength={80} />
                        </Field>
                        <Field label="Mobile number" error={touched && !phoneOk ? 'Enter a valid 10-digit Indian mobile number.' : null}>
                          <div className="flex">
                            <span className="grid place-items-center rounded-l-[0.8rem] border border-r-0 border-white/10 bg-white/[0.06] px-3 text-sm text-mute">+91</span>
                            <input
                              className="field !rounded-l-none"
                              value={phone}
                              onChange={(e) => setPhone(e.target.value.replace(/[^\d+ ]/g, '').slice(0, 14))}
                              inputMode="numeric"
                              autoComplete="tel-national"
                              placeholder="98765 43210"
                            />
                          </div>
                        </Field>
                        <Field label="Email (optional)" error={touched && !emailOk ? 'That email doesn’t look right.' : null}>
                          <input className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com" />
                        </Field>
                        <Field label={`Seats (max ${seatsLeft})`}>
                          <SeatStepper value={seats} max={Math.max(1, seatsLeft)} onChange={setSeats} />
                        </Field>
                        <button type="submit" className="hidden" />
                      </form>
                    </Step>
                  )}
                  {step === 5 && zone && slot && (
                    <Step title="Confirm booking" sub="Double-check everything, then lock it in.">
                      <dl className="grid gap-3 text-sm sm:grid-cols-2">
                        <Info k="Zone" v={zone.name} />
                        <Info k="Game" v={game?.name ?? 'No preference'} />
                        <Info k="Date" v={formatDate(slot.slot_date)} />
                        <Info k="Time" v={`${formatTime(slot.start_time)} – ${formatTime(slot.end_time)}`} />
                        <Info k="Name" v={name.trim()} />
                        <Info k="Mobile" v={`+91 ${normalisePhone(phone)}`} />
                        {email.trim() && <Info k="Email" v={email.trim()} />}
                        <Info k="Seats" v={String(seats)} />
                      </dl>
                      <p className="mt-5 text-xs text-mute">Payment is collected at the arena. Please arrive 5–10 minutes early.</p>
                    </Step>
                  )}
                </motion.div>
              </AnimatePresence>
            )}

            {error && (
              <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} role="alert" className="mt-6 flex items-start gap-3 rounded-xl border border-magenta/50 bg-magenta/10 p-4 text-sm text-white">
                <AlertTriangle size={18} className="mt-0.5 shrink-0 text-magenta" />
                <div>
                  {error}
                  {step === 5 && (
                    <button type="button" onClick={() => go(3)} className="ml-2 text-cyan underline">
                      Pick another slot
                    </button>
                  )}
                </div>
              </motion.div>
            )}

            <div className="mt-8 flex items-center justify-between gap-3 border-t border-white/10 pt-6">
              <button type="button" onClick={() => go(Math.max(0, step - 1))} disabled={step === 0} className="btn-ghost !px-4 disabled:invisible">
                <ArrowLeft size={16} /> Back
              </button>
              {step < 5 ? (
                <button
                  type="button"
                  className="btn-neon"
                  disabled={step !== 4 && !canNext}
                  onClick={() => {
                    if (step === 4) {
                      setTouched(true)
                      if (!detailsOk) return
                    }
                    go(step + 1)
                  }}
                >
                  {step === 1 && !gameId && !needsGame ? 'Skip' : 'Continue'} <ArrowRight size={16} />
                </button>
              ) : (
                <button type="button" className="btn-neon" onClick={() => submit()} disabled={submitting || backendDown || !liveSlot}>
                  {submitting ? <Loader2 size={16} className="animate-spin" /> : <Zap size={16} />}
                  {submitting ? 'Booking…' : `Confirm · ${formatINR(total)}`}
                </button>
              )}
            </div>
          </div>

          {/* Summary */}
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <div className="glass overflow-hidden">
              {zone ? (
                <div className="relative h-28 overflow-hidden">
                  <SmartImage src={zoneMeta(zone).image} alt="" wrapperClassName="h-full w-full" className="opacity-60" />
                  <div className="absolute inset-0 bg-gradient-to-t from-void-2 to-transparent" />
                  <span className="absolute bottom-3 left-5 flex items-center gap-2 font-display text-sm font-bold uppercase text-white">
                    <ZoneIcon kind={zoneMeta(zone).kind} size={18} style={{ color: zoneMeta(zone).accent }} /> {zone.name}
                  </span>
                </div>
              ) : (
                <div className="p-5 pb-0 font-display text-xs tracking-[0.25em] text-mute">YOUR BOOKING</div>
              )}
              <div className="space-y-3 p-5 text-sm">
                <Sum k="Game" v={zone ? game?.name ?? 'No preference' : '—'} />
                <Sum k="Date" v={date && step >= 2 ? formatDate(date, { weekday: 'short', day: 'numeric', month: 'short' }) : '—'} />
                <Sum k="Time" v={slot ? `${formatTime(slot.start_time)} – ${formatTime(slot.end_time)}` : '—'} />
                <Sum k="Seats" v={slot ? String(seats) : '—'} />
                {liveSlot && <Sum k="Seats left" v={`${seatsLeft}`} accent />}
                <div className="h-px bg-white/10" />
                <div className="flex items-end justify-between">
                  <span className="text-mute">Total</span>
                  <span className="font-display text-2xl font-black text-white">{formatINR(total)}</span>
                </div>
                {zone && slot && rate !== null && (
                  <p className="text-right text-[11px] text-mute">
                    {formatINR(rate)}/hr × {hours} hr × {seats} seat{seats > 1 ? 's' : ''}
                  </p>
                )}
              </div>
            </div>
            <a href={waLink(contact.whatsapp, 'Hi! I need help booking a slot.')} target="_blank" rel="noopener noreferrer" className="mt-4 flex items-center justify-center gap-2 text-sm text-mute hover:text-[#25D366]">
              <WhatsAppIcon size={16} /> Need help? WhatsApp us
            </a>
          </aside>
        </div>
      </div>
    </section>
  )
}

function Banner({ tone, children }: { tone: 'warn' | 'error'; children: ReactNode }) {
  return (
    <div className={clsx('mt-6 flex items-start gap-3 rounded-xl border p-4 text-sm', tone === 'warn' ? 'border-amber-400/40 bg-amber-400/10 text-amber-100' : 'border-magenta/50 bg-magenta/10 text-white')}>
      <AlertTriangle size={18} className="mt-0.5 shrink-0" />
      <p>{children}</p>
    </div>
  )
}

function Step({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="font-display text-xl font-bold uppercase tracking-wide text-white md:text-2xl">{title}</h2>
      {sub && <p className="mt-1 text-sm text-mute">{sub}</p>}
      <div className="mt-6">{children}</div>
    </div>
  )
}

function Field({ label, error, children }: { label: string; error?: string | null; children: ReactNode }) {
  return (
    <div>
      <span className="label">{label}</span>
      {children}
      {error && <p className="mt-1.5 text-xs text-magenta">{error}</p>}
    </div>
  )
}

const Info = ({ k, v }: { k: string; v: string }) => (
  <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
    <dt className="text-[10px] uppercase tracking-[0.2em] text-mute">{k}</dt>
    <dd className="mt-1 font-semibold text-white">{v}</dd>
  </div>
)

const Sum = ({ k, v, accent }: { k: string; v: string; accent?: boolean }) => (
  <div className="flex items-center justify-between gap-3">
    <span className="text-mute">{k}</span>
    <span className={clsx('text-right font-medium', accent ? 'text-cyan' : 'text-white')}>{v}</span>
  </div>
)

function Success({
  result,
  zoneName,
  gameName,
  date,
  start,
  end,
  name,
  whatsapp,
  onAgain,
}: {
  result: Result
  zoneName: string
  gameName: string | null
  date: string
  start: string
  end: string
  name: string
  whatsapp: string
  onAgain: () => void
}) {
  const [copied, setCopied] = useState(false)
  const msg = [
    `⚡ SHAKTI X ARENA booking confirmed!`,
    `Code: ${result.code}`,
    `Zone: ${zoneName}${gameName ? ` (${gameName})` : ''}`,
    `Date: ${formatDate(date)}`,
    `Time: ${formatTime(start)} – ${formatTime(end)}`,
    `Seats: ${result.seats} · Total: ${formatINR(result.total)}`,
    `Name: ${name}`,
    `📍 Rashmi South Park, Opp. Karnavati 3, Narolgam, Ahmedabad`,
  ].join('\n')

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(result.code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      /* clipboard blocked */
    }
  }

  return (
    <section className="relative flex min-h-screen items-center justify-center overflow-clip px-5 pb-20 pt-28">
      <div className="pointer-events-none absolute inset-0 grid-bg opacity-25" />
      {/* energy burst */}
      {Array.from({ length: 18 }).map((_, i) => (
        <motion.span
          key={i}
          className="pointer-events-none absolute left-1/2 top-1/2 h-1.5 w-8 rounded-full"
          style={{ background: ['#00F0FF', '#2B6BFF', '#A855F7'][i % 3], rotate: `${(i * 360) / 18}deg`, transformOrigin: 'left center' }}
          initial={{ x: 0, opacity: 1, scaleX: 0.2 }}
          animate={{ x: 260, opacity: 0, scaleX: 1 }}
          transition={{ duration: 1.2, delay: 0.25, ease: 'easeOut' }}
          aria-hidden
        />
      ))}
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="glass relative w-full max-w-lg p-7 text-center md:p-10"
      >
        <motion.div initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 12, delay: 0.15 }} className="mx-auto w-fit">
          <LogoMark size={76} />
        </motion.div>
        <h1 className="mt-6 font-display text-3xl font-black uppercase text-white md:text-4xl">
          You’re <span className="text-gradient">locked in!</span>
        </h1>
        <p className="mt-2 text-sm text-mute">{result.demo ? 'Demo booking — not saved. Connect Supabase to go live.' : 'Show this code at the counter.'}</p>

        <button onClick={copy} className="group mx-auto mt-6 flex items-center gap-3 whitespace-nowrap rounded-2xl border border-cyan/40 bg-cyan/10 px-5 py-4 font-display text-xl font-black tracking-[0.12em] sm:px-6 sm:text-2xl text-white shadow-[0_0_40px_rgba(0,240,255,.25)] md:text-3xl">
          {result.code}
          {copied ? <Check size={20} className="text-cyan" /> : <Copy size={18} className="text-mute group-hover:text-cyan" />}
        </button>

        <dl className="mt-7 space-y-2.5 rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-left text-sm">
          <Sum k="Zone" v={zoneName} />
          {gameName && <Sum k="Game" v={gameName} />}
          <Sum k="Date" v={formatDate(date)} />
          <Sum k="Time" v={`${formatTime(start)} – ${formatTime(end)}`} />
          <Sum k="Seats" v={String(result.seats)} />
          <div className="h-px bg-white/10" />
          <div className="flex items-center justify-between">
            <span className="text-mute">Total (pay at arena)</span>
            <span className="font-display text-xl font-black text-white">{formatINR(result.total)}</span>
          </div>
        </dl>

        <div className="mt-7 grid gap-3 sm:grid-cols-2">
          <a href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer" className="btn-neon !bg-none !bg-[#25D366] !text-white !shadow-[0_0_30px_rgba(37,211,102,.4)]">
            <Share2 size={16} className="shrink-0" /> Share on WhatsApp
          </a>
          <a href={waLink(whatsapp, msg)} target="_blank" rel="noopener noreferrer" className="btn-ghost">
            <WhatsAppIcon size={16} /> Send to Arena
          </a>
        </div>
        <div className="mt-6 flex justify-center gap-6 text-sm">
          <button onClick={onAgain} className="text-cyan hover:underline">
            Book another slot
          </button>
          <Link to="/" className="text-mute hover:text-white">
            Back to home
          </Link>
        </div>
      </motion.div>
    </section>
  )
}
