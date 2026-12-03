export type ZoneKind = 'pc' | 'racing' | 'ps5-single' | 'ps5-multi' | 'other'

export interface Zone {
  id: string
  slug: string
  name: string
  description: string | null
  /** Default hourly price per seat. Optional — when null, every game in the zone must carry its own price. */
  price_per_hour: number | null
  image_url: string | null
  active: boolean
  sort_order: number
  created_at?: string
}

export interface Game {
  id: string
  zone_id: string
  name: string
  description: string | null
  image_url: string | null
  /** Price override. null = use the zone's price. */
  price_per_hour?: number | null
  active: boolean
  created_at?: string
}

export type PromoFrequency = 'once' | 'daily' | 'every_visit'

/** Popup banner / poster shown to visitors when they open the website. */
export interface Promotion {
  id: string
  title: string
  show_title: boolean
  content: string | null
  image_url: string | null
  link_url: string | null
  link_label: string | null
  starts_at: string
  expires_at: string
  frequency: PromoFrequency
  active: boolean
  sort_order: number
  created_at?: string
  updated_at?: string
}

export interface Slot {
  id: string
  zone_id: string
  slot_date: string
  start_time: string
  end_time: string
  capacity: number
  active: boolean
  created_at?: string
}

export interface SlotAvailability {
  slot_id: string
  zone_id: string
  slot_date: string
  start_time: string
  end_time: string
  capacity: number
  booked_seats: number
  seats_left: number
}

export type BookingStatus = 'confirmed' | 'cancelled' | 'completed'
export type BookingSource = 'online' | 'manual'

export interface Booking {
  id: string
  booking_code: string
  slot_id: string
  game_id: string | null
  customer_name: string
  phone: string
  email: string | null
  seats: number
  total_amount: number
  source: BookingSource
  status: BookingStatus
  created_at: string
}

export interface BookingWithRelations extends Booking {
  slots: (Slot & { zones: Pick<Zone, 'id' | 'name'> | null }) | null
  games: Pick<Game, 'id' | 'name'> | null
}

export interface BookSlotResult {
  booking_code: string
  total_amount: number
  seats: number
}
