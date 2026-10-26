import { AnimatePresence, motion } from 'framer-motion'
import { Menu, X, Zap } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import clsx from 'clsx'
import { Logo, LogoMark } from './ui/Logo'
import { Magnetic } from './ui/Motion'
import { getLenis } from '../lib/scroll'
import { useSiteData } from '../lib/SiteData'
import { WhatsAppIcon } from './ui/Icons'
import { waLink } from '../config/site'
import { prefetch, prefetchIdle } from '../lib/prefetch'

export const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Zones', to: '/zones' },
  { label: 'Games', to: '/games' },
  { label: 'Pricing', to: '/pricing' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'Virtual PC', to: '/virtual-pc' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
]

export function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const { contact } = useSiteData()

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => prefetchIdle(), [])

  useEffect(() => {
    const l = getLenis()
    if (open) {
      l?.stop()
      document.body.style.overflow = 'hidden'
    } else {
      l?.start()
      document.body.style.overflow = ''
    }
  }, [open])

  return (
    <>
      <header className={clsx('fixed inset-x-0 top-0 z-50 transition-all duration-500', scrolled || open ? 'py-2.5' : 'py-4 md:py-5')}>
        <div className="mx-auto max-w-7xl px-4 md:px-6">
          <nav
            aria-label="Main"
            className={clsx(
              'flex w-full items-center justify-between gap-4 rounded-2xl px-3 py-1.5 transition-all duration-500 md:px-4',
              scrolled || open ? 'border border-white/10 bg-void/70 shadow-[0_10px_40px_rgba(0,0,0,.45)] backdrop-blur-xl' : 'border border-transparent',
            )}
          >
            <Link to="/" aria-label="SHAKTI X ARENA home" className="shrink-0">
              <Logo />
            </Link>

            <ul className="hidden items-center gap-0.5 rounded-full border border-white/5 bg-white/[0.02] p-1 lg:flex">
              {NAV_LINKS.map((l) => (
                <li key={l.to}>
                  <NavLink
                    to={l.to}
                    end={l.to === '/'}
                    onMouseEnter={() => prefetch(l.to)}
                    onFocus={() => prefetch(l.to)}
                    onTouchStart={() => prefetch(l.to)}
                    className={({ isActive }) =>
                      clsx('relative block rounded-full px-3.5 py-2 text-[13px] font-semibold tracking-wide transition', isActive ? 'text-void' : 'text-ink/75 hover:text-white')
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <motion.span
                            layoutId="nav-pill"
                            className="absolute inset-0 rounded-full bg-gradient-to-r from-cyan to-blue shadow-[0_0_20px_rgba(0,229,255,.45)]"
                            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                          />
                        )}
                        <span className="relative">{l.label}</span>
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>

            <div className="flex items-center gap-2">
              <span className="hidden sm:block">
                <Magnetic>
                  <Link to="/book" onMouseEnter={() => prefetch('/book')} className="btn-neon !px-5 !py-3 !text-[11px]">
                    <Zap size={14} strokeWidth={2.5} /> Book a Slot
                  </Link>
                </Magnetic>
              </span>
              <button
                onClick={() => setOpen((o) => !o)}
                className="grid h-11 w-11 place-items-center rounded-xl border border-white/10 bg-white/5 text-white lg:hidden"
                aria-label={open ? 'Close menu' : 'Open menu'}
                aria-expanded={open}
              >
                {open ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </nav>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-40 overflow-hidden bg-void/95 backdrop-blur-2xl lg:hidden"
            initial={{ clipPath: 'circle(0% at 100% 0%)' }}
            animate={{ clipPath: 'circle(150% at 100% 0%)' }}
            exit={{ clipPath: 'circle(0% at 100% 0%)' }}
            transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }}
          >
            <div className="absolute inset-0 grid-bg opacity-40" />
            <div className="absolute -right-32 top-20 h-80 w-80 rounded-full bg-blue/30 blur-[100px]" />
            <LogoMark size={300} className="pointer-events-none absolute -bottom-10 -right-16 opacity-10" />
            <ul className="relative flex h-full flex-col justify-center gap-1 px-8 pt-16">
              {NAV_LINKS.map((l, i) => (
                <motion.li key={l.to} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.05, ease: [0.16, 1, 0.3, 1], duration: 0.6 }}>
                  <NavLink
                    to={l.to}
                    end={l.to === '/'}
                    className={({ isActive }) =>
                      clsx('flex items-baseline gap-4 py-2 font-display text-3xl font-black uppercase tracking-tight', isActive ? 'text-gradient' : 'text-white')
                    }
                  >
                    <span className="font-[family-name:var(--font-tech)] text-xs font-medium text-cyan">0{i + 1}</span>
                    {l.label}
                  </NavLink>
                </motion.li>
              ))}
              <motion.li initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }} className="mt-8 grid gap-3">
                <Link to="/book" className="btn-neon w-full">
                  <Zap size={16} /> Book a Slot
                </Link>
                <a href={waLink(contact.whatsapp, 'Hi SHAKTI X ARENA!')} target="_blank" rel="noopener noreferrer" className="btn-ghost w-full">
                  <WhatsAppIcon size={16} /> WhatsApp us
                </a>
              </motion.li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
