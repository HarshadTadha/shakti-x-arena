import { AnimatePresence, motion } from 'framer-motion'
import { Battery, BatteryCharging, Bell, Bluetooth, ChevronUp, Globe, LogOut, Moon, Power, RotateCcw, Search, Sun, Volume1, Volume2, VolumeX, Wifi, WifiOff, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import clsx from 'clsx'
import { usePc, type AppId } from './store'
import { AppIcon, GameIcon, fmtClock, fmtDate, genreOf, playSound, usePcGames } from './shared'
import { ContextMenu } from './Desktop'
import { Terminal } from 'lucide-react'

export const TASKBAR_H = 48

const PINNED: Exclude<AppId, 'game'>[] = ['launcher', 'explorer', 'browser', 'photos', 'settings']

export function Taskbar({ onPower }: { onPower: (a: 'sleep' | 'restart' | 'shutdown' | 'exit') => void }) {
  const { state, dispatch, open } = usePc()
  const s = state.settings
  const games = usePcGames()
  const [panel, setPanel] = useState<null | 'start' | 'quick' | 'calendar'>(null)
  const [query, setQuery] = useState('')
  const [now, setNow] = useState(new Date())
  const [ctx, setCtx] = useState<{ x: number; y: number } | null>(null)
  const [battery, setBattery] = useState<{ level: number; charging: boolean } | null>(null)

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 15_000)
    return () => clearInterval(t)
  }, [])

  // Real battery level when the browser exposes it
  useEffect(() => {
    const nav = navigator as Navigator & { getBattery?: () => Promise<{ level: number; charging: boolean; addEventListener: (e: string, f: () => void) => void }> }
    nav.getBattery?.().then((b) => {
      const upd = () => setBattery({ level: b.level, charging: b.charging })
      upd()
      b.addEventListener('levelchange', upd)
      b.addEventListener('chargingchange', upd)
    })
  }, [])

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPanel(null)
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  const toggle = (p: typeof panel) => {
    if (s.sounds) playSound('click', s.volume / 100)
    setPanel((cur) => (cur === p ? null : p))
  }

  // Running windows grouped for the taskbar (non-pinned apps & games get their own button)
  const running = state.windows
  const extra = running.filter((w) => !PINNED.includes(w.app as Exclude<AppId, 'game'>))

  const clickApp = (app: Exclude<AppId, 'game'>) => {
    const wins = running.filter((w) => w.app === app)
    if (!wins.length) return open(app)
    const top = [...wins].sort((a, b) => b.z - a.z)[0]
    if (state.focused === top.id && !top.min) dispatch({ t: 'min', id: top.id })
    else dispatch({ t: 'focus', id: top.id })
  }
  const clickWin = (id: string) => {
    const w = running.find((x) => x.id === id)
    if (!w) return
    if (state.focused === id && !w.min) dispatch({ t: 'min', id })
    else dispatch({ t: 'focus', id })
  }

  const VolIcon = s.volume === 0 ? VolumeX : s.volume < 50 ? Volume1 : Volume2

  return (
    <>
      {/* Backdrop to close panels */}
      {panel && <div className="absolute inset-0 z-[9990]" onPointerDown={() => setPanel(null)} />}

      <AnimatePresence>
        {panel === 'start' && (
          <StartMenu
            key="start"
            query={query}
            setQuery={setQuery}
            onClose={() => setPanel(null)}
            onPower={(a) => {
              setPanel(null)
              onPower(a)
            }}
            games={games}
          />
        )}
        {panel === 'quick' && <QuickSettings key="quick" />}
        {panel === 'calendar' && <CalendarPanel key="cal" now={now} />}
      </AnimatePresence>

      <div
        className="absolute inset-x-0 bottom-0 z-[9995] flex items-center border-t border-white/10 bg-[#0b0e18]/80 px-2 backdrop-blur-2xl"
        style={{ height: TASKBAR_H }}
        onContextMenu={(e) => {
          e.preventDefault()
          setCtx({ x: Math.min(e.clientX, window.innerWidth - 240), y: e.currentTarget.getBoundingClientRect().top - 120 })
        }}
      >
        <div className="hidden w-40 md:block" />
        <div className={clsx('flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto [scrollbar-width:none] sm:gap-1', s.taskbarAlign === 'center' ? 'justify-center' : 'justify-start')}>
          <TbButton label="Start" active={panel === 'start'} onClick={() => toggle('start')}>
            <motion.span whileTap={{ scale: 0.85 }} className="block">
              <AppIcon app="launcher" size={30} className="!rounded-lg !bg-none !shadow-none" />
            </motion.span>
          </TbButton>
          <button
            onClick={() => toggle('start')}
            className="mx-1 hidden h-9 w-48 items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 text-xs text-mute hover:bg-white/10 lg:flex"
          >
            <Search size={14} /> Search games & apps
          </button>
          {PINNED.map((app, idx) => {
            const wins = running.filter((w) => w.app === app)
            const isFocused = wins.some((w) => w.id === state.focused && !w.min)
            return (
              <TbButton key={app} label={app} active={isFocused} running={wins.length > 0} onClick={() => clickApp(app)} className={idx >= 2 && !wins.length ? 'hidden sm:grid' : undefined}>
                <AppIcon app={app} size={28} />
              </TbButton>
            )
          })}
          {extra.map((w) => {
            const g = w.app === 'game' ? games.find((x) => x.id === w.props.gameId) : null
            return (
              <TbButton key={w.id} label={w.title} active={state.focused === w.id && !w.min} running onClick={() => clickWin(w.id)}>
                {g ? <GameIcon game={g} size={28} /> : <AppIcon app={w.app as Exclude<AppId, 'game'>} size={28} />}
              </TbButton>
            )
          })}
        </div>

        {/* Tray */}
        <div className="flex shrink-0 items-center gap-0.5 text-white">
          <button className="hidden h-9 w-7 place-items-center rounded-md hover:bg-white/10 sm:grid" aria-label="Show hidden icons">
            <ChevronUp size={15} />
          </button>
          <button onClick={() => toggle('quick')} className={clsx('flex h-9 items-center gap-2 rounded-md px-2 hover:bg-white/10', panel === 'quick' && 'bg-white/10')} aria-label="Quick settings">
            {s.wifi ? <Wifi size={15} /> : <WifiOff size={15} />}
            <VolIcon size={15} />
            {battery ? (
              <span className="flex items-center gap-0.5 text-[10px]">
                {battery.charging ? <BatteryCharging size={16} /> : <Battery size={16} />}
                <span className="hidden sm:inline">{Math.round(battery.level * 100)}%</span>
              </span>
            ) : (
              <BatteryCharging size={16} />
            )}
          </button>
          <button onClick={() => toggle('calendar')} className={clsx('flex h-9 flex-col items-end justify-center rounded-md px-2 text-right text-[11px] leading-tight hover:bg-white/10', panel === 'calendar' && 'bg-white/10')} aria-label="Clock and notifications">
            <span>{fmtClock(now)}</span>
            <span className="hidden text-white/70 sm:block">{fmtDate(now)}</span>
          </button>
          <button onClick={() => toggle('calendar')} className="relative hidden h-9 w-8 place-items-center rounded-md hover:bg-white/10 sm:grid" aria-label="Notifications">
            <Bell size={14} />
            {state.notices.length > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-cyan" />}
          </button>
          <button onClick={() => dispatch({ t: 'minAll' })} className="ml-1 h-9 w-2 border-l border-white/20 hover:bg-white/10" aria-label="Show desktop" title="Show desktop" />
        </div>
      </div>

      <AnimatePresence>
        {ctx && (
          <div className="absolute inset-0 z-[9998]" onPointerDown={() => setCtx(null)}>
            <ContextMenu
              x={ctx.x}
              y={ctx.y}
              onClose={() => setCtx(null)}
              onRun={() => setCtx(null)}
              items={[
                { label: 'Task Manager', icon: <Terminal size={14} />, run: () => open('taskmgr') },
                { label: 'Show desktop', icon: <ChevronUp size={14} />, run: () => dispatch({ t: 'minAll' }) },
                { label: 'Taskbar settings', icon: <Sun size={14} />, run: () => open('settings', { props: { page: 'personal' } }) },
              ]}
            />
          </div>
        )}
      </AnimatePresence>
    </>
  )
}

