import { Pencil, Plus, RotateCcw, Search, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { supabase } from '../../lib/supabase'
import type { Game, Zone } from '../../lib/types'
import { formatINR, friendlyError } from '../../lib/format'
import { gameRate } from '../../lib/pricing'
import { dropReplacedImage, dropUnsavedImage, removeMedia } from '../../lib/media'
import { GameCover } from '../../components/ui/GameImage'
import { useSiteData } from '../../lib/SiteData'
import { Badge, Btn, Empty, Field, Modal, PageHeader, Spinner, Toggle, useConfirm, useToast } from '../components/ui'
import { ImageUpload } from '../components/ImageUpload'
import { fetchGames, fetchZones, useLoad } from '../useAdminData'

type Draft = Pick<Game, 'name' | 'description' | 'zone_id' | 'image_url' | 'active'> & {
  id?: string
  /** Price field text. Pre-filled from the zone; the admin may change it to override. */
  price: string
  originalImage: string | null
}

const priceText = (z: Zone | undefined) => (z?.price_per_hour == null ? '' : String(Number(z.price_per_hour)))

export default function GamesPage() {
  const toast = useToast()
  const { confirm, dialog } = useConfirm()
  const site = useSiteData()
  const { data, loading, error, reload } = useLoad(async () => ({ zones: await fetchZones(), games: await fetchGames() }), [])
  const [zoneFilter, setZoneFilter] = useState('all')
  const [q, setQ] = useState('')
  const [draft, setDraft] = useState<Draft | null>(null)
  const [saving, setSaving] = useState(false)

  const zoneById = useMemo(() => new Map((data?.zones ?? []).map((z) => [z.id, z])), [data])
  const list = (data?.games ?? []).filter((g) => (zoneFilter === 'all' || g.zone_id === zoneFilter) && g.name.toLowerCase().includes(q.toLowerCase()))

  const newDraft = (): Draft => {
    const zone_id = zoneFilter !== 'all' ? zoneFilter : data?.zones[0]?.id ?? ''
    return { name: '', description: '', zone_id, image_url: null, active: true, price: priceText(zoneById.get(zone_id)), originalImage: null }
  }

  const edit = (g: Game) =>
    setDraft({
      id: g.id,
      name: g.name,
      description: g.description,
      zone_id: g.zone_id,
      image_url: g.image_url,
      active: g.active,
      price: g.price_per_hour != null ? String(Number(g.price_per_hour)) : priceText(zoneById.get(g.zone_id)),
      originalImage: g.image_url,
    })

  /** Switching zone carries the new zone's price over — unless the admin typed a custom one. */
  const changeZone = (zone_id: string) => {
    if (!draft) return
    const old = priceText(zoneById.get(draft.zone_id))
    setDraft({ ...draft, zone_id, price: draft.price === old || draft.price === '' ? priceText(zoneById.get(zone_id)) : draft.price })
  }

  const close = () => {
    if (draft) dropUnsavedImage(draft.originalImage, draft.image_url)
    setDraft(null)
  }

  const save = async () => {
    if (!draft) return
    if (!draft.name.trim()) return toast('err', 'Game name is required.')
    if (!draft.zone_id) return toast('err', 'Choose a zone.')
    const zone = zoneById.get(draft.zone_id)
    const entered = draft.price.trim() === '' ? null : Number(draft.price)
    if (entered !== null && !(entered >= 0)) return toast('err', 'Price must be 0 or more.')
    const zonePrice = zone?.price_per_hour == null ? null : Number(zone.price_per_hour)
    if (entered === null && zonePrice === null) return toast('err', `${zone?.name ?? 'This zone'} has no default price — enter a price for this game.`)
    // Same as the zone price → store NULL so the game keeps following the zone when its price changes
    const price_per_hour = entered === null || entered === zonePrice ? null : entered
    setSaving(true)
    const payload = { name: draft.name.trim(), description: draft.description?.trim() || null, zone_id: draft.zone_id, image_url: draft.image_url, active: draft.active, price_per_hour }
    const res = draft.id ? await supabase.from('games').update(payload).eq('id', draft.id) : await supabase.from('games').insert(payload)
    setSaving(false)
    if (res.error) return toast('err', friendlyError(res.error))
    dropReplacedImage(draft.originalImage, draft.image_url)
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
    void removeMedia([g.image_url])
    toast('ok', 'Game deleted.')
    void reload()
    void site.refresh()
  }

  const draftZone = draft ? zoneById.get(draft.zone_id) : undefined
  const draftZonePrice = priceText(draftZone)
  const isCustom = !!draft && draft.price.trim() !== '' && draft.price.trim() !== draftZonePrice && draftZonePrice !== ''

  return (
    <div>
      <PageHeader
        title="Games"
        sub="Games shown in each zone. Price is auto-filled from the zone — change it to give a game its own price."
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
          {list.map((g) => {
            const z = zoneById.get(g.zone_id)
            const rate = gameRate(g, z)
            return (
              <div key={g.id} className="glass flex items-center gap-3 p-3">
                <div className="h-16 w-14 shrink-0 overflow-hidden rounded-lg">
                  <GameCover name={g.name} uploaded={g.image_url} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-white">{g.name}</p>
                  <p className="truncate text-xs text-mute">
                    {z?.name} · {rate === null ? <span className="text-magenta">No price</span> : <span className="text-white">{formatINR(rate)}/hr</span>}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <Badge tone={g.active ? 'cyan' : 'gray'}>{g.active ? 'Active' : 'Hidden'}</Badge>
                    {g.price_per_hour != null && <Badge tone="amber">Custom price</Badge>}
                  </div>
                </div>
                <Toggle checked={g.active} onChange={() => void toggle(g)} label={`Toggle ${g.name}`} />
                <Btn variant="subtle" className="!px-2" onClick={() => edit(g)} aria-label={`Edit ${g.name}`}>
                  <Pencil size={15} />
                </Btn>
                <Btn variant="subtle" className="!px-2 hover:!text-magenta" onClick={() => void remove(g)} aria-label={`Delete ${g.name}`}>
                  <Trash2 size={15} />
                </Btn>
              </div>
            )
          })}
        </div>
      )}

      <Modal
        open={!!draft}
        onClose={close}
        title={draft?.id ? 'Edit game' : 'Add game'}
        footer={
          <>
            <Btn variant="ghost" onClick={close}>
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
              <select className="field" value={draft.zone_id} onChange={(e) => changeZone(e.target.value)}>
                {data?.zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name}
                    {z.price_per_hour != null ? ` · ${formatINR(z.price_per_hour)}/hr` : ' · no default price'}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              label={draftZonePrice ? 'Price per hour (₹)' : 'Price per hour (₹) — required'}
              hint={
                draftZonePrice
                  ? isCustom
                    ? `Custom price for this game (zone price is ₹${draftZonePrice}).`
                    : `Auto-filled from ${draftZone?.name} (₹${draftZonePrice}). Change it to give this game its own price.`
                  : `${draftZone?.name ?? 'This zone'} has no default price, so this game needs its own.`
              }
            >
              <div className="flex items-center gap-2">
                <input
                  className="field"
                  type="number"
                  min={0}
                  step={10}
                  value={draft.price}
                  placeholder={draftZonePrice || 'e.g. 150'}
                  onChange={(e) => setDraft({ ...draft, price: e.target.value })}
                />
                {isCustom && (
                  <Btn variant="ghost" className="shrink-0 !px-3" onClick={() => setDraft({ ...draft, price: draftZonePrice })} title="Use the zone price again">
                    <RotateCcw size={14} /> Zone price
                  </Btn>
                )}
              </div>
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
