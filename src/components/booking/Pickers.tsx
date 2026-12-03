import { motion } from 'framer-motion'
import { CalendarDays, Loader2, RefreshCw } from 'lucide-react'
import { useMemo, useRef } from 'react'
import clsx from 'clsx'
import type { Game, SlotAvailability, Zone } from '../../lib/types'
import { zoneMeta } from '../../lib/zoneMeta'
import { ZoneIcon } from '../ui/Icons'
import { GameCover } from '../ui/GameImage'
import { addDays, formatINR, formatTime, istToday } from '../../lib/format'
import { zonePrice } from '../../lib/pricing'

export function ZonePicker({ zones, games = [], value, onChange }: { zones: Zone[]; games?: Game[]; value: string | null; onChange: (id: string) => void }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {zones.map((z) => {
        const m = zoneMeta(z)
        const p = zonePrice(z, games)
        const active = value === z.id
        return (
          <motion.button
            type="button"
            key={z.id}
            whileTap={{ scale: 0.98 }}
            onClick={() => onChange(z.id)}
            aria-pressed={active}
            className={clsx(
              'relative flex items-center gap-4 overflow-hidden rounded-2xl border p-4 text-left transition',
              active ? 'bg-white/[0.06]' : 'border-white/10 bg-white/[0.02] hover:border-white/25 hover:bg-white/[0.04]',
            )}
            style={active ? { borderColor: m.accent, boxShadow: `0 0 0 1px ${m.accent}, 0 0 30px ${m.accent}33` } : undefined}
          >
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl" style={{ background: `${m.accent}18`, color: m.accent }}>
              <ZoneIcon kind={m.kind} size={24} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-sm font-bold uppercase tracking-wide text-white">{z.name}</span>
              <span className="mt-0.5 block text-xs text-mute">{m.tagline}</span>
            </span>
            <span className="text-right">
              {p.varies && <span className="block text-[10px] uppercase tracking-wider text-mute">from</span>}
              <span className="block font-display text-lg font-black text-white">{p.min === null ? '—' : formatINR(p.min)}</span>
              <span className="block text-[10px] uppercase tracking-wider text-mute">/hour</span>
            </span>
          </motion.button>
        )
      })}
    </div>
  )
}