function TbButton({ children, label, onClick, active, running, className }: { children: ReactNode; label: string; onClick: () => void; active?: boolean; running?: boolean; className?: string }) {
  return (
    <button onClick={onClick} title={label} aria-label={label} className={clsx('group relative grid h-10 w-10 shrink-0 place-items-center rounded-md transition hover:bg-white/10 sm:w-11', active && 'bg-white/10', className)}>
      <span className="transition group-active:scale-90">{children}</span>
      {running && <span className={clsx('absolute bottom-0.5 h-[3px] rounded-full transition-all', active ? 'w-4 bg-cyan' : 'w-1.5 bg-white/60')} />}
    </button>
  )
}

/* ───────── Start menu ───────── */
function StartMenu({
  query,
  setQuery,
  onClose,
  onPower,
  games,
}: {
  query: string
  setQuery: (q: string) => void
  onClose: () => void
  onPower: (a: 'sleep' | 'restart' | 'shutdown' | 'exit') => void
  games: ReturnType<typeof usePcGames>
}) {
  const { open, state } = usePc()
  const [power, setPower] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => input.current?.focus(), [])

  const apps: { id: Exclude<AppId, 'game'>; label: string; props?: Record<string, unknown> }[] = [
    { id: 'launcher', label: 'SHAKTIX Launcher' },
    { id: 'explorer', label: 'File Explorer' },
    { id: 'browser', label: 'Browser' },
    { id: 'photos', label: 'Photos' },
    { id: 'notepad', label: 'Notepad' },
    { id: 'calculator', label: 'Calculator' },
    { id: 'settings', label: 'Settings' },
    { id: 'taskmgr', label: 'Task Manager' },
    { id: 'recycle', label: 'Recycle Bin' },
  ]
  const q = query.trim().toLowerCase()
  const appHits = apps.filter((a) => a.label.toLowerCase().includes(q))
  const gameHits = games.filter((g) => g.name.toLowerCase().includes(q) || genreOf(g).toLowerCase().includes(q))
  const recent = useMemo(() => games.slice(0, 6), [games])

  const run = (fn: () => void) => {
    fn()
    onClose()
    setQuery('')
  }
  const launch = (g: (typeof games)[number]) => run(() => open('game', { id: `game-${g.id}`, title: g.name, props: { gameId: g.id }, max: true }))

  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 40 }}
      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
      className={clsx(
        'absolute bottom-[56px] z-[9996] flex max-h-[calc(100%-70px)] w-[min(640px,calc(100%-16px))] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#12151f]/90 text-ink shadow-[0_30px_80px_rgba(0,0,0,.7)] backdrop-blur-2xl',
        state.settings.taskbarAlign === 'center' ? 'left-1/2 -translate-x-1/2' : 'left-2',
      )}
    >
      <div className="p-5 pb-3">
        <label className="relative block">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-mute" />
          <input
            ref={input}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                if (gameHits[0] && q) launch(gameHits[0])
                else if (appHits[0]) run(() => open(appHits[0].id))
              }
            }}
            placeholder="Search for games, apps and settings"
            className="h-10 w-full rounded-full border border-white/10 bg-black/30 pl-10 pr-4 text-sm text-white outline-none focus:border-cyan"
          />
        </label>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5">
        {q ? (
          <>
            {!!gameHits.length && <p className="mb-2 mt-1 text-xs font-semibold text-white">Games</p>}
            {gameHits.map((g) => (
              <button key={g.id} onClick={() => launch(g)} className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-white/10">
                <GameIcon game={g} size={32} />
                <span className="flex-1">
                  <span className="block text-sm text-white">{g.name}</span>
                  <span className="block text-[11px] text-mute">{genreOf(g)}</span>
                </span>
              </button>
            ))}
            {!!appHits.length && <p className="mb-2 mt-4 text-xs font-semibold text-white">Apps</p>}
            {appHits.map((a) => (
              <button key={a.id} onClick={() => run(() => open(a.id))} className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-white/10">
                <AppIcon app={a.id} size={32} />
                <span className="text-sm text-white">{a.label}</span>
              </button>
            ))}
            {!gameHits.length && !appHits.length && <p className="py-10 text-center text-sm text-mute">No results for “{query}”.</p>}
          </>
        ) : (
          <>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-semibold text-white">Pinned</p>
            </div>
            <div className="grid grid-cols-3 gap-1 sm:grid-cols-6">
              {apps.map((a) => (
                <button key={a.id} onClick={() => run(() => open(a.id))} className="flex flex-col items-center gap-1.5 rounded-lg p-2 text-center hover:bg-white/10">
                  <AppIcon app={a.id} size={36} />
                  <span className="line-clamp-1 text-[11px] text-white">{a.label}</span>
                </button>
              ))}
            </div>
            <p className="mb-2 mt-5 text-xs font-semibold text-white">Games</p>
            <div className="grid grid-cols-2 gap-1 pb-4 sm:grid-cols-3">
              {recent.map((g) => (
                <button key={g.id} onClick={() => launch(g)} className="flex items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-white/10">
                  <GameIcon game={g} size={34} />
                  <span className="min-w-0">
                    <span className="block truncate text-xs text-white">{g.name}</span>
                    <span className="block truncate text-[10px] text-mute">{genreOf(g)}</span>
                  </span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="relative flex items-center justify-between border-t border-white/10 bg-black/30 px-5 py-3">
        <div className="flex items-center gap-3">
          <AppIcon app="launcher" size={32} className="!rounded-full" />
          <span className="text-sm text-white">Gamer</span>
        </div>
        <div className="relative">
          <button onClick={() => setPower((p) => !p)} className="grid h-9 w-9 place-items-center rounded-lg hover:bg-white/10" aria-label="Power">
            <Power size={17} />
          </button>
          <AnimatePresence>
            {power && (
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute bottom-11 right-0 w-48 rounded-lg border border-white/10 bg-[#1d2030] p-1 text-sm shadow-2xl">
                {[
                  { k: 'sleep' as const, label: 'Lock / Sleep', icon: <Moon size={15} /> },
                  { k: 'restart' as const, label: 'Restart', icon: <RotateCcw size={15} /> },
                  { k: 'shutdown' as const, label: 'Shut down', icon: <Power size={15} /> },
                  { k: 'exit' as const, label: 'Exit to website', icon: <LogOut size={15} /> },
                ].map((p) => (
                  <button key={p.k} onClick={() => onPower(p.k)} className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left hover:bg-white/10">
                    {p.icon} {p.label}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  )
}

/* ───────── Quick settings ───────── */
function QuickSettings() {
  const { state, dispatch } = usePc()
  const s = state.settings
  const set = (patch: Partial<typeof s>) => dispatch({ t: 'settings', patch })
  const tiles = [
    { label: s.wifi ? 'SHAKTI-5G' : 'Wi-Fi off', on: s.wifi, icon: s.wifi ? <Wifi size={16} /> : <WifiOff size={16} />, run: () => set({ wifi: !s.wifi }) },
    { label: 'Bluetooth', on: s.bluetooth, icon: <Bluetooth size={16} />, run: () => set({ bluetooth: !s.bluetooth }) },
    { label: 'Night light', on: s.night, icon: <Moon size={16} />, run: () => set({ night: !s.night }) },
    { label: 'Sounds', on: s.sounds, icon: <Volume2 size={16} />, run: () => set({ sounds: !s.sounds }) },
  ]
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 30 }}
      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
      className="absolute bottom-[56px] right-2 z-[9996] w-[min(340px,calc(100%-16px))] rounded-2xl border border-white/10 bg-[#12151f]/90 p-4 text-ink shadow-2xl backdrop-blur-2xl"
    >
      <div className="grid grid-cols-2 gap-2">
        {tiles.map((t) => (
          <button key={t.label} onClick={t.run} className={clsx('flex items-center gap-2 rounded-lg px-3 py-3 text-left text-xs transition', t.on ? 'bg-cyan text-black' : 'bg-white/[0.07] text-white hover:bg-white/10')}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>
      <label className="mt-5 flex items-center gap-3">
        <Sun size={16} className="shrink-0" />
        <input type="range" min={30} max={100} value={s.brightness} onChange={(e) => set({ brightness: +e.target.value })} className="w-full accent-cyan" aria-label="Brightness" />
      </label>
      <label className="mt-4 flex items-center gap-3">
        <Volume2 size={16} className="shrink-0" />
        <input type="range" min={0} max={100} value={s.volume} onChange={(e) => set({ volume: +e.target.value })} className="w-full accent-cyan" aria-label="Volume" />
      </label>
      <p className="mt-4 flex items-center gap-2 text-[11px] text-mute">
        <Globe size={12} /> Connected to the SHAKTI X ARENA network
      </p>
    </motion.div>
  )
}

/* ───────── Calendar + notification centre ───────── */
function CalendarPanel({ now }: { now: Date }) {
  const { state, dispatch } = usePc()
  const [month, setMonth] = useState(new Date(now.getFullYear(), now.getMonth(), 1))
  const days = useMemo(() => {
    const first = (month.getDay() + 6) % 7
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
    return [...Array(first).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)]
  }, [month])
  const isToday = (d: number) => d === now.getDate() && month.getMonth() === now.getMonth() && month.getFullYear() === now.getFullYear()
  return (
    <motion.div
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 40 }}
      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
      className="absolute bottom-[56px] right-2 z-[9996] flex max-h-[calc(100%-70px)] w-[min(340px,calc(100%-16px))] flex-col gap-2 text-ink"
    >
      <div className="min-h-0 flex-1 overflow-y-auto rounded-2xl border border-white/10 bg-[#12151f]/90 p-4 shadow-2xl backdrop-blur-2xl">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-semibold text-white">Notifications</p>
          {state.notices.length > 0 && (
            <button onClick={() => dispatch({ t: 'clearNotices' })} className="text-[11px] text-mute hover:text-white">
              Clear all
            </button>
          )}
        </div>
        {!state.notices.length && <p className="py-4 text-center text-xs text-mute">No new notifications</p>}
        {state.notices.map((n) => (
          <div key={n.id} className="mb-2 rounded-lg bg-white/[0.06] p-3">
            <p className="text-xs font-semibold text-white">{n.title}</p>
            <p className="mt-0.5 text-[11px] text-mute">{n.body}</p>
          </div>
        ))}
      </div>
      <div className="rounded-2xl border border-white/10 bg-[#12151f]/90 p-4 shadow-2xl backdrop-blur-2xl">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-white">{now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        </div>
        <div className="mt-3 flex items-center justify-between text-xs">
          <span className="text-white">{month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</span>
          <span className="flex gap-1">
            <button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} className="grid h-7 w-7 place-items-center rounded-md hover:bg-white/10" aria-label="Previous month">
              ‹
            </button>
            <button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} className="grid h-7 w-7 place-items-center rounded-md hover:bg-white/10" aria-label="Next month">
              ›
            </button>
          </span>
        </div>
        <div className="mt-2 grid grid-cols-7 gap-1 text-center text-[11px]">
          {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
            <span key={d} className="py-1 text-mute">
              {d}
            </span>
          ))}
          {days.map((d, i) => (
            <span key={i} className={clsx('grid h-8 place-items-center rounded-full', d && isToday(d) ? 'bg-cyan font-bold text-black' : d ? 'text-white hover:bg-white/10' : '')}>
              {d ?? ''}
            </span>
          ))}
        </div>
      </div>
    </motion.div>
  )
}

/* ───────── Toast stack ───────── */
export function Toasts() {
  const { state, dispatch } = usePc()
  useEffect(() => {
    const timers = state.toasts.map((t) => setTimeout(() => dispatch({ t: 'dismissToast', id: t.id }), 4500))
    return () => timers.forEach(clearTimeout)
  }, [state.toasts, dispatch])
  return (
    <div className="pointer-events-none absolute bottom-[60px] right-3 z-[9997] flex w-80 max-w-[calc(100%-24px)] flex-col gap-2">
      <AnimatePresence>
        {state.toasts.map((t) => (
          <motion.div key={t.id} initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 60 }} className="pointer-events-auto flex gap-3 rounded-xl border border-white/10 bg-[#161a27]/95 p-3 shadow-2xl backdrop-blur-xl">
            <AppIcon app="launcher" size={28} />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white">{t.title}</p>
              <p className="mt-0.5 text-[11px] text-mute">{t.body}</p>
            </div>
            <button onClick={() => dispatch({ t: 'dismissToast', id: t.id })} className="self-start text-mute hover:text-white" aria-label="Dismiss">
              <X size={14} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
