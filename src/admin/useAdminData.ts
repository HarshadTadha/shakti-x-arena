import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Game, Zone } from '../lib/types'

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
