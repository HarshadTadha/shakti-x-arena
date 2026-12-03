import { AnimatePresence, motion } from 'framer-motion'
import {
  CalendarClock,
  ChevronsLeft,
  ExternalLink,
  Gamepad2,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Settings,
  Ticket,
  X,
  Layers,
  Megaphone,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import clsx from 'clsx'
import { useAuth } from '../AuthContext'
import { Logo, LogoMark } from '../../components/ui/Logo'
import { formatDate, istToday } from '../../lib/format'
import { purgeExpiredPromotionsThrottled } from '../useAdminData'

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/bookings', label: 'Bookings', icon: Ticket },
  { to: '/admin/manual-booking', label: 'Manual Booking', icon: PlusCircle },
  { to: '/admin/slots', label: 'Slots', icon: CalendarClock },
  { to: '/admin/zones', label: 'Zones', icon: Layers },
  { to: '/admin/games', label: 'Games', icon: Gamepad2 },
  { to: '/admin/popups', label: 'Popups', icon: Megaphone },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
]

export function AdminLayout() {
  const { session, signOut } = useAuth()
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('sxa-sidebar') === '1')
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()

  useEffect(() => setMobileOpen(false), [location.pathname])
  // Housekeeping: expired popups → delete their images from Storage (keeps the free plan from filling up)
  useEffect(() => {
    void purgeExpiredPromotionsThrottled().catch(() => 0)
  }, [])
  useEffect(() => {
    try {
      localStorage.setItem('sxa-sidebar', collapsed ? '1' : '0')
    } catch {
      /* ignore */
    }
  }, [collapsed])

  const current = NAV.find((n) => (n.end ? location.pathname === n.to : location.pathname.startsWith(n.to)))

  const nav = (compact: boolean) => (
    <nav className="flex flex-1 flex-col gap-1 px-3">
      {NAV.map((n) => (
        <NavLink
          key={n.to}
          to={n.to}
          end={n.end}
          title={compact ? n.label : undefined}
          className={({ isActive }) =>
            clsx(
              'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
              isActive ? 'bg-gradient-to-r from-cyan/15 to-purple/10 text-white' : 'text-mute hover:bg-white/5 hover:text-white',
              compact && 'justify-center',
            )
          }
        >
          {({ isActive }) => (
            <>
              {isActive && <motion.span layoutId="admin-nav" className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-cyan shadow-[0_0_10px_#00F0FF]" />}
              <n.icon size={18} className={isActive ? 'text-cyan' : ''} />
              {!compact && n.label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )

  return (
    <div className="min-h-screen bg-void text-ink">
      <div className="pointer-events-none fixed inset-0 grid-bg opacity-[0.15]" />
      <div className="pointer-events-none fixed -left-40 top-0 h-96 w-96 rounded-full bg-cyan/10 blur-[120px]" />
      <div className="pointer-events-none fixed -right-40 bottom-0 h-96 w-96 rounded-full bg-magenta/10 blur-[120px]" />

      {/* Desktop sidebar */}
      <aside
        className={clsx(
          'fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-white/5 bg-void-2/80 py-5 backdrop-blur-xl transition-[width] duration-300 lg:flex',
          collapsed ? 'w-[76px]' : 'w-64',
        )}
      >
        <Link to="/admin" className={clsx('mb-8 flex px-5', collapsed && 'justify-center px-0')}>
          {collapsed ? <LogoMark size={36} /> : <Logo compact />}
        </Link>
        {nav(collapsed)}
        <div className="mt-auto space-y-1 px-3">
          <a href={import.meta.env.BASE_URL} target="_blank" rel="noreferrer" className={clsx('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-mute hover:bg-white/5 hover:text-white', collapsed && 'justify-center')}>
            <ExternalLink size={18} /> {!collapsed && 'View website'}
          </a>
          <button onClick={() => setCollapsed((c) => !c)} className={clsx('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-mute hover:bg-white/5 hover:text-white', collapsed && 'justify-center')} aria-label="Toggle sidebar">
            <ChevronsLeft size={18} className={clsx('transition', collapsed && 'rotate-180')} /> {!collapsed && 'Collapse'}
          </button>
        </div>
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-void/70 backdrop-blur-sm lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobileOpen(false)} />
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-white/10 bg-void-2 py-5 lg:hidden"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            >
              <div className="mb-8 flex items-center justify-between px-5">
                <Logo compact />
                <button onClick={() => setMobileOpen(false)} className="text-mute" aria-label="Close menu">
                  <X />
                </button>
              </div>
              {nav(false)}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className={clsx('relative transition-[padding] duration-300', collapsed ? 'lg:pl-[76px]' : 'lg:pl-64')}>
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-white/5 bg-void/70 px-4 py-3 backdrop-blur-xl md:px-8">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(true)} className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 lg:hidden" aria-label="Open menu">
              <Menu size={18} />
            </button>
            <div>
              <p className="font-display text-sm font-bold uppercase tracking-[0.15em] text-white">{current?.label ?? 'Admin'}</p>
              <p className="text-[11px] text-mute">{formatDate(istToday(), { weekday: 'long', day: 'numeric', month: 'long' })}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden max-w-[200px] truncate text-xs text-mute sm:block">{session?.user.email}</span>
            <button onClick={() => void signOut()} className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs font-semibold text-mute transition hover:border-magenta/60 hover:text-magenta">
              <LogOut size={14} /> Sign out
            </button>
          </div>
        </header>
        <main className="relative mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-8">
          <AnimatePresence mode="wait">
            <motion.div key={location.pathname} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}
