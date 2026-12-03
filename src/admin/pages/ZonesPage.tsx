import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import type { Zone } from '../../lib/types'
import { formatINR, friendlyError, slugify } from '../../lib/format'
import { zoneMeta } from '../../lib/zoneMeta'
import { zonePrice, zonePriceLabel } from '../../lib/pricing'
import { dropReplacedImage, dropUnsavedImage, removeMedia } from '../../lib/media'
import { ZoneIcon } from '../../components/ui/Icons'
import { useSiteData } from '../../lib/SiteData'
import { Badge, Btn, Empty, Field, Modal, PageHeader, Spinner, Toggle, useConfirm, useToast } from '../components/ui'
import { ImageUpload } from '../components/ImageUpload'
import { SmartImage } from '../../components/ui/SmartImage'
import { fetchGames, fetchZones, useLoad } from '../useAdminData'

type Draft = Pick<Zone, 'name' | 'description' | 'image_url' | 'active' | 'sort_order'> & {
  id?: string
  slug?: string
  /** Text so the field can be left empty (= no zone price, every game sets its own). */
  price: string
  /** Image saved in the database when the modal opened (to clean up replaced/unsaved uploads). */
  originalImage: string | null
}

const blank: Draft = { name: '', description: '', price: '100', image_url: null, active: true, sort_order: 10, originalImage: null }

