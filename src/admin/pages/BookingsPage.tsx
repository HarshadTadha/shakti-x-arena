import { Ban, CheckCheck, ChevronLeft, ChevronRight, Download, RotateCcw, Search, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import type { BookingStatus, BookingWithRelations } from '../../lib/types'
import { formatDate, formatINR, formatTime, friendlyError } from '../../lib/format'
import { Badge, Btn, Empty, PageHeader, Spinner, statusTone, useConfirm, useToast } from '../components/ui'
import { fetchZones, useLoad, useRealtimeRefresh } from '../useAdminData'

const PAGE = 20
const SELECT = '*, slots!inner(id, zone_id, slot_date, start_time, end_time, capacity, zones(id, name)), games(id, name)'

interface Filters {
  q: string
  from: string
  to: string
  zone: string
  status: string
  source: string
}
const empty: Filters = { q: '', from: '', to: '', zone: '', status: '', source: '' }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function applyFilters(query: any, f: Filters) {
  let q = query
  const term = f.q.trim().replace(/[,()%*\\]/g, '')
  if (term) q = q.or(`customer_name.ilike.%${term}%,phone.ilike.%${term}%,booking_code.ilike.%${term}%,email.ilike.%${term}%`)
  if (f.from) q = q.gte('slots.slot_date', f.from)
  if (f.to) q = q.lte('slots.slot_date', f.to)
  if (f.zone) q = q.eq('slots.zone_id', f.zone)
  if (f.status) q = q.eq('status', f.status)
  if (f.source) q = q.eq('source', f.source)
  return q
}

const csvCell = (v: unknown) => {
  const s = String(v ?? '')
  // neutralise spreadsheet formula injection and quote
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s
  return `"${safe.replace(/"/g, '""')}"`
}

export default function BookingsPage() {
  const toast = useToast()
  const { confirm, dialog } = useConfirm()
  const zonesQ = useLoad(fetchZones, [])
  const [f, setF] = useState<Filters>(empty)
  const [debounced, setDebounced] = useState<Filters>(empty)
  const [page, setPage] = useState(0)
  const [rows, setRows] = useState<BookingWithRelations[]>([])
  const [count, setCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(f)
      setPage(0)
    }, 300)
    return () => clearTimeout(t)
  }, [f])

  const load = useCallback(async () => {
    setLoading(true)
    const q = applyFilters(supabase.from('bookings').select(SELECT, { count: 'exact' }), debounced)
      .order('created_at', { ascending: false })
      .range(page * PAGE, page * PAGE + PAGE - 1)
    const { data, error, count: c } = await q
    setLoading(false)
    if (error) return toast('err', friendlyError(error))
    setRows(data as BookingWithRelations[])
    setCount(c ?? 0)
  }, [debounced, page, toast])

  useEffect(() => {
    void load()
  }, [load])
  useRealtimeRefresh('bookings', load)

  const setStatus = async (b: BookingWithRelations, status: BookingStatus) => {
    if (status === 'cancelled' && !(await confirm(`Cancel booking ${b.booking_code} for ${b.customer_name}? The ${b.seats} seat(s) will be released.`))) return
    setBusyId(b.id)
    const { error } = await supabase.from('bookings').update({ status }).eq('id', b.id)
    setBusyId(null)
    if (error) return toast('err', friendlyError(error))
    toast('ok', `${b.booking_code} marked ${status}.`)
    void load()
  }

  const exportCsv = async () => {
    setExporting(true)
    const { data, error } = await applyFilters(supabase.from('bookings').select(SELECT), debounced).order('created_at', { ascending: false }).limit(5000)
    setExporting(false)
    if (error) return toast('err', friendlyError(error))
    const list = data as BookingWithRelations[]
    const head = ['Booking code', 'Status', 'Source', 'Customer', 'Phone', 'Email', 'Zone', 'Game', 'Date', 'Start', 'End', 'Seats', 'Amount (INR)', 'Created at']
    const lines = list.map((b) =>
      [b.booking_code, b.status, b.source, b.customer_name, b.phone, b.email, b.slots?.zones?.name, b.games?.name, b.slots?.slot_date, b.slots && formatTime(b.slots.start_time), b.slots && formatTime(b.slots.end_time), b.seats, b.total_amount, new Date(b.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })]
        .map(csvCell)
        .join(','),
    )
    const blob = new Blob(['﻿' + [head.map(csvCell).join(','), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `shakti-x-arena-bookings-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast('ok', `Exported ${list.length} booking(s).`)
  }

  const pages = Math.max(1, Math.ceil(count / PAGE))
  const active = Object.values(f).some(Boolean)

  return (
    <div>
      <PageHeader
        title="Bookings"
        sub={`${count} booking${count === 1 ? '' : 's'} match your filters`}
        actions={
          <>
            <Link to="/admin/manual-booking">
              <Btn variant="ghost">+ Manual booking</Btn>
            </Link>
            <Btn onClick={() => void exportCsv()} loading={exporting}>
              <Download size={16} /> Export CSV
            </Btn>
          </>
        }
      />

      <div className="glass mb-5 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative sm:col-span-2">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-mute" />
          <input className="field !pl-10" placeholder="Name, phone, email or code" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
        </div>
        <input className="field" type="date" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} aria-label="From date" title="From date" />
        <input className="field" type="date" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} aria-label="To date" title="To date" />
        <select className="field" value={f.zone} onChange={(e) => setF({ ...f, zone: e.target.value })} aria-label="Zone">
          <option value="">All zones</option>
          {zonesQ.data?.map((z) => (
            <option key={z.id} value={z.id}>
              {z.name}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <select className="field" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })} aria-label="Status">
            <option value="">Any status</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <select className="field" value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })} aria-label="Source">
            <option value="">Any source</option>
            <option value="online">Online</option>
            <option value="manual">Manual</option>
          </select>
        </div>
        {active && (
          <button onClick={() => setF(empty)} className="flex items-center gap-1 text-xs text-mute hover:text-white sm:col-span-2 lg:col-span-6">
            <X size={13} /> Clear filters
          </button>
        )}
      </div>

      {loading && !rows.length ? (
        <Spinner />
      ) : !rows.length ? (
        <Empty title="No bookings found" sub={active ? 'Try clearing some filters.' : 'Bookings will appear here as soon as customers book.'} />
      ) : (
        <div className="glass overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead className="border-b border-white/10 text-[11px] uppercase tracking-wider text-mute">
                <tr>
                  {['Code', 'Customer', 'Zone / Game', 'Slot', 'Seats', 'Amount', 'Source', 'Status', ''].map((h) => (
                    <th key={h} className="px-4 py-3 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {rows.map((b) => (
                  <tr key={b.id} className="transition hover:bg-white/[0.02]">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-cyan">{b.booking_code}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-white">{b.customer_name}</p>
                      <a href={`tel:+91${b.phone}`} className="whitespace-nowrap text-xs text-mute hover:text-cyan">
                        +91 {b.phone}
                      </a>
                      {b.email && <p className="max-w-[180px] truncate text-xs text-mute">{b.email}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-white">{b.slots?.zones?.name}</p>
                      <p className="text-xs text-mute">{b.games?.name ?? '—'}</p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="text-white">{b.slots && formatDate(b.slots.slot_date, { weekday: 'short', day: 'numeric', month: 'short' })}</p>
                      <p className="text-xs text-mute">{b.slots && `${formatTime(b.slots.start_time)} – ${formatTime(b.slots.end_time)}`}</p>
                    </td>
                    <td className="px-4 py-3">{b.seats}</td>
                    <td className="px-4 py-3 whitespace-nowrap font-medium text-white">{formatINR(b.total_amount)}</td>
                    <td className="px-4 py-3">
                      <Badge tone={b.source === 'manual' ? 'purple' : 'gray'}>{b.source}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={statusTone(b.status)}>{b.status}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        {b.status !== 'completed' && b.status !== 'cancelled' && (
                          <Btn variant="subtle" className="!px-2 !py-1.5 text-xs" loading={busyId === b.id} onClick={() => void setStatus(b, 'completed')} title="Mark completed">
                            <CheckCheck size={14} /> Done
                          </Btn>
                        )}
                        {b.status !== 'confirmed' && (
                          <Btn variant="subtle" className="!px-2 !py-1.5 text-xs" loading={busyId === b.id} onClick={() => void setStatus(b, 'confirmed')} title="Mark confirmed">
                            <RotateCcw size={14} /> Confirm
                          </Btn>
                        )}
                        {b.status !== 'cancelled' && (
                          <Btn variant="subtle" className="!px-2 !py-1.5 text-xs hover:!text-magenta" loading={busyId === b.id} onClick={() => void setStatus(b, 'cancelled')} title="Cancel booking">
                            <Ban size={14} /> Cancel
                          </Btn>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t border-white/10 px-4 py-3 text-xs text-mute">
            <span>
              Page {page + 1} of {pages}
            </span>
            <div className="flex gap-2">
              <Btn variant="ghost" className="!px-3 !py-1.5" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                <ChevronLeft size={14} /> Prev
              </Btn>
              <Btn variant="ghost" className="!px-3 !py-1.5" disabled={page + 1 >= pages} onClick={() => setPage((p) => p + 1)}>
                Next <ChevronRight size={14} />
              </Btn>
            </div>
          </div>
        </div>
      )}
      {dialog}
    </div>
  )
}
