const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
const inrExact = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 })

export const formatINR = (n: number | string | null | undefined) => {
  const v = Number(n ?? 0)
  return Number.isInteger(v) ? inr.format(v) : inrExact.format(v)
}

/** '13:00:00' → '1:00 PM' ; '24:00:00' → '12:00 AM' */
export function formatTime(t: string) {
  const [hRaw, m] = t.split(':').map(Number)
  const h = hRaw % 24
  const suffix = h >= 12 ? 'PM' : 'AM'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`
}

export const timeToMinutes = (t: string) => {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

export const slotHours = (start: string, end: string) => (timeToMinutes(end) - timeToMinutes(start)) / 60

/** Current date/time in India, independent of the visitor's device timezone. */
export function istNow() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date())
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '00'
  return { date: `${get('year')}-${get('month')}-${get('day')}`, minutes: Number(get('hour')) * 60 + Number(get('minute')) }
}

export const istToday = () => istNow().date

/** Add days to a YYYY-MM-DD string (pure calendar math, no timezone drift). */
export function addDays(iso: string, days: number) {
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + days))
  return dt.toISOString().slice(0, 10)
}

export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Intl.DateTimeFormat('en-IN', { ...opts, timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d)))
}

export const isSlotUpcoming = (date: string, start: string) => {
  const now = istNow()
  return date > now.date || (date === now.date && timeToMinutes(start) > now.minutes)
}

/** Normalise any Supabase/Postgres error into a sentence a customer can understand. */
export function friendlyError(err: unknown): string {
  const e = err as { message?: string; code?: string; details?: string } | null
  const msg = e?.message ?? String(err ?? '')
  if (!msg) return 'Something went wrong. Please try again.'
  if (msg.includes('slots_no_overlap')) return 'This slot overlaps another active slot for the same zone on that date.'
  if (msg.includes('slots_time_order')) return 'End time must be after start time.'
  if (msg.includes('bookings_one_per_phone_per_slot')) return 'You already booked this slot with this phone number.'
  if (msg.includes('violates foreign key') && msg.includes('bookings')) return 'This item has bookings attached. Deactivate it instead of deleting.'
  if (msg.includes('duplicate key') && msg.includes('games_zone_id_name')) return 'This game already exists in that zone.'
  if (msg.includes('duplicate key') && msg.includes('zones_slug')) return 'A zone with a similar name already exists.'
  if (msg.includes('promotions_dates')) return 'Expiry date must be after the start date.'
  if (msg.includes('promotions_link_url_check')) return 'Link must start with https://, / (a page on this site), tel: or mailto:'
  if (msg.includes('games_price_check') || msg.includes('price_per_hour_check')) return 'Price must be 0 or more.'
  if (msg.includes('promotions') && (msg.includes('does not exist') || msg.includes('schema cache'))) return 'The popups table is missing — run supabase/migration.sql again in the Supabase SQL Editor.'
  if (msg.includes('price_per_hour') && msg.includes('schema cache')) return 'Database needs updating — run supabase/migration.sql again in the Supabase SQL Editor.'
  if (msg.includes('Failed to fetch') || msg.includes('NetworkError')) return 'Network issue — check your internet connection and try again.'
  if (msg.includes('JWT') || msg.includes('permission denied') || e?.code === '42501') return 'You do not have permission to do that. Please sign in again.'
  return msg.replace(/^ERROR:\s*/, '')
}

export const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'zone'

export const isValidIndianMobile = (p: string) => /^[6-9]\d{9}$/.test(p.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, ''))
export const normalisePhone = (p: string) => p.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '')
