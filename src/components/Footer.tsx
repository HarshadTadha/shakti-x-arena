import { Link } from 'react-router-dom'
import { Clock, Mail, MapPin, Phone } from 'lucide-react'
import { FacebookIcon, InstagramIcon, WhatsAppIcon, YoutubeIcon } from './ui/Icons'
import { NAV_LINKS } from './Navbar'
import { useSiteData } from '../lib/SiteData'
import { zonePrice, zonePriceLabel } from '../lib/pricing'
import { site, waLink } from '../config/site'
import { brand } from '../config/media'

export function Footer() {
  const { contact, socials, zones, games, hours } = useSiteData()
  const year = new Date().getFullYear()
  const igHandle = socials.instagram?.split('/').filter(Boolean).pop() ?? site.instagram

  const social = [
    { href: socials.instagram, label: `Instagram @${igHandle}`, icon: <InstagramIcon size={18} /> },
    { href: waLink(contact.whatsapp), label: 'WhatsApp', icon: <WhatsAppIcon size={18} /> },
    socials.youtube ? { href: socials.youtube, label: 'YouTube', icon: <YoutubeIcon size={18} /> } : null,
    socials.facebook ? { href: socials.facebook, label: 'Facebook', icon: <FacebookIcon size={18} /> } : null,
  ].filter(Boolean) as { href: string; label: string; icon: React.ReactNode }[]

  return (
    <footer className="cv-auto relative mt-10 overflow-hidden border-t border-white/5 bg-void-2/60">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan/60 to-transparent" />
      <div className="pointer-events-none absolute -bottom-40 left-1/2 h-80 w-[60rem] -translate-x-1/2 rounded-full bg-blue/10 blur-[120px]" />
      <div className="relative mx-auto grid max-w-7xl gap-12 px-6 py-16 md:grid-cols-12">
        <div className="md:col-span-4">
          <img src={brand.logoFull} alt="SHAKTI X ARENA — Play · Compete · Connect" width={300} height={92} loading="lazy" className="h-auto w-[280px]" />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-mute">
            {site.tagline}. High-end PCs, a Logitech G29 racing wheel and PS5 lounges — all under one roof in Narolgam.
          </p>
          <div className="mt-6 flex gap-3">
            {social.map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.label}
                className="grid h-11 w-11 place-items-center rounded-xl border border-white/10 bg-white/5 text-ink transition hover:-translate-y-1 hover:border-cyan hover:text-cyan hover:shadow-[0_0_20px_rgba(0,229,255,.3)]"
              >
                {s.icon}
              </a>
            ))}
          </div>
        </div>

        <div className="md:col-span-2">
          <h3 className="font-[family-name:var(--font-tech)] text-xs tracking-[0.3em] text-white">EXPLORE</h3>
          <ul className="mt-5 space-y-3 text-sm text-mute">
            {NAV_LINKS.map((l) => (
              <li key={l.to}>
                <Link to={l.to} className="transition hover:text-cyan">
                  {l.label}
                </Link>
              </li>
            ))}
            <li>
              <Link to="/book" className="text-cyan">
                Book a Slot →
              </Link>
            </li>
          </ul>
        </div>

        <div className="md:col-span-3">
          <h3 className="font-[family-name:var(--font-tech)] text-xs tracking-[0.3em] text-white">ZONES</h3>
          <ul className="mt-5 space-y-3 text-sm text-mute">
            {zones.map((z) => (
              <li key={z.id}>
                <Link to={`/zones/${z.slug}`} className="transition hover:text-cyan">
                  {z.name}
                  {zonePrice(z, games).min !== null && ` · ${zonePriceLabel(zonePrice(z, games))}/hr`}
                </Link>
              </li>
            ))}
          </ul>
          <h3 className="mt-8 flex items-center gap-2 font-[family-name:var(--font-tech)] text-xs tracking-[0.3em] text-white">
            <Clock size={13} className="text-cyan" /> HOURS
          </h3>
          <ul className="mt-3 space-y-1.5 text-sm text-mute">
            {hours.map((h) => (
              <li key={h.day}>
                {h.day}: <span className="text-ink">{h.hours}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="md:col-span-3">
          <h3 className="font-[family-name:var(--font-tech)] text-xs tracking-[0.3em] text-white">VISIT</h3>
          <ul className="mt-5 space-y-4 text-sm text-mute">
            <li className="flex gap-3">
              <MapPin size={16} className="mt-0.5 shrink-0 text-cyan" /> {contact.address}
            </li>
            <li>
              <a href={`tel:${contact.phone.replace(/\s/g, '')}`} className="flex gap-3 transition hover:text-cyan">
                <Phone size={16} className="shrink-0 text-cyan" /> {contact.phone}
              </a>
            </li>
            <li>
              <a href={`mailto:${contact.email}`} className="flex gap-3 break-all transition hover:text-cyan">
                <Mail size={16} className="shrink-0 text-cyan" /> {contact.email}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="relative border-t border-white/5">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-6 py-6 text-xs text-mute md:flex-row">
          <p>© {year} SHAKTI X ARENA. All rights reserved.</p>
          <p className="text-center">Game titles and hardware names are trademarks of their respective owners.</p>
        </div>
      </div>
    </footer>
  )
}
