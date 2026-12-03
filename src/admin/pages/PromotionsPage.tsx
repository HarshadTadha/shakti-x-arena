import { AnimatePresence } from 'framer-motion'
import { CalendarClock, Eye, Link2, Pencil, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import clsx from 'clsx'
import { supabase } from '../../lib/supabase'
import type { PromoFrequency, Promotion } from '../../lib/types'
import { friendlyError } from '../../lib/format'
import { dropReplacedImage, dropUnsavedImage, POSTER_IMAGE, removeMedia } from '../../lib/media'
import { useSiteData } from '../../lib/SiteData'
import { waLink } from '../../config/site'
import { PromoModal } from '../../components/PromoPopup'
import { safePromoLink } from '../../lib/promoLink'
import { Badge, Btn, Empty, Field, Modal, PageHeader, Spinner, Toggle, useConfirm, useToast } from '../components/ui'
import { ImageUpload } from '../components/ImageUpload'
import { fetchPromotions, purgeExpiredPromotions, useLoad } from '../useAdminData'

type Draft = {
  id?: string
  title: string
  show_title: boolean
  content: string
  image_url: string | null
  link_url: string
  link_label: string
  /** datetime-local values (admin's local time) */
  starts: string
  expires: string
  frequency: PromoFrequency
  active: boolean
  sort_order: number
  originalImage: string | null
}

const DAY = 24 * 60 * 60 * 1000
const MAX_CONTENT = 600

const FREQ: { v: PromoFrequency; label: string; hint: string }[] = [
  { v: 'once', label: 'Once per visitor', hint: 'Shown on the first visit only' },
  { v: 'daily', label: 'Once a day', hint: 'Shown again after 24 hours' },
  { v: 'every_visit', label: 'Every visit', hint: 'Each time the website is opened' },
]

const pad = (n: number) => String(n).padStart(2, '0')
const toLocalInput = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
/** `datetime-local` strings parse as the device's local time. */
const fromLocalInput = (v: string) => new Date(v)

const fmt = (iso: string) =>
  new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso))

function inWords(ms: number) {
  const abs = Math.abs(ms)
  if (abs < 60 * 60 * 1000) return `${Math.max(1, Math.round(abs / 60000))} min`
  if (abs < DAY) return `${Math.round(abs / 3600000)} hr`
  const d = Math.round(abs / DAY)
  return `${d} day${d === 1 ? '' : 's'}`
}

function status(p: Promotion, now: number) {
  const start = new Date(p.starts_at).getTime()
  const end = new Date(p.expires_at).getTime()
  if (now >= end) return { label: 'Expired', tone: 'gray' as const, note: 'Image will be deleted' }
  if (!p.active) return { label: 'Hidden', tone: 'gray' as const, note: `Expires in ${inWords(end - now)}` }
  if (now < start) return { label: 'Scheduled', tone: 'purple' as const, note: `Starts in ${inWords(start - now)}` }
  return { label: 'Live', tone: 'green' as const, note: `Ends in ${inWords(end - now)}` }
}

function blankDraft(): Draft {
  const now = new Date()
  const end = new Date(now.getTime() + 7 * DAY)
  end.setHours(23, 59, 0, 0)
  return { title: '', show_title: true, content: '', image_url: null, link_url: '', link_label: '', starts: toLocalInput(now), expires: toLocalInput(end), frequency: 'once', active: true, sort_order: 0, originalImage: null }
}

const toDraft = (p: Promotion): Draft => ({
  id: p.id,
  title: p.title,
  show_title: p.show_title,
  content: p.content ?? '',
  image_url: p.image_url,
  link_url: p.link_url ?? '',
  link_label: p.link_label ?? '',
  starts: toLocalInput(new Date(p.starts_at)),
  expires: toLocalInput(new Date(p.expires_at)),
  frequency: p.frequency,
  active: p.active,
  sort_order: p.sort_order,
  originalImage: p.image_url,
})

const previewOf = (d: Draft) => ({ id: d.id ?? 'preview', title: d.title || 'Untitled', show_title: d.show_title, content: d.content || null, image_url: d.image_url, link_url: d.link_url || null, link_label: d.link_label || null })

