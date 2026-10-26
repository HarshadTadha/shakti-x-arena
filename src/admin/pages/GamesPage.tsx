import { Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { supabase } from '../../lib/supabase'
import type { Game } from '../../lib/types'
import { friendlyError } from '../../lib/format'
import { GameCover } from '../../components/ui/GameImage'
import { useSiteData } from '../../lib/SiteData'
import { Badge, Btn, Empty, Field, Modal, PageHeader, Spinner, Toggle, useConfirm, useToast } from '../components/ui'
import { ImageUpload } from '../components/ImageUpload'
import { fetchGames, fetchZones, useLoad } from '../useAdminData'

type Draft = Pick<Game, 'name' | 'description' | 'zone_id' | 'image_url' | 'active'> & { id?: string }

export default function GamesPage() {
  const toast = useToast()
  const { confirm, dialog } = useConfirm()
  const site = useSiteData()
  const { data, loading, error, reload } = useLoad(async () => ({ zones: await fetchZones(), games: await fetchGames() }), [])
  const [zoneFilter, setZoneFilter] = useState('all')
  const [q, setQ] = useState('')
  const [draft, setDraft] = useState<Draft | null>(null)
  const [saving, setSaving] = useState(false)

  const zoneName = useMemo(() => new Map((data?.zones ?? []).map((z) => [z.id, z.name])), [data])
  const list = (data?.games ?? []).filter((g) => (zoneFilter === 'all' || g.zone_id === zoneFilter) && g.name.toLowerCase().includes(q.toLowerCase()))

  const newDraft = (): Draft => ({ name: '', description: '', zone_id: zoneFilter !== 'all' ? zoneFilter : data?.zones[0]?.id ?? '', image_url: null, active: true })

  const save = async () => {
    if (!draft) return
    if (!draft.name.trim()) return toast('err', 'Game name is required.')
    if (!draft.zone_id) return toast('err', 'Choose a zone.')
    setSaving(true)
    const payload = { name: draft.name.trim(), description: draft.description?.trim() || null, zone_id: draft.zone_id, image_url: draft.image_url, active: draft.active }
    const res = draft.id ? await supabase.from('games').update(payload).eq('id', draft.id) : await supabase.from('games').insert(payload)
    setSaving(false)
    if (res.error) return toast('err', friendlyError(res.error))
    toast('ok', draft.id ? 'Game updated.' : 'Game added.')
    setDraft(null)
    void reload()
    void site.refresh()
  }

  const toggle = async (g: Game) => {
    const { error: err } = await supabase.from('games').update({ active: !g.active }).eq('id', g.id)
    if (err) return toast('err', friendlyError(err))
    void reload()
    void site.refresh()
  }

  const remove = async (g: Game) => {
    if (!(await confirm(`Delete "${g.name}"? Past bookings keep their record but lose the game reference.`))) return
    const { error: err } = await supabase.from('games').delete().eq('id', g.id)
    if (err) return toast('err', friendlyError(err))
    toast('ok', 'Game deleted.')
    void reload()
    void site.refresh()
  }

  return (
    <div>
      <PageHeader
        title="Games"
        sub="Games shown in each zone. Customers can pick one while booking."
        actions={
          <Btn onClick={() => setDraft(newDraft())} disabled={!data?.zones.length}>
            <Plus size={16} /> Add game
          </Btn>
        }
      />
      <div className="mb-5 flex flex-wrap gap-3">
        <div className="relative min-w-[200px] flex-1 md:max-w-xs">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-mute" />
          <input className="field !pl-10" placeholder="Search games" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="field !w-auto" value={zoneFilter} onChange={(e) => setZoneFilter(e.target.value)} aria-label="Filter by zone">
          <option value="all">All zones</option>
          {data?.zones.map((z) => (
            <option key={z.id} value={z.id}>
              {z.name}
            </option>
          ))}
        </select>
      </div>

      {loading && !data ? (
        <Spinner />
      ) : error ? (
        <Empty title="Couldn’t load games" sub={error} />
      ) : !list.length ? (
        <Empty title="No games found" sub="Add a game and assign it to a zone." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((g) => (
            <div key={g.id} className="glass flex items-center gap-3 p-3">
              <div className="h-16 w-14 shrink-0 overflow-hidden rounded-lg">
                <GameCover name={g.name} uploaded={g.image_url} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-white">{g.name}</p>
                <p className="truncate text-xs text-mute">{zoneName.get(g.zone_id)}</p>
                <div className="mt-1">
                  <Badge tone={g.active ? 'cyan' : 'gray'}>{g.active ? 'Active' : 'Hidden'}</Badge>
                </div>
              </div>
              <Toggle checked={g.active} onChange={() => void toggle(g)} label={`Toggle ${g.name}`} />
              <Btn variant="subtle" className="!px-2" onClick={() => setDraft({ ...g })} aria-label={`Edit ${g.name}`}>
                <Pencil size={15} />
              </Btn>
              <Btn variant="subtle" className="!px-2 hover:!text-magenta" onClick={() => void remove(g)} aria-label={`Delete ${g.name}`}>
                <Trash2 size={15} />
              </Btn>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={!!draft}
        onClose={() => setDraft(null)}
        title={draft?.id ? 'Edit game' : 'Add game'}
        footer={
          <>
            <Btn variant="ghost" onClick={() => setDraft(null)}>
              Cancel
            </Btn>
            <Btn onClick={() => void save()} loading={saving}>
              Save game
            </Btn>
          </>
        }
      >
        {draft && (
          <div className="grid gap-4">
            <Field label="Game name">
              <input className="field" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} maxLength={80} />
            </Field>
            <Field label="Zone">
              <select className="field" value={draft.zone_id} onChange={(e) => setDraft({ ...draft, zone_id: e.target.value })}>
                {data?.zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Short description">
              <textarea className="field min-h-[80px]" value={draft.description ?? ''} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
            </Field>
            <Field label="Artwork" hint="Optional. Official artwork is loaded automatically for known games — upload only to override it (use images you have the right to use).">
              <ImageUpload value={draft.image_url} onChange={(url) => setDraft({ ...draft, image_url: url })} folder="games" />
            </Field>
            <div className="flex items-center justify-between rounded-xl border border-white/10 px-4 py-3">
              <span className="text-sm text-white">Active</span>
              <Toggle checked={draft.active} onChange={(v) => setDraft({ ...draft, active: v })} />
            </div>
          </div>
        )}
      </Modal>
      {dialog}
    </div>
  )
}
