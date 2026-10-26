import { useCallback, useEffect, useRef, useState } from 'react'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import type { SlotAvailability } from '../lib/types'
import { isSlotUpcoming, istNow, timeToMinutes } from '../lib/format'

/** Demo slots so the booking flow can be previewed before Supabase is connected. */
function demoSlots(zoneId: string, date: string): SlotAvailability[] {
  const caps: Record<string, number> = { pc: 8, racing: 1, 'ps5-single': 2, 'ps5-multi': 1 }
  const cap = caps[zoneId] ?? 4
  return Array.from({ length: 12 }, (_, i) => {
    const h = 10 + i
    const seed = (h * 7 + date.charCodeAt(date.length - 1) + zoneId.length) % 5
    const booked = Math.min(cap, seed === 0 ? cap : Math.floor((seed / 5) * cap))
    return {
      slot_id: `demo-${zoneId}-${date}-${h}`,
      zone_id: zoneId,
      slot_date: date,
      start_time: `${String(h).padStart(2, '0')}:00:00`,
      end_time: `${String(h + 1).padStart(2, '0')}:00:00`,
      capacity: cap,
      booked_seats: booked,
      seats_left: cap - booked,
    }
  })
}

/**
 * Bookable slots for a zone & date with live "seats left".
 * Subscribes to Supabase Realtime on `slots` — the DB trigger updates slots.booked_seats
 * whenever anyone books or cancels, so every open browser updates instantly.
 */
export function useSlotAvailability(zoneId: string | null, date: string | null, { includeRunning = false } = {}) {
  const [slots, setSlots] = useState<SlotAvailability[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)
  const reqId = useRef(0)

  const load = useCallback(async () => {
    if (!zoneId || !date) {
      setSlots([])
      return
    }
    const id = ++reqId.current
    setLoading(true)
    setError(null)
    if (!isSupabaseConfigured) {
      await new Promise((r) => setTimeout(r, 250))
      if (id === reqId.current) {
        setSlots(demoSlots(zoneId, date))
        setLoading(false)
      }
      return
    }
    const { data, error: err } = await supabase.rpc('get_slot_availability', { p_zone_id: zoneId, p_date: date })
    if (id !== reqId.current) return
    if (err) setError('Could not load slots. Please check your connection and try again.')
    else setSlots((data ?? []) as SlotAvailability[])
    setLoading(false)
  }, [zoneId, date])

  useEffect(() => {
    void load()
  }, [load])

  // Realtime: patch seats live; refetch if a slot is added/removed/deactivated
  useEffect(() => {
    if (!isSupabaseConfigured || !zoneId || !date) return
    const channel = supabase
      .channel(`slots-${zoneId}-${date}-${Math.random().toString(36).slice(2, 8)}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'slots', filter: `zone_id=eq.${zoneId}` },
        (payload) => {
          const row = (payload.new ?? {}) as { id?: string; slot_date?: string; booked_seats?: number; capacity?: number; active?: boolean }
          if (payload.eventType === 'UPDATE' && row.id && row.active !== false) {
            setSlots((prev) => {
              const found = prev.some((s) => s.slot_id === row.id)
              if (!found) return prev
              return prev.map((s) =>
                s.slot_id === row.id
                  ? {
                      ...s,
                      capacity: row.capacity ?? s.capacity,
                      booked_seats: row.booked_seats ?? s.booked_seats,
                      seats_left: Math.max(0, (row.capacity ?? s.capacity) - (row.booked_seats ?? s.booked_seats)),
                    }
                  : s,
              )
            })
          } else if (!row.slot_date || row.slot_date === date) {
            void load()
          }
        },
      )
      .subscribe()
    return () => {
      void supabase.removeChannel(channel)
    }
  }, [zoneId, date, load])

  // Re-evaluate "past" every 30s so slots disappear the moment they start
  useEffect(() => {
    const t = setInterval(() => setTick((v) => v + 1), 30_000)
    return () => clearInterval(t)
  }, [])

  void tick
  const now = istNow()
  const visible = slots.filter((s) =>
    includeRunning
      ? s.slot_date > now.date || (s.slot_date === now.date && timeToMinutes(s.end_time) > now.minutes)
      : isSlotUpcoming(s.slot_date, s.start_time),
  )

  return { slots: visible, loading, error, reload: load }
}
