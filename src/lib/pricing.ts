import type { Game, Zone } from './types'
import { formatINR } from './format'

type Priced = { price_per_hour?: number | string | null } | null | undefined

const num = (v: number | string | null | undefined) => (v === null || v === undefined || v === '' ? null : Number(v))

/**
 * Hourly price per seat for a booking: the game's own price if it has one, otherwise the zone's price.
 * Returns null when neither is set (the booking can't be priced). Mirrors book_slot() in the database.
 */
export function gameRate(game: Priced, zone: Priced): number | null {
  return num(game?.price_per_hour) ?? num(zone?.price_per_hour)
}

export interface ZonePrice {
  /** Lowest hourly price a customer can pay in this zone (null = nothing priced yet). */
  min: number | null
  /** True when games in the zone have different prices, so the zone should show "from ₹X". */
  varies: boolean
}

/** What to advertise for a zone, taking per-game price overrides into account. */
export function zonePrice(zone: Pick<Zone, 'id' | 'price_per_hour'>, games: Pick<Game, 'zone_id' | 'price_per_hour'>[]): ZonePrice {
  const rates = new Set<number>()
  const base = num(zone.price_per_hour)
  if (base !== null) rates.add(base)
  for (const g of games) {
    if (g.zone_id !== zone.id) continue
    const r = gameRate(g, zone)
    if (r !== null) rates.add(r)
  }
  if (!rates.size) return { min: null, varies: false }
  return { min: Math.min(...rates), varies: rates.size > 1 }
}

/** "₹100", "From ₹80" or the fallback text when nothing is priced. */
export function zonePriceLabel(p: ZonePrice, fallback = 'Ask us') {
  if (p.min === null) return fallback
  return `${p.varies ? 'From ' : ''}${formatINR(p.min)}`
}