export default function PromotionsPage() {
  const toast = useToast()
  const { confirm, dialog } = useConfirm()
  const { contact } = useSiteData()
  const { data, loading, error, reload } = useLoad(async () => {
    const purged = await purgeExpiredPromotions().catch(() => 0)
    return { promos: await fetchPromotions(), purged, now: Date.now() }
  }, [])
  const [draft, setDraft] = useState<Draft | null>(null)
  const [saving, setSaving] = useState(false)
  const [preview, setPreview] = useState<ReturnType<typeof previewOf>[] | null>(null)

  useEffect(() => {
    if (data?.purged) toast('ok', `Removed ${data.purged} expired popup${data.purged === 1 ? '' : 's'} and ${data.purged === 1 ? 'its image' : 'their images'}.`)
  }, [data?.purged, toast])

  const close = () => {
    if (draft) dropUnsavedImage(draft.originalImage, draft.image_url)
    setDraft(null)
  }

  const save = async () => {
    if (!draft) return
    const title = draft.title.trim()
    if (title.length < 2) return toast('err', 'Add a title (also used as the image description).')
    if (!draft.image_url && !draft.content.trim()) return toast('err', 'Add a poster image or a message.')
    const link = draft.link_url.trim()
    if (link && !safePromoLink(link)) return toast('err', 'Link must start with https://, / (a page on this site), tel: or mailto:')
    if (!draft.starts || !draft.expires) return toast('err', 'Set both a start and an expiry date.')
    const starts = fromLocalInput(draft.starts)
    const expires = fromLocalInput(draft.expires)
    if (Number.isNaN(starts.getTime()) || Number.isNaN(expires.getTime())) return toast('err', 'Dates look invalid.')
    if (expires <= starts) return toast('err', 'Expiry must be after the start date.')
    if (expires.getTime() <= Date.now()) return toast('err', 'Expiry date is already in the past.')
    setSaving(true)
    const payload = {
      title,
      show_title: draft.show_title,
      content: draft.content.trim() || null,
      image_url: draft.image_url,
      link_url: link || null,
      link_label: draft.link_label.trim() || null,
      starts_at: starts.toISOString(),
      expires_at: expires.toISOString(),
      frequency: draft.frequency,
      active: draft.active,
      sort_order: Number(draft.sort_order) || 0,
    }
    const res = draft.id ? await supabase.from('promotions').update(payload).eq('id', draft.id) : await supabase.from('promotions').insert(payload)
    setSaving(false)
    if (res.error) return toast('err', friendlyError(res.error))
    dropReplacedImage(draft.originalImage, draft.image_url)
    toast('ok', draft.id ? 'Popup updated.' : 'Popup created.')
    setDraft(null)
    void reload()
  }

  const toggle = async (p: Promotion) => {
    const { error: err } = await supabase.from('promotions').update({ active: !p.active }).eq('id', p.id)
    if (err) return toast('err', friendlyError(err))
    void reload()
  }

  const remove = async (p: Promotion) => {
    if (!(await confirm(`Delete popup "${p.title}"? Its image is deleted from storage too.`))) return
    const { error: err } = await supabase.from('promotions').delete().eq('id', p.id)
    if (err) return toast('err', friendlyError(err))
    void removeMedia([p.image_url])
    toast('ok', 'Popup deleted.')
    void reload()
  }

  const setExpiryIn = (days: number) => {
    if (!draft) return
    const base = draft.starts ? fromLocalInput(draft.starts) : new Date()
    const end = new Date(base.getTime() + days * DAY)
    end.setHours(23, 59, 0, 0)
    setDraft({ ...draft, expires: toLocalInput(end) })
  }

  const now = data?.now ?? 0
  const live = (data?.promos ?? []).filter((p) => status(p, now).label === 'Live')

  return (
    <div>
      <PageHeader
        title="Popups"
        sub="Banners & posters shown when someone opens the website. They switch off and their image is deleted automatically on the expiry date."
        actions={
          <>
            {live.length > 0 && (
              <Btn variant="ghost" onClick={() => setPreview(live)}>
                <Eye size={16} /> Preview live
              </Btn>
            )}
            <Btn onClick={() => setDraft(blankDraft())}>
              <Plus size={16} /> New popup
            </Btn>
          </>
        }
      />

      {loading && !data ? (
        <Spinner />
      ) : error ? (
        <Empty title="Couldn’t load popups" sub={`${error} — if this says the table doesn't exist, re-run supabase/migration.sql.`} />
      ) : !data?.promos.length ? (
        <Empty title="No popups yet" sub="Upload a tournament poster or offer banner. Visitors see it when they open the website." action={<Btn onClick={() => setDraft(blankDraft())}>Create first popup</Btn>} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.promos.map((p) => {
            const st = status(p, now)
            return (
              <div key={p.id} className="glass flex flex-col overflow-hidden">
                <button type="button" onClick={() => setPreview([p])} className="group relative block aspect-[4/3] w-full overflow-hidden bg-black" aria-label={`Preview ${p.title}`}>
                  {p.image_url ? (
                    <img src={p.image_url} alt="" className="h-full w-full object-contain transition duration-500 group-hover:scale-105" />
                  ) : (
                    <div className="grid h-full place-items-center p-6 text-center">
                      <p className="line-clamp-4 text-sm text-ink/70">{p.content}</p>
                    </div>
                  )}
                  <span className="absolute inset-0 grid place-items-center bg-void/60 opacity-0 transition group-hover:opacity-100">
                    <span className="flex items-center gap-2 text-sm font-semibold text-white">
                      <Eye size={16} /> Preview
                    </span>
                  </span>
                  <span className="absolute left-3 top-3">
                    <Badge tone={st.tone}>{st.label}</Badge>
                  </span>
                </button>
                <div className="flex flex-1 flex-col p-4">
                  <p className="truncate font-semibold text-white">{p.title}</p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-mute">
                    <CalendarClock size={13} /> {fmt(p.starts_at)} → {fmt(p.expires_at)}
                  </p>
                  <p className="mt-1 text-xs text-mute">
                    {st.note} · {FREQ.find((f) => f.v === p.frequency)?.label}
                  </p>
                  {p.link_url && (
                    <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-cyan">
                      <Link2 size={13} className="shrink-0" /> <span className="truncate">{p.link_label || 'Learn more'} → {p.link_url}</span>
                    </p>
                  )}
                  <div className="mt-auto flex items-center gap-2 pt-3">
                    <Toggle checked={p.active} onChange={() => void toggle(p)} label={`Toggle ${p.title}`} />
                    <span className="flex-1" />
                    <Btn variant="subtle" className="!px-2.5" onClick={() => setDraft(toDraft(p))} aria-label={`Edit ${p.title}`}>
                      <Pencil size={15} /> Edit
                    </Btn>
                    <Btn variant="subtle" className="!px-2.5 hover:!text-magenta" onClick={() => void remove(p)} aria-label={`Delete ${p.title}`}>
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
        wide
        title={draft?.id ? 'Edit popup' : 'New popup'}
        footer={
          <>
            <Btn variant="ghost" className="mr-auto" onClick={() => draft && setPreview([previewOf(draft)])}>
              <Eye size={15} /> Preview
            </Btn>
            <Btn variant="ghost" onClick={close}>
              Cancel
            </Btn>
            <Btn onClick={() => void save()} loading={saving}>
              Save popup
            </Btn>
          </>
        }
      >
        {draft && (
          <div className="grid gap-4">
            <Field label="Poster / banner image" hint={`Square or portrait works best (e.g. 1080×1080 or 1080×1350). Compressed automatically to ≤ ${POSTER_IMAGE.maxKB} KB.`}>
              <ImageUpload
                value={draft.image_url}
                onChange={(url) => setDraft({ ...draft, image_url: url })}
                folder="promos"
                budget={POSTER_IMAGE}
                emptyLabel="No image"
                removeLabel="Remove image"
                previewClassName="h-40 w-32 bg-black"
                fit="contain"
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
              <Field label="Title">
                <input className="field" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="e.g. Gaming Tournament — Dec 22–23" maxLength={80} />
              </Field>
              <div className="flex items-center gap-3 rounded-xl border border-white/10 px-4 py-3">
                <span className="text-sm text-white">Show title</span>
                <Toggle checked={draft.show_title} onChange={(v) => setDraft({ ...draft, show_title: v })} label="Show title in popup" />
              </div>
            </div>

            <Field label={`Message (optional) · ${draft.content.length}/${MAX_CONTENT}`}>
              <textarea
                className="field min-h-[90px]"
                value={draft.content}
                maxLength={MAX_CONTENT}
                onChange={(e) => setDraft({ ...draft, content: e.target.value })}
                placeholder="e.g. Register now! Entry ₹199 per player. Prizes worth ₹10,000."
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-[1.6fr_1fr]">
              <Field label="Button link (optional)" hint="A page on this site (/book) or a full https:// link.">
                <input className="field" value={draft.link_url} onChange={(e) => setDraft({ ...draft, link_url: e.target.value })} placeholder="/book" maxLength={500} />
              </Field>
              <Field label="Button text">
                <input className="field" value={draft.link_label} onChange={(e) => setDraft({ ...draft, link_label: e.target.value })} placeholder="Learn more" maxLength={30} />
              </Field>
            </div>
            <div className="-mt-2 flex flex-wrap gap-2">
              {[
                { l: 'Book a slot', u: '/book', b: 'Book now' },
                { l: 'Zones', u: '/zones', b: 'See zones' },
                { l: 'Contact', u: '/contact', b: 'Contact us' },
                { l: 'WhatsApp', u: waLink(contact.whatsapp, 'Hi! I saw your offer on the website.'), b: 'WhatsApp us' },
              ].map((q) => (
                <button
                  key={q.l}
                  type="button"
                  onClick={() => setDraft({ ...draft, link_url: q.u, link_label: draft.link_label || q.b })}
                  className={clsx('rounded-full border px-3 py-1 text-[11px] font-semibold transition', draft.link_url === q.u ? 'border-cyan bg-cyan/10 text-white' : 'border-white/15 text-mute hover:border-cyan/50 hover:text-white')}
                >
                  {q.l}
                </button>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Show from">
                <input className="field" type="datetime-local" value={draft.starts} onChange={(e) => setDraft({ ...draft, starts: e.target.value })} />
              </Field>
              <Field label="Expiry date" hint="Hidden from the website at this time; image deleted automatically.">
                <input className="field" type="datetime-local" value={draft.expires} min={draft.starts} onChange={(e) => setDraft({ ...draft, expires: e.target.value })} />
              </Field>
            </div>
            <div className="-mt-2 flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-mute">Expire after:</span>
              {[1, 3, 7, 15, 30].map((d) => (
                <button key={d} type="button" onClick={() => setExpiryIn(d)} className="rounded-full border border-white/15 px-3 py-1 text-[11px] font-semibold text-mute transition hover:border-cyan/50 hover:text-white">
                  {d} day{d === 1 ? '' : 's'}
                </button>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-[1.6fr_1fr]">
              <Field label="How often to show" hint={FREQ.find((f) => f.v === draft.frequency)?.hint}>
                <select className="field" value={draft.frequency} onChange={(e) => setDraft({ ...draft, frequency: e.target.value as PromoFrequency })}>
                  {FREQ.map((f) => (
                    <option key={f.v} value={f.v}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Order" hint="Lower shows first">
                <input className="field" type="number" value={draft.sort_order} onChange={(e) => setDraft({ ...draft, sort_order: Number(e.target.value) })} />
              </Field>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-white/10 px-4 py-3">
              <span className="text-sm text-white">Active</span>
              <Toggle checked={draft.active} onChange={(v) => setDraft({ ...draft, active: v })} />
            </div>
          </div>
        )}
      </Modal>

      <AnimatePresence>{preview && <PromoModal promos={preview} onClose={() => setPreview(null)} />}</AnimatePresence>
      {dialog}
    </div>
  )
}
