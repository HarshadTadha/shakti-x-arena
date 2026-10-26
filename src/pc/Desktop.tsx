import { AnimatePresence, motion } from 'framer-motion'
import { ChevronRight, FilePlus, Gamepad2, LayoutGrid, Monitor, Palette, RefreshCw, SortAsc, Terminal } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import clsx from 'clsx'
import { usePc } from './store'
import { AppIcon, GameIcon, WallpaperView, playSound, usePcGames } from './shared'

interface Icon {
  id: string
  label: string
  icon: ReactNode
  open: () => void
  deletable?: boolean
}

/** Desktop: wallpaper, icon grid (select / rubber-band / double-click), right-click menu. */
export function Desktop() {
  const { state, open, dispatch, area } = usePc()
  const games = usePcGames()
  const [sel, setSel] = useState<Set<string>>(new Set())
  const [band, setBand] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null)
  const [menu, setMenu] = useState<{ x: number; y: number; target?: string } | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [sortAZ, setSortAZ] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const iconRefs = useRef(new Map<string, HTMLElement>())
  const s = state.settings
  const size = s.iconSize === 'sm' ? 36 : s.iconSize === 'lg' ? 56 : 44
  const cell = { w: size + 52, h: size + 46 }
  const touch = typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches

  const launchGame = (gid: string, name: string) => open('game', { id: `game-${gid}`, title: name, props: { gameId: gid }, max: true })

  const icons: Icon[] = useMemo(() => {
    const list: Icon[] = [
      { id: 'thispc', label: 'This PC', icon: <AppIcon app="thispc" size={size} />, open: () => open('explorer', { props: { start: 'This PC' } }) },
      { id: 'launcher', label: 'SHAKTIX Launcher', icon: <AppIcon app="launcher" size={size} />, open: () => open('launcher') },
      { id: 'recycle', label: 'Recycle Bin', icon: <AppIcon app="recycle" size={size} />, open: () => open('recycle') },
      { id: 'browser', label: 'Book a Slot', icon: <AppIcon app="browser" size={size} />, open: () => open('browser', { props: { path: 'book' } }) },
      ...games.map((g) => ({ id: `g-${g.id}`, label: g.name, icon: <GameIcon game={g} size={size} />, open: () => launchGame(g.id, g.name) })),
      { id: 'photos', label: 'Photos', icon: <AppIcon app="photos" size={size} />, open: () => open('photos') },
      { id: 'settings', label: 'Settings', icon: <AppIcon app="settings" size={size} />, open: () => open('settings') },
      ...state.docs.map((d) => ({
        id: `doc-${d.id}`,
        label: d.name,
        icon: <AppIcon app="notepad" size={size} />,
        open: () => open('notepad', { id: `notepad-${d.id}`, title: `${d.name} - Notepad`, props: { docId: d.id } }),
        deletable: true,
      })),
    ]
    return sortAZ ? [...list.slice(0, 3), ...list.slice(3).sort((a, b) => a.label.localeCompare(b.label))] : list
  }, [games, state.docs, size, sortAZ]) // eslint-disable-line react-hooks/exhaustive-deps

  const rows = Math.max(1, Math.floor((area.h - 16) / cell.h))
  const pos = (i: number) => ({ left: 8 + Math.floor(i / rows) * cell.w, top: 8 + (i % rows) * cell.h })

  // Keyboard: Enter opens, Delete trashes text files, Ctrl+A selects all
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (state.focused || (e.target as HTMLElement).closest('input,textarea')) return
      if (e.key === 'Enter') icons.filter((i) => sel.has(i.id)).forEach((i) => i.open())
      if (e.key === 'Delete')
        icons.filter((i) => sel.has(i.id) && i.deletable).forEach((i) => dispatch({ t: 'trashDoc', id: i.id.replace(/^doc-/, '') }))
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
        e.preventDefault()
        setSel(new Set(icons.map((i) => i.id)))
      }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [icons, sel, state.focused, dispatch])

  const startBand = (e: React.PointerEvent) => {
    if (e.button !== 0 || e.target !== e.currentTarget) return
    setMenu(null)
    setSel(new Set())
    dispatch({ t: 'blur' })
    const r = root.current!.getBoundingClientRect()
    setBand({ x0: e.clientX - r.left, y0: e.clientY - r.top, x1: e.clientX - r.left, y1: e.clientY - r.top })
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  const moveBand = (e: React.PointerEvent) => {
    if (!band) return
    const r = root.current!.getBoundingClientRect()
    const nb = { ...band, x1: e.clientX - r.left, y1: e.clientY - r.top }
    setBand(nb)
    const L = Math.min(nb.x0, nb.x1)
    const R = Math.max(nb.x0, nb.x1)
    const T = Math.min(nb.y0, nb.y1)
    const B = Math.max(nb.y0, nb.y1)
    const hit = new Set<string>()
    iconRefs.current.forEach((el, id) => {
      const b = el.getBoundingClientRect()
      const x = b.left - r.left
      const y = b.top - r.top
      if (x < R && x + b.width > L && y < B && y + b.height > T) hit.add(id)
    })
    setSel(hit)
  }

  const ctxItems: { label: string; icon: ReactNode; run: () => void; sub?: { label: string; run: () => void; on?: boolean }[] }[] = menu?.target
    ? [
        { label: 'Open', icon: <ChevronRight size={14} />, run: () => icons.find((i) => i.id === menu.target)?.open() },
        ...(icons.find((i) => i.id === menu.target)?.deletable
          ? [{ label: 'Delete', icon: <FilePlus size={14} />, run: () => dispatch({ t: 'trashDoc', id: menu.target!.replace(/^doc-/, '') }) }]
          : []),
      ]
    : [
        {
          label: 'View',
          icon: <LayoutGrid size={14} />,
          run: () => {},
          sub: (['lg', 'md', 'sm'] as const).map((k) => ({ label: `${k === 'lg' ? 'Large' : k === 'md' ? 'Medium' : 'Small'} icons`, on: s.iconSize === k, run: () => dispatch({ t: 'settings', patch: { iconSize: k } }) })),
        },
        { label: sortAZ ? 'Default order' : 'Sort by name', icon: <SortAsc size={14} />, run: () => setSortAZ((v) => !v) },
        {
          label: 'Refresh',
          icon: <RefreshCw size={14} />,
          run: () => {
            setRefreshing(true)
            setTimeout(() => setRefreshing(false), 350)
          },
        },
        {
          label: 'New text document',
          icon: <FilePlus size={14} />,
          run: () => {
            const id = `doc-${Date.now()}`
            dispatch({ t: 'saveDoc', doc: { id, name: `New Text Document ${state.docs.length + 1}.txt`, text: '', updated: Date.now() } })
            open('notepad', { id: `notepad-${id}`, props: { docId: id } })
          },
        },
        { label: 'Open SHAKTIX Launcher', icon: <Gamepad2 size={14} />, run: () => open('launcher') },
        { label: 'Task Manager', icon: <Terminal size={14} />, run: () => open('taskmgr') },
        { label: 'Display settings', icon: <Monitor size={14} />, run: () => open('settings', { props: { page: 'display' } }) },
        { label: 'Personalise', icon: <Palette size={14} />, run: () => open('settings', { props: { page: 'personal' } }) },
      ]

  return (
    <div
      ref={root}
      className="absolute inset-0 overflow-hidden"
      onPointerDown={startBand}
      onPointerMove={moveBand}
      onPointerUp={() => setBand(null)}
      onContextMenu={(e) => {
        e.preventDefault()
        const r = root.current!.getBoundingClientRect()
        setMenu({ x: Math.min(e.clientX - r.left, area.w - 230), y: Math.min(e.clientY - r.top, area.h - 320) })
      }}
    >
      <WallpaperView id={s.wallpaper} className="pointer-events-none" />

      <div className={clsx('pointer-events-none absolute inset-0 transition-opacity duration-150', refreshing && 'opacity-0')}>
        {icons.map((ic, i) => (
          <button
            key={ic.id}
            ref={(el) => {
              if (el) iconRefs.current.set(ic.id, el)
              else iconRefs.current.delete(ic.id)
            }}
            className={clsx(
              'pointer-events-auto absolute flex flex-col items-center gap-1 rounded-md border p-1.5 text-center outline-none transition-colors',
              sel.has(ic.id) ? 'border-white/30 bg-white/15' : 'border-transparent hover:bg-white/10',
            )}
            style={{ ...pos(i), width: cell.w - 6 }}
            onPointerDown={(e) => {
              e.stopPropagation()
              setMenu(null)
              if (e.ctrlKey || e.metaKey) {
                setSel((p) => {
                  const n = new Set(p)
                  if (n.has(ic.id)) n.delete(ic.id)
                  else n.add(ic.id)
                  return n
                })
              } else setSel(new Set([ic.id]))
            }}
            onPointerUp={(e) => {
              if (e.pointerType === 'touch' || touch) {
                if (state.settings.sounds) playSound('open', s.volume / 100)
                ic.open()
              }
            }}
            onDoubleClick={() => {
              if (state.settings.sounds) playSound('open', s.volume / 100)
              ic.open()
            }}
            onContextMenu={(e) => {
              e.preventDefault()
              e.stopPropagation()
              const r = root.current!.getBoundingClientRect()
              setSel(new Set([ic.id]))
              setMenu({ x: e.clientX - r.left, y: e.clientY - r.top, target: ic.id })
            }}
          >
            <span className="drop-shadow-[0_2px_6px_rgba(0,0,0,.6)]">{ic.icon}</span>
            <span className={clsx('line-clamp-2 text-[11px] leading-tight text-white [text-shadow:0_1px_3px_rgba(0,0,0,.95)]', sel.has(ic.id) && 'line-clamp-none')}>{ic.label}</span>
          </button>
        ))}
      </div>

      {band && (
        <div
          className="pointer-events-none absolute border border-cyan/70 bg-cyan/15"
          style={{ left: Math.min(band.x0, band.x1), top: Math.min(band.y0, band.y1), width: Math.abs(band.x1 - band.x0), height: Math.abs(band.y1 - band.y0) }}
        />
      )}

      <AnimatePresence>
        {menu && (
          <ContextMenu
            x={menu.x}
            y={menu.y}
            items={ctxItems}
            onClose={() => setMenu(null)}
            onRun={() => setMenu(null)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

export function ContextMenu({
  x,
  y,
  items,
  onClose,
  onRun,
}: {
  x: number
  y: number
  items: { label: string; icon: ReactNode; run: () => void; sub?: { label: string; run: () => void; on?: boolean }[] }[]
  onClose: () => void
  onRun: () => void
}) {
  const [sub, setSub] = useState<number | null>(null)
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: -4 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.12 }}
      className="absolute z-[9999] w-56 rounded-lg border border-white/10 bg-[#1d2030]/95 p-1 text-xs text-ink shadow-2xl backdrop-blur-xl"
      style={{ left: x, top: y }}
      onPointerDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
    >
      {items.map((it, k) => (
        <div key={it.label} className="relative" onMouseEnter={() => setSub(it.sub ? k : null)}>
          <button
            onClick={() => {
              if (it.sub) return setSub(k)
              it.run()
              onRun()
            }}
            className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left hover:bg-white/10"
          >
            <span className="text-mute">{it.icon}</span>
            <span className="flex-1">{it.label}</span>
            {it.sub && <ChevronRight size={12} className="text-mute" />}
          </button>
          {it.sub && sub === k && (
            <div className="absolute left-full top-0 ml-1 w-44 rounded-lg border border-white/10 bg-[#1d2030]/95 p-1 shadow-2xl backdrop-blur-xl">
              {it.sub.map((s) => (
                <button
                  key={s.label}
                  onClick={() => {
                    s.run()
                    onRun()
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left hover:bg-white/10"
                >
                  <span className="w-3 text-cyan">{s.on ? '•' : ''}</span>
                  {s.label}
                </button>
              ))}
            </div>
          )}
        </div>
      ))}
    </motion.div>
  )
}
