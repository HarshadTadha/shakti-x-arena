import { Clock, Mail, MapPin, Navigation, Phone } from 'lucide-react'
import type { ReactNode } from 'react'
import { useSiteData } from '../../lib/SiteData'
import { mapDirections, mapEmbed, waLink } from '../../config/site'
import { Reveal, SectionHeading } from '../ui/Motion'
import { InstagramIcon, WhatsAppIcon } from '../ui/Icons'

function Row({ icon, label, children, href, accent = '#00F0FF' }: { icon: ReactNode; label: string; children: ReactNode; href?: string; accent?: string }) {
  const inner = (
    <>
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border transition group-hover:scale-110" style={{ color: accent, borderColor: `${accent}44`, background: `${accent}10` }}>
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-[10px] font-semibold uppercase tracking-[0.25em] text-mute">{label}</span>
        <span className="mt-1 block break-words text-sm text-white md:text-base">{children}</span>
      </span>
    </>
  )
  return href ? (
    <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="group flex items-center gap-4 rounded-2xl p-3 transition hover:bg-white/[0.04]">
      {inner}
    </a>
  ) : (
    <div className="group flex items-start gap-4 rounded-2xl p-3">{inner}</div>
  )
}

export function Contact({ heading = true }: { heading?: boolean }) {
  const { contact, hours, socials } = useSiteData()
  const ig = socials.instagram?.split('/').filter(Boolean).pop() ?? 'shaktixarena'

  return (
    <section id="contact" className="cv-auto relative mx-auto max-w-7xl px-5 py-24 md:px-6 md:py-32">
      {heading && (
        <SectionHeading
        eyebrow="Find the arena"
        title={
          <>
            Pull up. <span className="text-gradient">Power on.</span>
          </>
        }
        sub="Right opposite Karnavati 3 in Narolgam. Call, WhatsApp or just walk in — but booking guarantees your seat."
      />
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_1.15fr]">
        <Reveal className="glass flex flex-col gap-1 p-4 md:p-6">
          <Row icon={<MapPin size={20} />} label="Address" accent="#A855F7">
            {contact.address}
          </Row>
          <Row icon={<Phone size={20} />} label="Call us" href={`tel:${contact.phone.replace(/\s/g, '')}`}>
            {contact.phone}
          </Row>
          <Row icon={<WhatsAppIcon size={20} />} label="WhatsApp" href={waLink(contact.whatsapp, 'Hi SHAKTI X ARENA!')} accent="#25D366">
            Chat with us instantly
          </Row>
          <Row icon={<Mail size={20} />} label="Email" href={`mailto:${contact.email}`} accent="#2B6BFF">
            {contact.email}
          </Row>
          <Row icon={<InstagramIcon size={20} />} label="Instagram" href={socials.instagram} accent="#A855F7">
            @{ig}
          </Row>

          <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-mute">
              <Clock size={14} className="text-cyan" /> Opening hours
            </p>
            <ul className="mt-3 divide-y divide-white/5">
              {hours.map((h) => (
                <li key={h.day} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                  <span className="text-ink/80">{h.day}</span>
                  <span className="font-semibold text-white">{h.hours}</span>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>

        <Reveal delay={0.1} className="glass relative min-h-[380px] overflow-hidden p-2">
          <iframe
            title="SHAKTI X ARENA on Google Maps"
            src={mapEmbed(contact.map_query)}
            className="h-full min-h-[380px] w-full rounded-[1rem] [filter:invert(.92)_hue-rotate(180deg)_saturate(.8)_contrast(.9)]"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
          <a
            href={mapDirections(contact.map_query)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-neon absolute bottom-6 left-1/2 -translate-x-1/2"
          >
            <Navigation size={16} /> Get Directions
          </a>
        </Reveal>
      </div>
    </section>
  )
}
