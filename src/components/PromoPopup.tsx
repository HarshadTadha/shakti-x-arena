import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import clsx from 'clsx'
import { isSupabaseConfigured } from '../lib/env'
import type { Promotion } from '../lib/types'
import { safePromoLink } from '../lib/promoLink'

/* ───────────────────────── Link helper ───────────────────────── */

function PromoLink({ href, className, onGo, children, label }: { href: string; className?: string; onGo: () => void; children: ReactNode; label?: string }) {
  const navigate = useNavigate()
  if (href.startsWith('/'))
    return (
      <button
        type="button"
        aria-label={label}
        className={className}
        onClick={() => {
          onGo()
          navigate(href)
        }}
      >
        {children}
      </button>
    )
  const external = /^https?:/i.test(href)
  return (
    <a href={href} aria-label={label} className={className} onClick={onGo} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {children}
    </a>
  )
}

/* ───────────────────────── Presentational popup ───────────────────────── */

/**
 * The popup itself. Used on the public site and by the admin "Preview" button,
 * so what the admin previews is exactly what visitors see.
 */
export function PromoModal({ promos, onClose }: { promos: Pick<Promotion, 'id' | 'title' | 'show_title' | 'content' | 'image_url' | 'link_url' | 'link_label'>[]; onClose: () => void }) {
  const [i, setI] = useState(0)
  const closeRef = useRef<HTMLButtonElement>(null)
  const p = promos[Math.min(i, promos.length - 1)]
  const many = promos.length > 1
  const link = safePromoLink(p?.link_url)
  const hasBody = !!p && (p.show_title || !!p.content?.trim() || !!link)

  useEffect(() => {
    closeRef.current?.focus()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    // capture phase + stopPropagation: Escape closes only this popup, not an admin dialog underneath it
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
      if (e.key === 'ArrowRight' && many) setI((x) => (x + 1) % promos.length)
      if (e.key === 'ArrowLeft' && many) setI((x) => (x - 1 + promos.length) % promos.length)
    }
    window.addEventListener('keydown', k, true)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', k, true)
    }
  }, [onClose, many, promos.length])

  if (!p) return null

  const image = p.image_url && (
    <img src={p.image_url} alt={p.title} className="block max-h-[62vh] w-full bg-black object-contain sm:max-h-[68vh]" draggable={false} />
  )

  return (
    <motion.div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-void/80 p-4 backdrop-blur-md"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={p.title}
        initial={{ opacity: 0, scale: 0.9, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        onMouseDown={(e) => e.stopPropagation()}
        className="relative w-full max-w-[440px] overflow-hidden rounded-2xl border border-white/10 bg-void-2 shadow-[0_0_0_1px_rgba(0,240,255,.25),0_0_60px_rgba(0,240,255,.18),0_0_120px_rgba(168,85,247,.18)]"
      >
        {/* neon top edge */}
        <span className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[3px] bg-gradient-to-r from-cyan via-purple to-magenta" />

        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 z-20 grid h-9 w-9 place-items-center rounded-full border border-white/20 bg-black/60 text-white backdrop-blur transition hover:border-cyan hover:text-cyan"
        >
          <X size={18} />
        </button>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={p.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }}>
            {image &&
              (link ? (
                <PromoLink href={link} onGo={onClose} label={p.link_label || p.title} className="block w-full">
                  {image}
                </PromoLink>
              ) : (
                image
              ))}

            {hasBody && (
              <div className={clsx('p-5 sm:p-6', !image && 'pt-12')}>
                {p.show_title && <h2 className="pr-8 font-display text-xl font-black uppercase leading-tight tracking-wide text-white sm:text-2xl">{p.title}</h2>}
                {p.content?.trim() && <p className={clsx('whitespace-pre-line text-sm leading-relaxed text-ink/80', p.show_title && 'mt-2')}>{p.content.trim()}</p>}
                {link && (
                  <PromoLink href={link} onGo={onClose} className="btn-neon mt-5 w-full justify-center">
                    {p.link_label?.trim() || 'Learn more'} <ArrowRight size={16} />
                  </PromoLink>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {many && (
          <div className="flex items-center justify-between gap-3 border-t border-white/10 px-4 py-2.5">
            <button type="button" onClick={() => setI((x) => (x - 1 + promos.length) % promos.length)} className="grid h-8 w-8 place-items-center rounded-full text-mute hover:bg-white/5 hover:text-white" aria-label="Previous">
              <ChevronLeft size={18} />
            </button>
            <div className="flex gap-1.5">
              {promos.map((x, n) => (
                <button key={x.id} type="button" onClick={() => setI(n)} aria-label={`Show ${n + 1} of ${promos.length}`} className={clsx('h-2 rounded-full transition-all', n === i ? 'w-6 bg-cyan' : 'w-2 bg-white/25 hover:bg-white/50')} />
              ))}
            </div>
            <button type="button" onClick={() => setI((x) => (x + 1) % promos.length)} className="grid h-8 w-8 place-items-center rounded-full text-mute hover:bg-white/5 hover:text-white" aria-label="Next">
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </motion.div>
    </motion.div>
  )
}

/* ───────────────────────── Public wrapper ───────────────────────── */

const SEEN_KEY = 'sxa-promos-seen'
const DAY = 24 * 60 * 60 * 1000

type Seen = Record<string, { v: string; t: number }>

function readSeen(): Seen {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) || '{}') as Seen
  } catch {
    return {}
  }
}

/** Changes only when what the visitor sees changes (not when the admin just extends the dates). */
function promoVersion(p: Promotion) {
  const str = [p.title, p.show_title, p.content, p.image_url, p.link_url, p.link_label].join('|')
  let h = 5381
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0
  return (h >>> 0).toString(36)
}

function shouldShow(p: Promotion, seen: Seen) {
  const s = seen[p.id]
  const version = promoVersion(p)
  if (p.frequency === 'every_visit') {
    try {
      return sessionStorage.getItem(`sxa-promo-${p.id}`) !== version
    } catch {
      return true
    }
  }
  if (!s) return true
  if (p.frequency === 'daily') return Date.now() - s.t > DAY
  return s.v !== version // 'once' — shown again only if the admin changes the popup's content
}

function markSeen(list: Promotion[], live: Promotion[]) {
  const seen = readSeen()
  const now = Date.now()
  for (const p of list) {
    const version = promoVersion(p)
    seen[p.id] = { v: version, t: now }
    try {
      sessionStorage.setItem(`sxa-promo-${p.id}`, version)
    } catch {
      /* private mode */
    }
  }
  // forget popups that are gone (expired/deleted) so storage doesn't grow forever
  const keep = new Set(live.map((p) => p.id))
  for (const id of Object.keys(seen)) if (!keep.has(id) && now - seen[id].t > 60 * DAY) delete seen[id]
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify(seen))
  } catch {
    /* private mode */
  }
}

/**
 * Shows live popup banners (Admin → Popups) when a visitor opens the website.
 * Loads after the page has painted, never blocks it, and stays silent on any error.
 */
export function PromoPopup() {
  const location = useLocation()
  const [promos, setPromos] = useState<Promotion[]>([])
  const [open, setOpen] = useState(false)
  const landing = useRef(location.pathname)

  useEffect(() => {
    if (!isSupabaseConfigured) return
    // don't interrupt someone who landed straight on the booking form
    if (/^\/book/.test(landing.current)) return
    let cancelled = false
    const t = setTimeout(async () => {
      try {
        const { supabase } = await import('../lib/supabase')
        const now = new Date().toISOString()
        const { data, error } = await supabase
          .from('promotions')
          .select('*')
          .eq('active', true)
          .lte('starts_at', now)
          .gt('expires_at', now)
          .order('sort_order')
          .order('created_at', { ascending: false })
          .limit(5)
        if (cancelled || error || !data?.length) return
        const seen = readSeen()
        const due = (data as Promotion[]).filter((p) => (p.image_url || p.content?.trim() || p.show_title) && shouldShow(p, seen))
        if (!due.length) return
        markSeen(due, data as Promotion[])
        setPromos(due)
        setOpen(true)
      } catch {
        /* popup is optional — never break the site */
      }
    }, 1200)
    return () => {
      cancelled = true
      clearTimeout(t)
    }
  }, [])

  return <AnimatePresence>{open && promos.length > 0 && <PromoModal promos={promos} onClose={() => setOpen(false)} />}</AnimatePresence>
}
