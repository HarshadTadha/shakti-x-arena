import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Game, Promotion, Zone } from '../lib/types'
import { removeMedia } from '../lib/media'

/** Tiny async loader: data + loading + error + reload. */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fn, deps)
  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setData(await run())
    } catch (e) {
      setError((e as Error).message || 'Failed to load')
    } finally {
      setLoading(false)
    }
  }, [run])
  useEffect(() => {
    void reload()
  }, [reload])
  return { data, loading, error, reload, setData }
}

export async function fetchZones(): Promise<Zone[]> {
  const { data, error } = await supabase.from('zones').select('*').order('sort_order').order('name')
  if (error) throw error
  return data as Zone[]
}

export async function fetchGames(): Promise<Game[]> {
  const { data, error } = await supabase.from('games').select('*').order('name')
  if (error) throw error
  return data as Game[]
}

export async function fetchPromotions(): Promise<Promotion[]> {
  const { data, error } = await supabase.from('promotions').select('*').order('sort_order').order('created_at', { ascending: false })
  if (error) throw error
  return data as Promotion[]
}

/**
 * Expired popups: delete the poster image from Storage, then the row. Visitors stop seeing a popup
 * the moment it expires (database policy); this frees the file space. Runs when an admin opens the panel.
 * A row is only deleted once its image is gone, so a failed file delete is simply retried next time.
 */
export async function purgeExpiredPromotions(): Promise<number> {
  const { data, error } = await supabase.from('promotions').select('id,image_url').lte('expires_at', new Date().toISOString())
  if (error || !data?.length) return 0
  const rows = data as Pick<Promotion, 'id' | 'image_url'>[]
  const storageErr = await removeMedia(rows.map((r) => r.image_url))
  if (storageErr) return 0
  const { error: delErr } = await supabase.from('promotions').delete().in('id', rows.map((r) => r.id))
  return delErr ? 0 : rows.length
}

const PURGE_KEY = 'sxa-promo-purge'

/** purgeExpiredPromotions(), at most once every 30 minutes per browser. */
export async function purgeExpiredPromotionsThrottled() {
  try {
    if (Date.now() - Number(localStorage.getItem(PURGE_KEY) || 0) < 30 * 60 * 1000) return 0
    localStorage.setItem(PURGE_KEY, String(Date.now()))
  } catch {
    /* storage blocked — just run it */
  }
  return purgeExpiredPromotions()
}

/** Re-run `onChange` whenever a table changes (admins receive all rows via RLS). */
export function useRealtimeRefresh(table: string, onChange: () => void) {
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>
    const ch = supabase
      .channel(`admin-${table}-${Math.random().toString(36).slice(2, 8)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table }, () => {
        clearTimeout(t)
        t = setTimeout(onChange, 400)
      })
      .subscribe()
    return () => {
      clearTimeout(t)
      void supabase.removeChannel(ch)
    }
  }, [table, onChange])
}
