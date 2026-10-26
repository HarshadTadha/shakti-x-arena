export type ZoneKind = 'pc' | 'racing' | 'ps5-single' | 'ps5-multi' | 'other'

export interface Zone {
  id: string
  slug: string
  name: string
  description: string | null
  price_per_hour: number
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
  active: boolean
  created_at?: string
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
