import { CalendarCheck, Gauge, IndianRupee, Ticket, Users } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { supabase } from '../../lib/supabase'
import { addDays, formatDate, formatINR, formatTime, istNow, istToday, timeToMinutes } from '../../lib/format'
import type { BookingWithRelations, Slot } from '../../lib/types'
import { Badge, Card, Empty, PageHeader, Spinner, StatCard, statusTone } from '../components/ui'
import { useLoad, useRealtimeRefresh } from '../useAdminData'

const CYAN = '#00F0FF'
const GRID = 'rgba(255,255,255,.06)'
const AXIS = '#9a9ab3'

function ChartTooltip({ active, payload, label, money }: { active?: boolean; payload?: { value: number }[]; label?: string; money?: boolean }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-white/10 bg-void-2/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
      <p className="text-mute">{label}</p>
      <p className="mt-0.5 font-semibold text-white">{money ? formatINR(payload[0].value) : payload[0].value}</p>
    </div>
  )
}

export default function Dashboard() {
  const today = istToday()
  const from = addDays(today, -29)
  const to = addDays(today, 14)

  const { data, loading, error, reload } = useLoad(async () => {
    const [b, s] = await Promise.all([
      supabase
        .from('bookings')
        .select('*, slots!inner(id, zone_id, slot_date, start_time, end_time, capacity, zones(id, name)), games(id, name)')
        .gte('slots.slot_date', from)
        .lte('slots.slot_date', to)
        .neq('status', 'cancelled')
        .limit(5000),
      supabase.from('slots').select('id, capacity, booked_seats, slot_date').eq('slot_date', today).eq('active', true),
    ])
    if (b.error) throw b.error
    if (s.error) throw s.error
    return { bookings: b.data as BookingWithRelations[], todaySlots: s.data as (Pick<Slot, 'id' | 'capacity' | 'slot_date'> & { booked_seats: number })[] }
  }, [from, to, today])

  useRealtimeRefresh('bookings', reload)

  const m = useMemo(() => {
    if (!data) return null
    const { bookings, todaySlots } = data
    const todays = bookings.filter((b) => b.slots?.slot_date === today)
    // Week = Monday..Sunday (IST)
    const [y, mo, d] = today.split('-').map(Number)
    const dow = (new Date(Date.UTC(y, mo - 1, d)).getUTCDay() + 6) % 7
    const weekStart = addDays(today, -dow)
    const weekEnd = addDays(weekStart, 6)
    const week = bookings.filter((b) => b.slots && b.slots.slot_date >= weekStart && b.slots.slot_date <= weekEnd)
    const cap = todaySlots.reduce((a, s) => a + s.capacity, 0)
    const booked = todaySlots.reduce((a, s) => a + (s.booked_seats ?? 0), 0)
    const now = istNow()
    const upcoming = bookings
      .filter((b) => b.status === 'confirmed' && b.slots && (b.slots.slot_date > now.date || (b.slots.slot_date === now.date && timeToMinutes(b.slots.end_time) > now.minutes)))
      .sort((a, b) => `${a.slots!.slot_date}${a.slots!.start_time}`.localeCompare(`${b.slots!.slot_date}${b.slots!.start_time}`))

    const perDay = Array.from({ length: 14 }, (_, i) => {
      const day = addDays(today, i - 13)
      const list = bookings.filter((b) => b.slots?.slot_date === day)
      return {
        day: formatDate(day, { day: 'numeric', month: 'short' }),
        bookings: list.length,
        revenue: list.reduce((a, b) => a + Number(b.total_amount), 0),
      }
    })
    const past30 = bookings.filter((b) => b.slots && b.slots.slot_date <= today)
    const tally = (key: (b: BookingWithRelations) => string | undefined) => {
      const map = new Map<string, number>()
      for (const b of past30) {
        const k = key(b)
        if (k) map.set(k, (map.get(k) ?? 0) + b.seats)
      }
      return [...map.entries()].map(([name, seats]) => ({ name, seats })).sort((a, b) => b.seats - a.seats)
    }
    return {
      todayCount: todays.length,
      todaySeats: todays.reduce((a, b) => a + b.seats, 0),
      revenueToday: todays.reduce((a, b) => a + Number(b.total_amount), 0),
      revenueWeek: week.reduce((a, b) => a + Number(b.total_amount), 0),
      occupancy: cap ? Math.round((booked / cap) * 100) : 0,
      cap,
      booked,
      upcoming: upcoming.slice(0, 8),
      upcomingCount: upcoming.length,
      perDay,
      zones: tally((b) => b.slots?.zones?.name),
      games: tally((b) => b.games?.name).slice(0, 8),
    }
  }, [data, today])

  if (loading && !data) return <Spinner />
  if (error) return <Empty title="Couldn’t load dashboard" sub={error} />
  if (!m) return null

  return (
    <div>
      <PageHeader title="Dashboard" sub="Live overview — refreshes automatically when bookings change." />

      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-5">
        <StatCard label="Today's bookings" value={m.todayCount} icon={<Ticket size={18} />} hint={`${m.upcomingCount} upcoming total`} />
        <StatCard label="Seats today" value={m.todaySeats} icon={<Users size={18} />} accent="#2B6BFF" />
        <StatCard label="Occupancy today" value={`${m.occupancy}%`} icon={<Gauge size={18} />} accent="#A855F7" hint={`${m.booked}/${m.cap} seats`} />
        <StatCard label="Revenue today" value={formatINR(m.revenueToday)} icon={<IndianRupee size={18} />} />
        <StatCard label="Revenue this week" value={formatINR(m.revenueWeek)} icon={<CalendarCheck size={18} />} accent="#2B6BFF" hint="Mon – Sun" />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <Card title="Bookings per day · last 14 days" className="xl:col-span-2">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={m.perDay} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid stroke={GRID} vertical={false} />
                <XAxis dataKey="day" tick={{ fill: AXIS, fontSize: 11 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                <YAxis allowDecimals={false} tick={{ fill: AXIS, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: 'rgba(0,240,255,.06)' }} content={<ChartTooltip />} />
                <Bar dataKey="bookings" fill={CYAN} radius={[4, 4, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card title="Revenue per day · last 14 days">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={m.perDay} margin={{ top: 8, right: 8, left: -6, bottom: 0 }}>
                <CartesianGrid stroke={GRID} vertical={false} />
                <XAxis dataKey="day" tick={{ fill: AXIS, fontSize: 10 }} axisLine={false} tickLine={false} interval={3} />
                <YAxis tick={{ fill: AXIS, fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v >= 1000 ? `${Math.round(v / 100) / 10}k` : v}`} />
                <Tooltip cursor={{ fill: 'rgba(43,107,255,.08)' }} content={<ChartTooltip money />} />
                <Bar dataKey="revenue" fill="#2B6BFF" radius={[4, 4, 0, 0]} maxBarSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card title="Most popular zones · seats, last 30 days">
          {m.zones.length ? <HBar data={m.zones} color={CYAN} /> : <p className="py-8 text-sm text-mute">No bookings yet.</p>}
        </Card>
        <Card title="Most requested games · seats, last 30 days">
          {m.games.length ? <HBar data={m.games} color="#A855F7" /> : <p className="py-8 text-sm text-mute">No game preferences recorded yet.</p>}
        </Card>
      </div>

      <Card title="Upcoming bookings" className="mt-5" action={<Link to="/admin/bookings" className="text-xs text-cyan hover:underline">View all →</Link>}>
        {m.upcoming.length ? (
          <div className="-mx-2 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-[11px] uppercase tracking-wider text-mute">
                <tr>
                  {['Code', 'Customer', 'Zone', 'When', 'Seats', 'Amount', 'Status'].map((h) => (
                    <th key={h} className="px-2 py-2 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {m.upcoming.map((b) => (
                  <tr key={b.id}>
                    <td className="px-2 py-3 font-mono text-xs text-cyan">{b.booking_code}</td>
                    <td className="px-2 py-3 text-white">
                      {b.customer_name}
                      <span className="block text-xs text-mute">{b.phone}</span>
                    </td>
                    <td className="px-2 py-3">{b.slots?.zones?.name}</td>
                    <td className="px-2 py-3">
                      {formatDate(b.slots!.slot_date, { day: 'numeric', month: 'short' })}
                      <span className="block text-xs text-mute">{formatTime(b.slots!.start_time)}</span>
                    </td>
                    <td className="px-2 py-3">{b.seats}</td>
                    <td className="px-2 py-3">{formatINR(b.total_amount)}</td>
                    <td className="px-2 py-3">
                      <Badge tone={statusTone(b.status)}>{b.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="No upcoming bookings" sub="New online and manual bookings will appear here instantly." />
        )}
      </Card>
    </div>
  )
}

function HBar({ data, color }: { data: { name: string; seats: number }[]; color: string }) {
  return (
    <div style={{ height: Math.max(160, data.length * 40) }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }}>
          <CartesianGrid stroke={GRID} horizontal={false} />
          <XAxis type="number" allowDecimals={false} tick={{ fill: AXIS, fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="name" width={140} tick={{ fill: '#e8e8f2', fontSize: 12 }} axisLine={false} tickLine={false} />
          <Tooltip cursor={{ fill: 'rgba(255,255,255,.04)' }} content={<ChartTooltip />} />
          <Bar dataKey="seats" fill={color} radius={[0, 4, 4, 0]} maxBarSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
