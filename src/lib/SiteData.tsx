import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { isSupabaseConfigured } from './env'
import { fallbackGames, fallbackZones } from './fallback'
import { site, type OpeningHour } from '../config/site'
import type { Game, Zone } from './types'

export interface ContactSettings {
  phone: string
  whatsapp: string
  email: string
  address: string
  map_query: string
}
export interface SocialSettings {
  instagram: string
  youtube?: string
  facebook?: string
}

interface SiteData {
  zones: Zone[]
  games: Game[]
  contact: ContactSettings
  hours: OpeningHour[]
  socials: SocialSettings
  loading: boolean
  live: boolean
  refresh: () => Promise<void>
}

const defaultContact: ContactSettings = {
  phone: site.phone,
  whatsapp: site.whatsapp,
  email: site.email,
  address: site.address,
  map_query: site.mapQuery,
}

const Ctx = createContext<SiteData | null>(null)

export function SiteDataProvider({ children }: { children: ReactNode }) {
  const [zones, setZones] = useState<Zone[]>(fallbackZones)
  const [games, setGames] = useState<Game[]>(fallbackGames)
  const [contact, setContact] = useState<ContactSettings>(defaultContact)
  const [hours, setHours] = useState<OpeningHour[]>(site.openingHours)
  const [socials, setSocials] = useState<SocialSettings>({ instagram: site.instagramUrl })
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [live, setLive] = useState(false)

  const refresh = useCallback(async () => {
    if (!isSupabaseConfigured) return
    try {
      // Load the Supabase SDK on demand so it never blocks the first paint
      const { supabase } = await import('./supabase')
      const [z, g, s] = await Promise.all([
        supabase.from('zones').select('*').eq('active', true).order('sort_order').order('name'),
        supabase.from('games').select('*').eq('active', true).order('name'),
        supabase.from('settings').select('key,value'),
      ])
      if (!z.error && z.data && z.data.length) setZones(z.data as Zone[])
      if (!g.error && g.data) setGames(g.data as Game[])
      if (!s.error && s.data) {
        for (const row of s.data as { key: string; value: unknown }[]) {
          if (row.key === 'contact') setContact({ ...defaultContact, ...(row.value as Partial<ContactSettings>) })
          if (row.key === 'opening_hours' && Array.isArray(row.value) && row.value.length) setHours(row.value as OpeningHour[])
          if (row.key === 'socials') setSocials({ instagram: site.instagramUrl, ...(row.value as Partial<SocialSettings>) })
        }
      }
      setLive(!z.error)
    } catch {
      /* keep fallback content — the site must never render empty */
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const value = useMemo(
    () => ({ zones, games, contact, hours, socials, loading, live, refresh }),
    [zones, games, contact, hours, socials, loading, live, refresh],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useSiteData() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useSiteData must be used inside <SiteDataProvider>')
  return v
}
