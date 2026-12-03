import { CheckCircle2, Loader2 } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import type { SlotAvailability } from '../../lib/types'
import { formatDate, formatINR, formatTime, friendlyError, isValidIndianMobile, istToday, normalisePhone, slotHours } from '../../lib/format'
import { useSlotAvailability } from '../../hooks/useSlotAvailability'
import { DatePicker, SeatStepper, SlotPicker, ZonePicker } from '../../components/booking/Pickers'
import { Btn, Card, Empty, Field, PageHeader, Spinner, useToast } from '../components/ui'
import { fetchGames, fetchZones, useLoad } from '../useAdminData'
import { gameRate, zonePrice } from '../../lib/pricing'

/**
 * Walk-in / phone bookings. Uses the SAME book_slot() database function as the website
 * (with source = 'manual'), so online and counter bookings share one seat limit.
 */
export default function ManualBooking() {
  const toast = useToast()
  const { data, loading } = useLoad(async () => ({ zones: (await fetchZones()).filter((z) => z.active), games: await fetchGames() }), [])
  const [zoneId, setZoneId] = useState<string | null>(null)
  const [date, setDate] = useState<string>(istToday())
  const [slot, setSlot] = useState<SlotAvailability | null>(null)
  const [gameId, setGameId] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [seats, setSeats] = useState(1)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<{ code: string; total: number } | null>(null)

  // includeRunning: admins can still book a walk-in into a slot that has already started
  const { slots, loading: sl, error, reload } = useSlotAvailability(zoneId, date, { includeRunning: true })
  const zone = data?.zones.find((z) => z.id === zoneId)
  const games = useMemo(() => (data?.games ?? []).filter((g) => g.zone_id === zoneId), [data, zoneId])
  const liveSlot = slot ? slots.find((s) => s.slot_id === slot.slot_id) : undefined
  const left = liveSlot?.seats_left ?? 0
  const game = games.find((g) => g.id === gameId) ?? null
  const rate = zone ? gameRate(game, zone) : null
  const needsGame = !!zone && zone.price_per_hour == null
  const pricesVary = !!zone && zonePrice(zone, games).varies
  const total = slot && rate !== null ? rate * slotHours(slot.start_time, slot.end_time) * seats : 0

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!slot || !zone) return toast('err', 'Pick a zone, date and slot first.')
    if (name.trim().length < 2) return toast('err', 'Enter the customer name.')
    if (!isValidIndianMobile(phone)) return toast('err', 'Enter a valid 10-digit mobile number.')
    if (rate === null) return toast('err', needsGame ? `Choose a game — ${zone.name} is priced per game.` : 'This game has no price set. Set one in Games.')
    setBusy(true)
    const { data: res, error: err } = await supabase.rpc('book_slot', {
      p_slot_id: slot.slot_id,
      p_game_id: gameId || null,
      p_name: name.trim(),
      p_phone: normalisePhone(phone),
      p_email: email.trim() || null,
      p_seats: seats,
      p_source: 'manual',
    })
    setBusy(false)
    if (err) {
      toast('err', friendlyError(err))
      void reload()
      return
    }
    const r = res as { booking_code: string; total_amount: number }
    setDone({ code: r.booking_code, total: Number(r.total_amount) })
    toast('ok', `Booked ${r.booking_code}`)
    void reload()
  }

  const resetCustomer = () => {
    setDone(null)
    setName('')
    setPhone('')
    setEmail('')
    setSeats(1)
    setGameId('')
    setSlot(null)
  }

  if (loading) return <Spinner />
  if (!data?.zones.length) return <Empty title="No active zones" sub="Create a zone first." />

  return (
    <div>
      <PageHeader title="Manual booking" sub="For walk-ins and phone bookings. Shares the same seat limits as online bookings." />

      {done && (
        <div className="glass mb-6 flex flex-wrap items-center gap-4 p-5">
          <CheckCircle2 className="text-cyan" />
          <div className="flex-1">
            <p className="font-display text-lg font-black tracking-wider text-white">{done.code}</p>
            <p className="text-sm text-mute">
              {name} · {zone?.name} · {slot && `${formatTime(slot.start_time)}`} · {formatINR(done.total)}
            </p>
          </div>
          <Btn variant="ghost" onClick={resetCustomer}>
            New booking
          </Btn>
          <Link to="/admin/bookings">
            <Btn variant="subtle">View bookings</Btn>
          </Link>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[1.3fr_1fr]">
        <div className="min-w-0 space-y-5">
          <Card title="1 · Zone">
            <ZonePicker
              zones={data.zones}
              games={data.games}
              value={zoneId}
              onChange={(id) => {
                setZoneId(id)
                setSlot(null)
                setGameId('')
              }}
            />
          </Card>
          <Card title="2 · Date">
            <DatePicker
              value={date}
              onChange={(d) => {
                setDate(d)
                setSlot(null)
              }}
            />
          </Card>
          <Card title={`3 · Slot${date ? ` — ${formatDate(date)}` : ''}`}>
            {zoneId ? (
              <SlotPicker
                slots={slots}
                loading={sl}
                error={error}
                value={slot?.slot_id ?? null}
                onRetry={reload}
                onChange={(s) => {
                  setSlot(s)
                  setSeats(1)
                }}
              />
            ) : (
              <p className="text-sm text-mute">Choose a zone first.</p>
            )}
          </Card>
        </div>

        <Card title="4 · Customer" className="xl:sticky xl:top-24 xl:self-start">
          <form onSubmit={submit} className="grid gap-4">
            <Field label="Customer name">
              <input className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required />
            </Field>
            <Field label="Mobile number">
              <input className="field" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="numeric" placeholder="10-digit mobile" required />
            </Field>
            <Field label="Email (optional)">
              <input className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            {games.length > 0 && (
              <Field label={needsGame ? 'Game (required — priced per game)' : 'Game (optional)'}>
                <select className="field" value={gameId} onChange={(e) => setGameId(e.target.value)}>
                  <option value="">{needsGame ? 'Choose a game…' : 'No preference'}</option>
                  {games.map((g) => {
                    const r = gameRate(g, zone)
                    return (
                      <option key={g.id} value={g.id}>
                        {g.name}
                        {pricesVary || needsGame ? ` · ${r === null ? 'no price' : `${formatINR(r)}/hr`}` : ''}
                      </option>
                    )
                  })}
                </select>
              </Field>
            )}
            <Field label={`Seats${slot ? ` (max ${left})` : ''}`}>
              <SeatStepper value={seats} max={Math.max(1, left)} onChange={setSeats} />
            </Field>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-mute">Slot</span>
                <span className="text-white">{slot ? `${formatTime(slot.start_time)} – ${formatTime(slot.end_time)}` : '—'}</span>
              </div>
              <div className="mt-2 flex items-end justify-between">
                <span className="text-mute">Total</span>
                <span className="font-display text-xl font-black text-white">{formatINR(total)}</span>
              </div>
            </div>
            <Btn type="submit" disabled={!slot || left < 1 || busy || rate === null} className="!py-3">
              {busy && <Loader2 size={16} className="animate-spin" />} Confirm manual booking
            </Btn>
          </form>
        </Card>
      </div>
    </div>
  )
}