export function GamePicker({
  games,
  value,
  onChange,
  allowNone = true,
  priceOf,
}: {
  games: Game[]
  value: string | null
  onChange: (id: string | null) => void
  /** false when the zone has no price of its own, so a game must be picked */
  allowNone?: boolean
  /** show a price tag on each game (used when prices differ between games) */
  priceOf?: (g: Game) => number | null
}) {
  return (
    <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
      {allowNone && (
      <button
        type="button"
        onClick={() => onChange(null)}
        aria-pressed={value === null}
        className={clsx(
          'flex aspect-[3/4] flex-col items-center justify-center gap-2 rounded-2xl border p-3 text-center transition',
          value === null ? 'border-cyan bg-cyan/10 shadow-[0_0_24px_rgba(0,240,255,.25)]' : 'border-dashed border-white/15 hover:border-white/30',
        )}
      >
        <span className="font-display text-xs font-bold uppercase tracking-wider text-white">No preference</span>
        <span className="text-[11px] text-mute">Decide at the arena</span>
      </button>
      )}
      {games.map((g) => {
        const active = value === g.id
        const price = priceOf?.(g)
        return (
          <button
            type="button"
            key={g.id}
            onClick={() => onChange(g.id)}
            aria-pressed={active}
            className={clsx(
              'group relative aspect-[3/4] overflow-hidden rounded-2xl border text-left transition',
              active ? 'border-cyan shadow-[0_0_24px_rgba(0,240,255,.3)]' : 'border-white/10 hover:border-white/30',
            )}
          >
            <GameCover labelled name={g.name} uploaded={g.image_url} className="absolute inset-0 transition-transform duration-500 group-hover:scale-105" />
            <span className="absolute inset-0 bg-gradient-to-t from-void via-void/40 to-transparent" />
            <span className="absolute inset-x-0 bottom-0 p-3 font-display text-[11px] font-bold uppercase leading-tight tracking-wide text-white">{g.name}</span>
            {active && <span className="absolute right-2 top-2 h-3 w-3 rounded-full bg-cyan shadow-[0_0_12px_#00F0FF]" />}
            {priceOf && (
              <span className="absolute left-2 top-2 rounded-full border border-white/15 bg-void/80 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur">
                {price == null ? '—' : `${formatINR(price)}/hr`}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

export function DatePicker({ value, onChange, days = 14, minDate }: { value: string | null; onChange: (d: string) => void; days?: number; minDate?: string }) {
  const today = minDate ?? istToday()
  const list = useMemo(() => Array.from({ length: days }, (_, i) => addDays(today, i)), [today, days])
  const inputRef = useRef<HTMLInputElement>(null)
  const outside = value && !list.includes(value)

  return (
    <div>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
        {list.map((d, i) => {
          const [y, m, dd] = d.split('-').map(Number)
          const dt = new Date(Date.UTC(y, m - 1, dd))
          const active = value === d
          return (
            <button
              type="button"
              key={d}
              onClick={() => onChange(d)}
              aria-pressed={active}
              className={clsx(
                'flex w-[68px] shrink-0 flex-col items-center rounded-2xl border px-2 py-3 transition',
                active ? 'border-cyan bg-cyan/10 text-white shadow-[0_0_20px_rgba(0,240,255,.25)]' : 'border-white/10 bg-white/[0.02] text-ink/80 hover:border-white/25',
              )}
            >
              <span className="text-[10px] font-semibold uppercase tracking-wider text-mute">
                {i === 0 ? 'Today' : i === 1 ? 'Tmrw' : dt.toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' })}
              </span>
              <span className="mt-1 font-display text-xl font-black">{dd}</span>
              <span className="text-[10px] uppercase text-mute">{dt.toLocaleDateString('en-IN', { month: 'short', timeZone: 'UTC' })}</span>
            </button>
          )
        })}
      </div>
      <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-sm text-mute hover:text-cyan">
        <CalendarDays size={16} />
        {outside ? <span className="text-white">Selected: {value}</span> : 'Pick another date'}
        <input
          ref={inputRef}
          type="date"
          min={today}
          value={value ?? ''}
          onChange={(e) => e.target.value && e.target.value >= today && onChange(e.target.value)}
          className="field !w-auto !py-1.5 text-xs"
        />
      </label>
    </div>
  )
}

export function SlotPicker({
  slots,
  loading,
  error,
  value,
  onChange,
  onRetry,
}: {
  slots: SlotAvailability[]
  loading: boolean
  error: string | null
  value: string | null
  onChange: (s: SlotAvailability) => void
  onRetry: () => void
}) {
  if (loading && !slots.length)
    return (
      <div className="flex items-center gap-3 py-10 text-mute">
        <Loader2 className="animate-spin text-cyan" size={18} /> Loading live availability…
      </div>
    )
  if (error)
    return (
      <div className="rounded-2xl border border-magenta/40 bg-magenta/10 p-5 text-sm text-white">
        {error}
        <button type="button" onClick={onRetry} className="ml-3 inline-flex items-center gap-1 text-cyan underline">
          <RefreshCw size={14} /> Retry
        </button>
      </div>
    )
  if (!slots.length)
    return (
      <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 text-sm text-mute">
        No open slots on this date. Try another day, or WhatsApp us — we’ll try to fit you in.
      </div>
    )

  return (
    <div>
      <p className="mb-3 flex items-center gap-2 text-xs text-mute">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#25D366] opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-[#25D366]" />
        </span>
        Live — seats update in real time
      </p>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {slots.map((s) => {
          const full = s.seats_left <= 0
          const active = value === s.slot_id
          const low = !full && s.seats_left <= 2
          return (
            <button
              type="button"
              key={s.slot_id}
              disabled={full}
              onClick={() => onChange(s)}
              aria-pressed={active}
              className={clsx(
                'flex items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left text-sm transition',
                full && 'cursor-not-allowed border-white/5 bg-white/[0.01] text-mute/60',
                !full && !active && 'border-white/10 bg-white/[0.03] text-white hover:border-cyan/50',
                active && 'border-cyan bg-cyan/10 text-white shadow-[0_0_20px_rgba(0,240,255,.25)]',
              )}
            >
              <span className={clsx('font-semibold', full && 'line-through')}>
                {formatTime(s.start_time)} – {formatTime(s.end_time)}
              </span>
              <span
                className={clsx(
                  'rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide',
                  full ? 'bg-white/5 text-mute' : low ? 'bg-magenta/15 text-magenta' : 'bg-cyan/10 text-cyan',
                )}
              >
                {full ? 'Full' : `${s.seats_left} seat${s.seats_left === 1 ? '' : 's'} left`}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function SeatStepper({ value, max, onChange }: { value: number; max: number; onChange: (n: number) => void }) {
  return (
    <div className="inline-flex items-center rounded-xl border border-white/10 bg-white/[0.04]">
      <button type="button" onClick={() => onChange(Math.max(1, value - 1))} disabled={value <= 1} className="h-11 w-11 text-xl text-white disabled:opacity-30" aria-label="Fewer seats">
        −
      </button>
      <span className="w-10 text-center font-display text-lg font-bold text-white" aria-live="polite">
        {value}
      </span>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} className="h-11 w-11 text-xl text-white disabled:opacity-30" aria-label="More seats">
        +
      </button>
    </div>
  )
}
