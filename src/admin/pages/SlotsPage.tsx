import { CalendarPlus, ChevronLeft, ChevronRight, Layers, Pencil, Plus, Trash2 } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import clsx from 'clsx'
import { supabase } from '../../lib/supabase'
import type { Slot } from '../../lib/types'
import { addDays, formatDate, formatTime, friendlyError, istToday } from '../../lib/format'
import { Badge, Btn, Empty, Field, Modal, PageHeader, Spinner, Toggle, useConfirm, useToast } from '../components/ui'
import { fetchZones, useLoad, useRealtimeRefresh } from '../useAdminData'

type SlotRow = Slot & { booked_seats: number }
type Draft = { id?: string; zone_id: string; slot_date: string; start_time: string; end_time: string; capacity: number; active: boolean }

const hhmm = (t: string) => t.slice(0, 5)
const toDbTime = (t: string) => (t === '00:00' ? '24:00' : t) // an end time of midnight means "end of day"

export default function SlotsPage() {
  const toast = useToast()
  const { confirm, dialog } = useConfirm()
  const zonesQ = useLoad(fetchZones, [])
  const zones = useMemo(() => zonesQ.data ?? [], [zonesQ.data])
  const [zoneId, setZoneId] = useState<string>('all')
  const [date, setDate] = useState(istToday())
  const [draft, setDraft] = useState<Draft | null>(null)
  const [bulk, setBulk] = useState<{ zone_id: string; from: string; to: string; start: string; end: string; duration: number; capacity: number } | null>(null)
  const [saving, setSaving] = useState(false)

  const slotsQ = useLoad(async () => {
    let q = supabase.from('slots').select('*').eq('slot_date', date).order('start_time')
    if (zoneId !== 'all') q = q.eq('zone_id', zoneId)
    const { data, error } = await q
    if (error) throw error
    return data as SlotRow[]
  }, [date, zoneId])
  const reloadSlots = slotsQ.reload
  const onRt = useCallback(() => void reloadSlots(), [reloadSlots])
  useRealtimeRefresh('slots', onRt)

  const zoneName = useMemo(() => new Map(zones.map((z) => [z.id, z.name])), [zones])
  const grouped = useMemo(() => {
    const m = new Map<string, SlotRow[]>()
    for (const s of slotsQ.data ?? []) m.set(s.zone_id, [...(m.get(s.zone_id) ?? []), s])
    return [...m.entries()].sort((a, b) => (zones.findIndex((z) => z.id === a[0]) - zones.findIndex((z) => z.id === b[0])))
  }, [slotsQ.data, zones])

  const defaultZone = zoneId !== 'all' ? zoneId : zones[0]?.id ?? ''

  const saveSlot = async () => {
    if (!draft) return
    if (!draft.zone_id) return toast('err', 'Choose a zone.')
    if (draft.capacity < 1) return toast('err', 'Seats must be at least 1.')
    setSaving(true)
    const payload = {
      zone_id: draft.zone_id,
      slot_date: draft.slot_date,
      start_time: draft.start_time,
      end_time: toDbTime(draft.end_time),
      capacity: draft.capacity,
      active: draft.active,
    }
    const res = draft.id ? await supabase.from('slots').update(payload).eq('id', draft.id) : await supabase.from('slots').insert(payload)
    setSaving(false)
    if (res.error) return toast('err', friendlyError(res.error))
    toast('ok', draft.id ? 'Slot updated.' : 'Slot created.')
    setDraft(null)
    void slotsQ.reload()
  }

  const runBulk = async () => {
    if (!bulk) return
    setSaving(true)
    const { data, error } = await supabase.rpc('bulk_create_slots', {
      p_zone_id: bulk.zone_id,
      p_from: bulk.from,
      p_to: bulk.to,
      p_day_start: bulk.start,
      p_day_end: toDbTime(bulk.end),
      p_duration_min: bulk.duration,
      p_capacity: bulk.capacity,
    })
    setSaving(false)
    if (error) return toast('err', friendlyError(error))
    toast('ok', `${data ?? 0} slot(s) created. Overlapping slots were skipped.`)
    setBulk(null)
    void slotsQ.reload()
  }

  const toggle = async (s: SlotRow) => {
    const { error } = await supabase.from('slots').update({ active: !s.active }).eq('id', s.id)
    if (error) return toast('err', friendlyError(error))
    void slotsQ.reload()
  }

  const remove = async (s: SlotRow) => {
    if (!(await confirm(`Delete the ${formatTime(s.start_time)} slot? Slots with bookings can’t be deleted — deactivate them instead.`))) return
    const { error } = await supabase.from('slots').delete().eq('id', s.id)
    if (error) return toast('err', friendlyError(error))
    toast('ok', 'Slot deleted.')
    void slotsQ.reload()
  }

  return (
    <div>
      <PageHeader
        title="Slots"
        sub="Time slots and seats per zone. Seat limits are enforced by the database for online and manual bookings."
        actions={
          <>
            <Btn variant="ghost" disabled={!zones.length} onClick={() => setBulk({ zone_id: defaultZone, from: date, to: addDays(date, 6), start: '10:00', end: '22:00', duration: 60, capacity: 4 })}>
              <Layers size={16} /> Bulk create
            </Btn>
            <Btn disabled={!zones.length} onClick={() => setDraft({ zone_id: defaultZone, slot_date: date, start_time: '10:00', end_time: '11:00', capacity: 4, active: true })}>
              <Plus size={16} /> New slot
            </Btn>
          </>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="flex items-center rounded-xl border border-white/10 bg-white/[0.03]">
          <button className="grid h-11 w-10 place-items-center text-mute hover:text-white" onClick={() => setDate(addDays(date, -1))} aria-label="Previous day">
            <ChevronLeft size={18} />
          </button>
          <input type="date" className="bg-transparent px-1 py-2 text-sm text-white outline-none" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} aria-label="Date" />
          <button className="grid h-11 w-10 place-items-center text-mute hover:text-white" onClick={() => setDate(addDays(date, 1))} aria-label="Next day">
            <ChevronRight size={18} />
          </button>
        </div>
        <Btn variant="subtle" onClick={() => setDate(istToday())}>
          Today
        </Btn>
        <select className="field !w-auto" value={zoneId} onChange={(e) => setZoneId(e.target.value)} aria-label="Zone">
          <option value="all">All zones</option>
          {zones.map((z) => (
            <option key={z.id} value={z.id}>
              {z.name}
            </option>
          ))}
        </select>
        <span className="text-sm text-mute">{formatDate(date)}</span>
      </div>

      {slotsQ.loading && !slotsQ.data ? (
        <Spinner />
      ) : slotsQ.error ? (
        <Empty title="Couldn’t load slots" sub={slotsQ.error} />
      ) : !grouped.length ? (
        <Empty
          title="No slots on this date"
          sub="Create hourly slots for a whole date range in one go."
          action={
            <Btn onClick={() => setBulk({ zone_id: defaultZone, from: date, to: addDays(date, 6), start: '10:00', end: '22:00', duration: 60, capacity: 4 })}>
              <CalendarPlus size={16} /> Bulk create slots
            </Btn>
          }
        />
      ) : (
        <div className="space-y-6">
          {grouped.map(([zid, list]) => (
            <div key={zid} className="glass p-4 md:p-5">
              <h2 className="mb-4 font-display text-xs font-bold uppercase tracking-[0.2em] text-white">{zoneName.get(zid) ?? 'Zone'}</h2>
              <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                {list.map((s) => {
                  const pct = Math.min(100, Math.round((s.booked_seats / s.capacity) * 100))
                  const full = s.booked_seats >= s.capacity
                  return (
                    <div key={s.id} className={clsx('rounded-xl border p-3.5', s.active ? 'border-white/10 bg-white/[0.03]' : 'border-white/5 bg-transparent opacity-60')}>
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-white">
                          {formatTime(s.start_time)} – {formatTime(s.end_time)}
                        </p>
                        {!s.active ? <Badge tone="gray">Inactive</Badge> : full ? <Badge tone="magenta">Full</Badge> : <Badge tone="cyan">{s.capacity - s.booked_seats} left</Badge>}
                      </div>
                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                        <div className={clsx('h-full rounded-full', full ? 'bg-magenta' : 'bg-gradient-to-r from-cyan to-purple')} style={{ width: `${pct}%` }} />
                      </div>
                      <div className="mt-3 flex items-center gap-2 text-xs text-mute">
                        <span className="flex-1">
                          {s.booked_seats}/{s.capacity} booked
                        </span>
                        <Toggle checked={s.active} onChange={() => void toggle(s)} label="Active" />
                        <button className="rounded-md p-1.5 hover:bg-white/5 hover:text-white" onClick={() => setDraft({ id: s.id, zone_id: s.zone_id, slot_date: s.slot_date, start_time: hhmm(s.start_time), end_time: hhmm(s.end_time) === '24:00' ? '00:00' : hhmm(s.end_time), capacity: s.capacity, active: s.active })} aria-label="Edit slot">
                          <Pencil size={14} />
                        </button>
                        <button className="rounded-md p-1.5 hover:bg-white/5 hover:text-magenta" onClick={() => void remove(s)} aria-label="Delete slot">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={!!draft}
        onClose={() => setDraft(null)}
        title={draft?.id ? 'Edit slot' : 'New slot'}
        footer={
          <>
            <Btn variant="ghost" onClick={() => setDraft(null)}>
              Cancel
            </Btn>
            <Btn loading={saving} onClick={() => void saveSlot()}>
              Save slot
            </Btn>
          </>
        }
      >
        {draft && (
          <div className="grid gap-4">
            <Field label="Zone">
              <select className="field" value={draft.zone_id} disabled={!!draft.id} onChange={(e) => setDraft({ ...draft, zone_id: e.target.value })}>
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Date">
              <input className="field" type="date" value={draft.slot_date} onChange={(e) => setDraft({ ...draft, slot_date: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Start time">
                <input className="field" type="time" step={900} value={draft.start_time} onChange={(e) => setDraft({ ...draft, start_time: e.target.value })} />
              </Field>
              <Field label="End time" hint="12:00 AM = midnight">
                <input className="field" type="time" step={900} value={draft.end_time} onChange={(e) => setDraft({ ...draft, end_time: e.target.value })} />
              </Field>
            </div>
            <Field label="Total seats" hint="Can’t go below seats already booked.">
              <input className="field" type="number" min={1} value={draft.capacity} onChange={(e) => setDraft({ ...draft, capacity: Number(e.target.value) })} />
            </Field>
            <div className="flex items-center justify-between rounded-xl border border-white/10 px-4 py-3">
              <span className="text-sm text-white">Active (bookable)</span>
              <Toggle checked={draft.active} onChange={(v) => setDraft({ ...draft, active: v })} />
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={!!bulk}
        onClose={() => setBulk(null)}
        title="Bulk create slots"
        footer={
          <>
            <Btn variant="ghost" onClick={() => setBulk(null)}>
              Cancel
            </Btn>
            <Btn loading={saving} onClick={() => void runBulk()}>
              Create slots
            </Btn>
          </>
        }
      >
        {bulk && (
          <div className="grid gap-4">
            <Field label="Zone">
              <select className="field" value={bulk.zone_id} onChange={(e) => setBulk({ ...bulk, zone_id: e.target.value })}>
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name}
                  </option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="From date">
                <input className="field" type="date" value={bulk.from} onChange={(e) => setBulk({ ...bulk, from: e.target.value })} />
              </Field>
              <Field label="To date">
                <input className="field" type="date" min={bulk.from} value={bulk.to} onChange={(e) => setBulk({ ...bulk, to: e.target.value })} />
              </Field>
              <Field label="Day starts">
                <input className="field" type="time" step={900} value={bulk.start} onChange={(e) => setBulk({ ...bulk, start: e.target.value })} />
              </Field>
              <Field label="Day ends" hint="12:00 AM = midnight">
                <input className="field" type="time" step={900} value={bulk.end} onChange={(e) => setBulk({ ...bulk, end: e.target.value })} />
              </Field>
              <Field label="Slot length">
                <select className="field" value={bulk.duration} onChange={(e) => setBulk({ ...bulk, duration: Number(e.target.value) })}>
                  {[30, 60, 90, 120, 180].map((m) => (
                    <option key={m} value={m}>
                      {m >= 60 ? `${m / 60} hour${m > 60 ? 's' : ''}` : `${m} min`}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Seats per slot">
                <input className="field" type="number" min={1} value={bulk.capacity} onChange={(e) => setBulk({ ...bulk, capacity: Number(e.target.value) })} />
              </Field>
            </div>
            <p className="rounded-xl border border-cyan/20 bg-cyan/5 p-3 text-xs text-ink/80">
              Example: 10:00 AM – 10:00 PM with 1-hour slots creates 12 slots per day. Existing overlapping slots are skipped, so it’s safe to run twice.
            </p>
          </div>
        )}
      </Modal>
      {dialog}
    </div>
  )
}