export default function ZonesPage() {
  const toast = useToast()
  const { confirm, dialog } = useConfirm()
  const site = useSiteData()
  const { data, loading, error, reload } = useLoad(async () => ({ zones: await fetchZones(), games: await fetchGames() }), [])
  const [draft, setDraft] = useState<Draft | null>(null)
  const [saving, setSaving] = useState(false)

  const close = () => {
    if (draft) dropUnsavedImage(draft.originalImage, draft.image_url)
    setDraft(null)
  }

  const save = async () => {
    if (!draft) return
    if (draft.name.trim().length < 2) return toast('err', 'Zone name is required.')
    const price = draft.price.trim() === '' ? null : Number(draft.price)
    if (price !== null && !(price >= 0)) return toast('err', 'Price must be 0 or more — or leave it empty.')
    setSaving(true)
    const payload = {
      name: draft.name.trim(),
      description: draft.description?.trim() || null,
      price_per_hour: price,
      image_url: draft.image_url,
      active: draft.active,
      sort_order: Number(draft.sort_order) || 0,
    }
    const res = draft.id
      ? await supabase.from('zones').update(payload).eq('id', draft.id)
      : await supabase.from('zones').insert({ ...payload, slug: `${slugify(payload.name)}-${Math.random().toString(36).slice(2, 6)}` })
    setSaving(false)
    if (res.error) return toast('err', friendlyError(res.error))
    dropReplacedImage(draft.originalImage, draft.image_url)
    if (price === null && draft.id) {
      const unpriced = (data?.games ?? []).filter((g) => g.zone_id === draft.id && g.price_per_hour == null).length
      if (unpriced) toast('err', `Zone saved, but ${unpriced} game${unpriced === 1 ? ' has' : 's have'} no price now. Set a price on ${unpriced === 1 ? 'it' : 'them'} in Games.`)
      else toast('ok', 'Zone updated.')
    } else toast('ok', draft.id ? 'Zone updated.' : 'Zone created.')
    setDraft(null)
    void reload()
    void site.refresh()
  }

  const toggle = async (z: Zone) => {
    const { error: err } = await supabase.from('zones').update({ active: !z.active }).eq('id', z.id)
    if (err) return toast('err', friendlyError(err))
    toast('ok', `${z.name} ${z.active ? 'deactivated' : 'activated'}.`)
    void reload()
    void site.refresh()
  }

  const remove = async (z: Zone) => {
    if (!(await confirm(`Delete "${z.name}"? Its games and slots are deleted too. Zones that already have bookings cannot be deleted — deactivate them instead.`))) return
    const images = [z.image_url, ...(data?.games ?? []).filter((g) => g.zone_id === z.id).map((g) => g.image_url)]
    const { error: err } = await supabase.from('zones').delete().eq('id', z.id)
    if (err) return toast('err', friendlyError(err))
    void removeMedia(images)
    toast('ok', 'Zone deleted.')
    void reload()
    void site.refresh()
  }

  const edit = (z: Zone) =>
    setDraft({
      id: z.id,
      slug: z.slug,
      name: z.name,
      description: z.description,
      image_url: z.image_url,
      active: z.active,
      sort_order: z.sort_order,
      price: z.price_per_hour == null ? '' : String(Number(z.price_per_hour)),
      originalImage: z.image_url,
    })

  return (
    <div>
      <PageHeader
        title="Zones"
        sub="Packages customers book. Zone price is the default per seat per hour — each game can override it."
        actions={
          <Btn onClick={() => setDraft({ ...blank })}>
            <Plus size={16} /> New zone
          </Btn>
        }
      />
      {loading && !data ? (
        <Spinner />
      ) : error ? (
        <Empty title="Couldn’t load zones" sub={error} />
      ) : !data?.zones.length ? (
        <Empty title="No zones yet" action={<Btn onClick={() => setDraft({ ...blank })}>Create first zone</Btn>} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.zones.map((z) => {
            const m = zoneMeta(z)
            const zGames = data.games.filter((g) => g.zone_id === z.id)
            const count = zGames.length
            const p = zonePrice(z, zGames)
            const unpriced = z.price_per_hour == null ? zGames.filter((g) => g.price_per_hour == null).length : 0
            return (
              <div key={z.id} className="glass flex gap-4 overflow-hidden p-4">
                <SmartImage src={m.image} alt="" wrapperClassName="h-28 w-28 shrink-0 rounded-xl md:w-36" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 font-display text-sm font-bold uppercase text-white">
                        <ZoneIcon kind={m.kind} size={16} style={{ color: m.accent }} /> <span className="truncate">{z.name}</span>
                      </p>
                      <p className="mt-1 text-xs text-mute">
                        {z.price_per_hour != null ? `${formatINR(z.price_per_hour)}/hr` : 'Price per game'}
                        {p.varies && ` · games ${zonePriceLabel(p).toLowerCase()}`} · {count} game{count === 1 ? '' : 's'} · order {z.sort_order}
                      </p>
                      {unpriced > 0 && <p className="mt-1 text-[11px] text-magenta">{unpriced} game{unpriced === 1 ? '' : 's'} without a price</p>}
                    </div>
                    <Badge tone={z.active ? 'cyan' : 'gray'}>{z.active ? 'Active' : 'Hidden'}</Badge>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs text-ink/70">{z.description}</p>
                  <div className="mt-auto flex items-center gap-2 pt-3">
                    <Toggle checked={z.active} onChange={() => void toggle(z)} label={`Toggle ${z.name}`} />
                    <span className="flex-1" />
                    <Btn variant="subtle" className="!px-2.5" onClick={() => edit(z)} aria-label={`Edit ${z.name}`}>
                      <Pencil size={15} /> Edit
                    </Btn>
                    <Btn variant="subtle" className="!px-2.5 hover:!text-magenta" onClick={() => void remove(z)} aria-label={`Delete ${z.name}`}>
                      <Trash2 size={15} />
                    </Btn>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <Modal
        open={!!draft}
        onClose={close}
        title={draft?.id ? 'Edit zone' : 'New zone'}
        footer={
          <>
            <Btn variant="ghost" onClick={close}>
              Cancel
            </Btn>
            <Btn onClick={() => void save()} loading={saving}>
              Save zone
            </Btn>
          </>
        }
      >
        {draft && (
          <div className="grid gap-4">
            <Field label="Name">
              <input className="field" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="e.g. PS5 Multiplayer" maxLength={60} />
            </Field>
            <Field label="Description">
              <textarea className="field min-h-[90px]" value={draft.description ?? ''} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Price per hour (₹) — optional" hint="Auto-fills new games. Leave empty to price every game separately.">
                <input className="field" type="number" min={0} step={10} value={draft.price} placeholder="Set per game" onChange={(e) => setDraft({ ...draft, price: e.target.value })} />
              </Field>
              <Field label="Sort order" hint="Lower shows first">
                <input className="field" type="number" value={draft.sort_order} onChange={(e) => setDraft({ ...draft, sort_order: Number(e.target.value) })} />
              </Field>
            </div>
            <Field label="Image">
              <ImageUpload value={draft.image_url} onChange={(url) => setDraft({ ...draft, image_url: url })} folder="zones" />
            </Field>
            <div className="flex items-center justify-between rounded-xl border border-white/10 px-4 py-3">
              <span className="text-sm text-white">Active (visible & bookable)</span>
              <Toggle checked={draft.active} onChange={(v) => setDraft({ ...draft, active: v })} />
            </div>
          </div>
        )}
      </Modal>
      {dialog}
    </div>
  )
}
