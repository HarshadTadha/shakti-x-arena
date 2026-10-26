import { createClient, type SupabaseClient } from '@supabase/supabase-js'

import { SUPABASE_ANON_KEY as anonKey, SUPABASE_URL as url, isSupabaseConfigured } from './env'

/** True when .env has real Supabase credentials. Without them the site runs in demo mode. */
export { isSupabaseConfigured }

// Only the public anon key is ever used in the browser. Row Level Security protects the data.
export const supabase: SupabaseClient = createClient(
  isSupabaseConfigured ? url! : 'https://demo.supabase.co',
  isSupabaseConfigured ? anonKey! : 'demo-anon-key',
  {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: 'sxa-auth' },
    realtime: { params: { eventsPerSecond: 5 } },
  },
)

export const MEDIA_BUCKET = 'media'
