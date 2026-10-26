import { Plus, Save, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { friendlyError } from '../../lib/format'
import { useSiteData, type ContactSettings, type SocialSettings } from '../../lib/SiteData'
import type { OpeningHour } from '../../config/site'
import { Btn, Card, Field, PageHeader, useToast } from '../components/ui'

export default function SettingsPage() {
  const toast = useToast()
  const site = useSiteData()
  const [contact, setContact] = useState<ContactSettings>(site.contact)
  const [hours, setHours] = useState<OpeningHour[]>(site.hours)
  const [socials, setSocials] = useState<SocialSettings>(site.socials)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setContact(site.contact)
    setHours(site.hours)
    setSocials(site.socials)
  }, [site.contact, site.hours, site.socials])

  const save = async () => {
    if (!/^\d{10,13}$/.test(contact.whatsapp.replace(/\D/g, ''))) return toast('err', 'WhatsApp number must include country code, e.g. 919601943023')
    setSaving(true)
    const { error } = await supabase.from('settings').upsert([
      { key: 'contact', value: { ...contact, whatsapp: contact.whatsapp.replace(/\D/g, '') } },
      { key: 'opening_hours', value: hours.filter((h) => h.day.trim() && h.hours.trim()) },
      { key: 'socials', value: socials },
    ])
    setSaving(false)
    if (error) return toast('err', friendlyError(error))
    toast('ok', 'Settings saved — the website is updated.')
    void site.refresh()
  }

  return (
    <div>
      <PageHeader
        title="Settings"
        sub="Contact details, opening hours and social links shown on the public website."
        actions={
          <Btn onClick={() => void save()} loading={saving}>
            <Save size={16} /> Save changes
          </Btn>
        }
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Contact details">
          <div className="grid gap-4">
            <Field label="Phone (display)">
              <input className="field" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} />
            </Field>
            <Field label="WhatsApp number" hint="Digits with country code, no + (e.g. 919601943023)">
              <input className="field" value={contact.whatsapp} onChange={(e) => setContact({ ...contact, whatsapp: e.target.value })} inputMode="numeric" />
            </Field>
            <Field label="Email">
              <input className="field" type="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} />
            </Field>
            <Field label="Address">
              <textarea className="field min-h-[80px]" value={contact.address} onChange={(e) => setContact({ ...contact, address: e.target.value })} />
            </Field>
            <Field label="Google Maps search text" hint="Used for the embedded map and Get Directions button.">
              <input className="field" value={contact.map_query} onChange={(e) => setContact({ ...contact, map_query: e.target.value })} />
            </Field>
          </div>
        </Card>

        <div className="space-y-5">
          <Card
            title="Opening hours"
            action={
              <Btn variant="subtle" className="!px-2 !py-1 text-xs" onClick={() => setHours([...hours, { day: '', hours: '' }])}>
                <Plus size={14} /> Add row
              </Btn>
            }
          >
            <div className="space-y-3">
              {hours.map((h, i) => (
                <div key={i} className="flex gap-2">
                  <input className="field" placeholder="Monday – Friday" value={h.day} onChange={(e) => setHours(hours.map((x, k) => (k === i ? { ...x, day: e.target.value } : x)))} aria-label="Days" />
                  <input className="field" placeholder="10:00 AM – 10:00 PM" value={h.hours} onChange={(e) => setHours(hours.map((x, k) => (k === i ? { ...x, hours: e.target.value } : x)))} aria-label="Hours" />
                  <button className="shrink-0 rounded-lg px-2 text-mute hover:text-magenta" onClick={() => setHours(hours.filter((_, k) => k !== i))} aria-label="Remove row">
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          </Card>
          <Card title="Social links">
            <div className="grid gap-4">
              <Field label="Instagram URL">
                <input className="field" value={socials.instagram} onChange={(e) => setSocials({ ...socials, instagram: e.target.value })} placeholder="https://instagram.com/shaktixarena" />
              </Field>
              <Field label="YouTube URL (optional)">
                <input className="field" value={socials.youtube ?? ''} onChange={(e) => setSocials({ ...socials, youtube: e.target.value })} />
              </Field>
              <Field label="Facebook URL (optional)">
                <input className="field" value={socials.facebook ?? ''} onChange={(e) => setSocials({ ...socials, facebook: e.target.value })} />
              </Field>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
