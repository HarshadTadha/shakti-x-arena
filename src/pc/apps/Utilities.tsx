import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  Bluetooth,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Home,
  Info,
  Lock,
  Monitor,
  Moon,
  Palette,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Star,
  Trash2,
  Volume2,
  Wifi,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import clsx from 'clsx'
import { usePc, useWin, type Settings } from '../store'
import { AppIcon, WALLPAPERS, WallpaperView, usePcGames } from '../shared'
import { media } from '../../config/media'
import { gameImages } from '../../config/gameMedia'
import { MultiImg } from '../../components/ui/GameImage'
import { useSiteData } from '../../lib/SiteData'

/* ═════════════ Photos ═════════════ */
export function Photos({ index = 0 }: { index?: number }) {
  const games = usePcGames()
  const pics = useMemo(
    () => [
      ...media.gallery.map((p) => ({ sources: [p.src.replace(/w=\d+/, 'w=1800')], thumb: [p.src.replace(/w=\d+/, 'w=240')], name: p.alt })),
      ...games.map((g) => {
        const im = gameImages(g.name, g.image_url)
        return { sources: im.banner, thumb: im.cover, name: `${g.name} — key art` }
      }),
    ],
    [games],
  )
  const [i, setI] = useState(index)
  const [zoom, setZoom] = useState(1)
  const [rot, setRot] = useState(0)
  const [show, setShow] = useState(false)
  useEffect(() => setI(index), [index])
  useEffect(() => {
    setZoom(1)
    setRot(0)
  }, [i])
  useEffect(() => {
    if (!show) return
    const t = setInterval(() => setI((v) => (v + 1) % pics.length), 3000)
    return () => clearInterval(t)
  }, [show, pics.length])
  const p = pics[i]
  const step = (d: number) => setI((v) => (v + d + pics.length) % pics.length)

  return (
    <div className="flex h-full flex-col bg-[#0a0a0f]" tabIndex={0} onKeyDown={(e) => (e.key === 'ArrowRight' ? step(1) : e.key === 'ArrowLeft' ? step(-1) : null)}>
      <div className="flex h-10 shrink-0 items-center gap-1 border-b border-white/5 px-2 text-xs text-mute">
        <span className="mr-auto truncate px-2 text-white">{p?.name}</span>
        <Tool label="Zoom out" onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}>
          <ZoomOut size={15} />
        </Tool>
        <span className="w-10 text-center">{Math.round(zoom * 100)}%</span>
        <Tool label="Zoom in" onClick={() => setZoom((z) => Math.min(3, z + 0.25))}>
          <ZoomIn size={15} />
        </Tool>
        <Tool label="Rotate" onClick={() => setRot((r) => r + 90)}>
          <RotateCw size={15} />
        </Tool>
        <Tool label={show ? 'Stop slideshow' : 'Slideshow'} onClick={() => setShow((s) => !s)} active={show}>
          {show ? <Pause size={15} /> : <Play size={15} />}
        </Tool>
      </div>
      <div className="relative min-h-0 flex-1 overflow-hidden" onWheel={(e) => setZoom((z) => Math.min(3, Math.max(0.5, z - e.deltaY * 0.001)))}>
        <AnimatePresence mode="wait">
          <motion.div key={i} className="absolute inset-0 grid place-items-center p-4" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
            {p && (
              <motion.div drag={zoom > 1} dragMomentum={false} style={{ scale: zoom, rotate: rot }} className="max-h-full max-w-full transition-transform">
                <MultiImg sources={p.sources} alt={p.name} eager className="max-h-[calc(100%)] max-w-full rounded-md object-contain" />
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>
        <button onClick={() => step(-1)} className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80" aria-label="Previous">
          <ChevronLeft />
        </button>
        <button onClick={() => step(1)} className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80" aria-label="Next">
          <ChevronRight />
        </button>
      </div>
      <div className="flex h-20 shrink-0 gap-1.5 overflow-x-auto border-t border-white/5 p-2">
        {pics.map((x, k) => (
          <button key={k} onClick={() => setI(k)} className={clsx('relative h-full w-20 shrink-0 overflow-hidden rounded-md ring-2 transition', k === i ? 'ring-cyan' : 'ring-transparent opacity-60 hover:opacity-100')}>
            <MultiImg sources={x.thumb} alt="" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  )
}

function Tool({ children, label, onClick, active }: { children: ReactNode; label: string; onClick: () => void; active?: boolean }) {
  return (
    <button aria-label={label} title={label} onClick={onClick} className={clsx('grid h-8 w-8 place-items-center rounded-md hover:bg-white/10 hover:text-white', active && 'bg-white/10 text-cyan')}>
      {children}
    </button>
  )
}

/* ═════════════ Browser (opens pages of the real website) ═════════════ */
const BOOKMARKS = [
  { label: 'Home', path: '' },
  { label: 'Book a Slot', path: 'book' },
  { label: 'Zones', path: 'zones' },
  { label: 'Games', path: 'games' },
  { label: 'Pricing', path: 'pricing' },
  { label: 'Contact', path: 'contact' },
]

export function Browser({ winId, path = '' }: { winId: string; path?: string }) {
  const base = import.meta.env.BASE_URL
  const { socials, contact } = useSiteData()
  const [hist, setHist] = useState([path])
  const [pos, setPos] = useState(0)
  const [addr, setAddr] = useState(path)
  const [loading, setLoading] = useState(true)
  const [key, setKey] = useState(0)
  const frame = useRef<HTMLIFrameElement>(null)
  const { setProps } = useWin(winId)
  const current = hist[pos]

  // the window can be re-targeted by other apps (e.g. "Book a seat" from a game)
  useEffect(() => {
    if (path === current) return
    go(path)
  }, [path]) // eslint-disable-line react-hooks/exhaustive-deps

  const go = (p: string) => {
    const clean = p.replace(/^https?:\/\/[^/]+\/?/, '').replace(/^\/+/, '')
    const h = [...hist.slice(0, pos + 1), clean]
    setHist(h)
    setPos(h.length - 1)
    setAddr(clean)
    setLoading(true)
    setProps({ path: clean })
  }

  const syncFromFrame = () => {
    setLoading(false)
    try {
      const loc = frame.current?.contentWindow?.location
      if (loc) setAddr((loc.pathname.replace(base, '') + loc.search).replace(/^\/+/, ''))
    } catch {
      /* cross-origin */
    }
  }

  return (
    <div className="flex h-full flex-col bg-[#1b1d26]">
      <div className="flex h-11 shrink-0 items-center gap-1 px-2">
        <Tool label="Back" onClick={() => pos > 0 && (setPos(pos - 1), setAddr(hist[pos - 1]), setLoading(true))}>
          <ArrowLeft size={15} />
        </Tool>
        <Tool label="Forward" onClick={() => pos < hist.length - 1 && (setPos(pos + 1), setAddr(hist[pos + 1]), setLoading(true))}>
          <ArrowRight size={15} />
        </Tool>
        <Tool label="Reload" onClick={() => (setKey((k) => k + 1), setLoading(true))}>
          <RotateCcw size={14} className={loading ? 'animate-spin' : ''} />
        </Tool>
        <Tool label="Home" onClick={() => go('')}>
          <Home size={15} />
        </Tool>
        <form
          className="mx-1 flex h-8 flex-1 items-center gap-2 rounded-full bg-black/40 px-3 text-xs text-ink"
          onSubmit={(e) => {
            e.preventDefault()
            go(addr)
          }}
        >
          <Lock size={12} className="shrink-0 text-emerald-400" />
          <span className="shrink-0 text-mute">shaktixarena/</span>
          <input value={addr} onChange={(e) => setAddr(e.target.value)} className="min-w-0 flex-1 bg-transparent outline-none" aria-label="Address" />
          <Star size={13} className="shrink-0 text-mute" />
        </form>
        <a href={`${base}${current}`} target="_blank" rel="noopener noreferrer" className="grid h-8 w-8 place-items-center rounded-md text-ink/80 hover:bg-white/10" title="Open in a real browser tab" aria-label="Open in new tab">
          <ExternalLink size={14} />
        </a>
      </div>
      <div className="flex h-8 shrink-0 items-center gap-1 overflow-x-auto border-b border-white/5 px-2 text-[11px]">
        {BOOKMARKS.map((b) => (
          <button key={b.label} onClick={() => go(b.path)} className="flex shrink-0 items-center gap-1.5 rounded px-2 py-1 text-ink/80 hover:bg-white/10">
            <span className="h-3 w-3 rounded-sm bg-gradient-to-br from-cyan to-blue" /> {b.label}
          </button>
        ))}
        <a href={socials.instagram} target="_blank" rel="noopener noreferrer" className="shrink-0 rounded px-2 py-1 text-ink/80 hover:bg-white/10">
          Instagram ↗
        </a>
        <a href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noopener noreferrer" className="shrink-0 rounded px-2 py-1 text-ink/80 hover:bg-white/10">
          WhatsApp ↗
        </a>
      </div>
      <div className="relative min-h-0 flex-1 bg-void">
        {loading && <div className="absolute inset-x-0 top-0 z-10 h-0.5 animate-pulse bg-cyan" />}
        <iframe key={`${current}-${key}`} ref={frame} src={`${base}${current}`} title="SHAKTI Browser" className="h-full w-full border-0" onLoad={syncFromFrame} />
      </div>
    </div>
  )
}

/* ═════════════ Settings ═════════════ */
const ACCENTS = ['#00E5FF', '#2B6BFF', '#A855F7', '#22C55E', '#F59E0B', '#EF4444']

export function SettingsApp({ page: initial = 'personal' }: { page?: string }) {
  const { state, dispatch } = usePc()
  const s = state.settings
  const set = (patch: Partial<Settings>) => dispatch({ t: 'settings', patch })
  const [page, setPage] = useState(initial)
  const pages = [
    { id: 'personal', label: 'Personalisation', icon: <Palette size={16} /> },
    { id: 'display', label: 'Display', icon: <Monitor size={16} /> },
    { id: 'sound', label: 'Sound', icon: <Volume2 size={16} /> },
    { id: 'network', label: 'Network & Bluetooth', icon: <Wifi size={16} /> },
    { id: 'about', label: 'About', icon: <Info size={16} /> },
  ]
  const about = typeof navigator !== 'undefined' ? navigator : null

  return (
    <div className="flex h-full bg-[#14161f] text-ink">
      <aside className="w-14 shrink-0 border-r border-white/5 p-2 sm:w-52">
        <div className="mb-4 hidden items-center gap-3 px-2 py-2 sm:flex">
          <AppIcon app="launcher" size={36} />
          <div>
            <p className="text-sm font-semibold text-white">Gamer</p>
            <p className="text-[11px] text-mute">Local account</p>
          </div>
        </div>
        {pages.map((p) => (
          <button key={p.id} onClick={() => setPage(p.id)} className={clsx('mb-0.5 flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-xs', page === p.id ? 'bg-white/10 text-white' : 'text-ink/75 hover:bg-white/5')} title={p.label}>
            <span className={page === p.id ? 'text-cyan' : ''}>{p.icon}</span>
            <span className="hidden sm:inline">{p.label}</span>
          </button>
        ))}
      </aside>
      <div className="min-w-0 flex-1 overflow-y-auto p-5 md:p-7">
        <h2 className="text-xl font-semibold text-white">{pages.find((p) => p.id === page)?.label}</h2>

        {page === 'personal' && (
          <>
            <div className="mt-5 aspect-video max-w-md overflow-hidden rounded-xl ring-1 ring-white/10">
              <div className="relative h-full w-full">
                <WallpaperView id={s.wallpaper} />
              </div>
            </div>
            <p className="mb-2 mt-6 text-xs font-semibold text-white">Background</p>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(110px,1fr))] gap-2">
              {WALLPAPERS.map((w) => (
                <button key={w.id} onClick={() => set({ wallpaper: w.id })} className={clsx('relative aspect-video overflow-hidden rounded-lg ring-2 transition', s.wallpaper === w.id ? 'ring-cyan' : 'ring-transparent hover:ring-white/30')} title={w.label}>
                  <WallpaperView id={w.id} />
                  <span className="absolute inset-x-0 bottom-0 bg-black/60 px-1.5 py-0.5 text-left text-[10px] text-white">{w.label}</span>
                </button>
              ))}
            </div>
            <p className="mb-2 mt-6 text-xs font-semibold text-white">Accent colour</p>
            <div className="flex gap-2">
              {ACCENTS.map((c) => (
                <button key={c} onClick={() => set({ accent: c })} className={clsx('h-9 w-9 rounded-full ring-2 ring-offset-2 ring-offset-[#14161f]', s.accent === c ? 'ring-white' : 'ring-transparent')} style={{ background: c }} aria-label={`Accent ${c}`} />
              ))}
            </div>
            <Row label="Taskbar alignment">
              <select value={s.taskbarAlign} onChange={(e) => set({ taskbarAlign: e.target.value as Settings['taskbarAlign'] })} className="rounded-md border border-white/10 bg-white/5 px-2 py-1 text-xs">
                <option value="center">Centre</option>
                <option value="left">Left</option>
              </select>
            </Row>
            <Row label="Desktop icon size">
              <select value={s.iconSize} onChange={(e) => set({ iconSize: e.target.value as Settings['iconSize'] })} className="rounded-md border border-white/10 bg-white/5 px-2 py-1 text-xs">
                <option value="sm">Small</option>
                <option value="md">Medium</option>
                <option value="lg">Large</option>
              </select>
            </Row>
          </>
        )}

        {page === 'display' && (
          <>
            <Row label="Brightness">
              <input type="range" min={30} max={100} value={s.brightness} onChange={(e) => set({ brightness: +e.target.value })} className="w-48 accent-cyan" />
            </Row>
            <Row label={<span className="flex items-center gap-2"><Moon size={14} /> Night light</span>}>
              <Switch on={s.night} onChange={(v) => set({ night: v })} />
            </Row>
            <Row label="Screen resolution">
              <span className="text-xs text-mute">{typeof window !== 'undefined' ? `${window.screen.width} × ${window.screen.height}` : '—'}</span>
            </Row>
          </>
        )}

        {page === 'sound' && (
          <>
            <Row label="System volume">
              <input type="range" min={0} max={100} value={s.volume} onChange={(e) => set({ volume: +e.target.value })} className="w-48 accent-cyan" />
            </Row>
            <Row label="System sounds">
              <Switch on={s.sounds} onChange={(v) => set({ sounds: v })} />
            </Row>
            <p className="mt-4 text-xs text-mute">Trailer volume is controlled from the video player inside each game.</p>
          </>
        )}

        {page === 'network' && (
          <>
            <Row label={<span className="flex items-center gap-2"><Wifi size={14} /> Wi-Fi · SHAKTI-ARENA-5G</span>}>
              <Switch on={s.wifi} onChange={(v) => set({ wifi: v })} />
            </Row>
            <Row label={<span className="flex items-center gap-2"><Bluetooth size={14} /> Bluetooth</span>}>
              <Switch on={s.bluetooth} onChange={(v) => set({ bluetooth: v })} />
            </Row>
          </>
        )}

        {page === 'about' && (
          <div className="mt-5 max-w-lg space-y-2 text-xs">
            {[
              ['Device name', 'SHAKTI-ARENA-PC'],
              ['Edition', 'SHAKTI OS · Arena Edition (virtual)'],
              ['Your browser', about?.userAgent.match(/(Chrome|Firefox|Safari|Edg)\/[\d.]+/)?.[0] ?? '—'],
              ['Your CPU threads', String(about?.hardwareConcurrency ?? '—')],
              ['Language', about?.language ?? '—'],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 rounded-md bg-white/[0.04] px-3 py-2">
                <span className="text-mute">{k}</span>
                <span className="text-right text-white">{v}</span>
              </div>
            ))}
            <p className="pt-3 text-mute">This is a virtual PC that runs in your browser. Visit SHAKTI X ARENA in Narolgam to play on the real machines.</p>
          </div>
        )}
      </div>
    </div>
  )
}

function Row({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="mt-3 flex max-w-xl items-center justify-between gap-4 rounded-lg bg-white/[0.04] px-4 py-3 text-sm">
      <span>{label}</span>
      {children}
    </div>
  )
}

export function Switch({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button role="switch" aria-checked={on} onClick={() => onChange(!on)} className={clsx('relative h-5 w-10 rounded-full transition', on ? 'bg-cyan' : 'bg-white/20')}>
      <span className={clsx('absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all', on ? 'left-[22px]' : 'left-0.5')} />
    </button>
  )
}

/* ═════════════ Notepad ═════════════ */
export function Notepad({ winId, docId }: { winId: string; docId?: string }) {
  const { state, dispatch, notify } = usePc()
  const { setTitle, setProps } = useWin(winId)
  const doc = state.docs.find((d) => d.id === docId)
  const [text, setText] = useState(doc?.text ?? '')
  const [name, setName] = useState(doc?.name ?? 'Untitled.txt')
  const [dirty, setDirty] = useState(false)
  const [wrap, setWrap] = useState(true)
  const [size, setSize] = useState(14)
  const [menu, setMenu] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const ta = useRef<HTMLTextAreaElement>(null)
  const [cursor, setCursor] = useState({ ln: 1, col: 1 })

  useEffect(() => setTitle(`${dirty ? '*' : ''}${name} - Notepad`), [dirty, name]) // eslint-disable-line react-hooks/exhaustive-deps

  const save = (asName = name) => {
    const id = docId ?? `doc-${Date.now()}`
    const file = asName.endsWith('.txt') ? asName : `${asName}.txt`
    dispatch({ t: 'saveDoc', doc: { id, name: file, text, updated: Date.now() } })
    setName(file)
    setDirty(false)
    setSaving(false)
    if (!docId) setProps({ docId: id })
    notify('Saved', `${file} was saved to Documents and the Desktop.`)
  }

  const updateCursor = () => {
    const el = ta.current
    if (!el) return
    const before = el.value.slice(0, el.selectionStart)
    const lines = before.split('\n')
    setCursor({ ln: lines.length, col: lines[lines.length - 1].length + 1 })
  }

  const menus: Record<string, { label: string; run: () => void; kbd?: string }[]> = {
    File: [
      { label: 'New', run: () => { setText(''); setName('Untitled.txt'); setDirty(false); setProps({ docId: undefined }) } },
      { label: 'Save', kbd: 'Ctrl+S', run: () => (docId ? save() : setSaving(true)) },
      { label: 'Save as…', run: () => setSaving(true) },
    ],
    Edit: [
      { label: 'Select all', kbd: 'Ctrl+A', run: () => ta.current?.select() },
      { label: 'Insert time/date', kbd: 'F5', run: () => { setText((t) => t + new Date().toLocaleString('en-IN')); setDirty(true) } },
    ],
    View: [
      { label: `${wrap ? '✓ ' : ''}Word wrap`, run: () => setWrap((w) => !w) },
      { label: 'Zoom in', run: () => setSize((s) => Math.min(28, s + 2)) },
      { label: 'Zoom out', run: () => setSize((s) => Math.max(10, s - 2)) },
    ],
  }

  return (
    <div className="relative flex h-full flex-col bg-[#1a1c24] text-ink" onClick={() => setMenu(null)}>
      <div className="relative flex h-8 shrink-0 items-center gap-1 border-b border-white/5 px-1 text-xs">
        {Object.keys(menus).map((m) => (
          <div key={m} className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation()
                setMenu(menu === m ? null : m)
              }}
              className={clsx('rounded px-2.5 py-1 hover:bg-white/10', menu === m && 'bg-white/10')}
            >
              {m}
            </button>
            {menu === m && (
              <div className="absolute left-0 top-full z-20 mt-1 w-48 rounded-lg border border-white/10 bg-[#22252f] p-1 shadow-xl">
                {menus[m].map((it) => (
                  <button key={it.label} onClick={it.run} className="flex w-full items-center justify-between rounded px-3 py-1.5 text-left hover:bg-white/10">
                    {it.label}
                    {it.kbd && <span className="text-[10px] text-mute">{it.kbd}</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
      <textarea
        ref={ta}
        value={text}
        spellCheck={false}
        onChange={(e) => {
          setText(e.target.value)
          setDirty(true)
          updateCursor()
        }}
        onKeyUp={updateCursor}
        onClick={updateCursor}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
            e.preventDefault()
            if (docId) save()
            else setSaving(true)
          }
          if (e.key === 'F5') {
            e.preventDefault()
            setText((t) => t + new Date().toLocaleString('en-IN'))
          }
        }}
        className={clsx('min-h-0 flex-1 resize-none bg-transparent p-3 font-mono leading-relaxed text-ink outline-none', !wrap && 'whitespace-pre')}
        style={{ fontSize: size }}
        placeholder="Start typing…"
      />
      <div className="flex h-6 shrink-0 items-center justify-end gap-5 border-t border-white/5 px-3 text-[10px] text-mute">
        <span>
          Ln {cursor.ln}, Col {cursor.col}
        </span>
        <span>{text.length} characters</span>
        <span>{Math.round((size / 14) * 100)}%</span>
        <span>UTF-8</span>
      </div>
      {saving && (
        <div className="absolute inset-0 z-30 grid place-items-center bg-black/50">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              save(name)
            }}
            className="w-72 rounded-xl border border-white/10 bg-[#22252f] p-4 shadow-2xl"
          >
            <p className="text-sm font-semibold text-white">Save as</p>
            <input autoFocus value={name} onChange={(e) => setName(e.target.value)} className="mt-3 w-full rounded-md border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-cyan" />
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setSaving(false)} className="rounded-md px-3 py-1.5 text-xs text-mute hover:bg-white/10">
                Cancel
              </button>
              <button className="rounded-md bg-cyan px-4 py-1.5 text-xs font-bold text-black">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

/* ═════════════ Calculator ═════════════ */
export function CalculatorApp() {
  const [disp, setDisp] = useState('0')
  const [acc, setAcc] = useState<number | null>(null)
  const [op, setOp] = useState<string | null>(null)
  const [fresh, setFresh] = useState(true)
  const [hist, setHist] = useState('')

  const calc = (a: number, b: number, o: string) => (o === '+' ? a + b : o === '−' ? a - b : o === '×' ? a * b : b === 0 ? NaN : a / b)
  const fmt = (n: number) => (Number.isFinite(n) ? String(+n.toPrecision(12)) : 'Cannot divide by zero')

  const press = (k: string) => {
    if (/^\d$/.test(k)) {
      setDisp((d) => (fresh || d === '0' ? k : d.length < 16 ? d + k : d))
      setFresh(false)
    } else if (k === '.') {
      setDisp((d) => (fresh ? '0.' : d.includes('.') ? d : d + '.'))
      setFresh(false)
    } else if (['+', '−', '×', '÷'].includes(k)) {
      const cur = parseFloat(disp)
      const r = acc !== null && op && !fresh ? calc(acc, cur, op) : cur
      setAcc(r)
      setDisp(fmt(r))
      setOp(k)
      setHist(`${fmt(r)} ${k}`)
      setFresh(true)
    } else if (k === '=') {
      if (acc === null || !op) return
      const cur = parseFloat(disp)
      const r = calc(acc, cur, op)
      setHist(`${fmt(acc)} ${op} ${fmt(cur)} =`)
      setDisp(fmt(r))
      setAcc(null)
      setOp(null)
      setFresh(true)
    } else if (k === 'C') {
      setDisp('0')
      setAcc(null)
      setOp(null)
      setHist('')
      setFresh(true)
    } else if (k === 'CE') setDisp('0')
    else if (k === '⌫') setDisp((d) => (d.length > 1 ? d.slice(0, -1) : '0'))
    else if (k === '±') setDisp((d) => fmt(-parseFloat(d)))
    else if (k === '%') setDisp((d) => fmt(parseFloat(d) / 100))
    else if (k === '1/x') setDisp((d) => fmt(1 / parseFloat(d)))
    else if (k === 'x²') setDisp((d) => fmt(parseFloat(d) ** 2))
    else if (k === '√x') setDisp((d) => fmt(Math.sqrt(parseFloat(d))))
  }

  const keys = ['%', 'CE', 'C', '⌫', '1/x', 'x²', '√x', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '±', '0', '.', '=']
  return (
    <div
      className="flex h-full flex-col bg-[#1c1e27] p-2 text-white outline-none"
      tabIndex={0}
      onKeyDown={(e) => {
        const map: Record<string, string> = { '+': '+', '-': '−', '*': '×', '/': '÷', Enter: '=', '=': '=', Backspace: '⌫', Escape: 'C', '.': '.', '%': '%' }
        if (/^\d$/.test(e.key)) press(e.key)
        else if (map[e.key]) {
          e.preventDefault()
          press(map[e.key])
        }
      }}
    >
      <div className="px-3 pb-2 pt-4 text-right">
        <p className="h-5 truncate text-xs text-mute">{hist}</p>
        <p className="truncate text-4xl font-semibold">{disp}</p>
      </div>
      <div className="grid flex-1 grid-cols-4 gap-1">
        {keys.map((k) => (
          <button
            key={k}
            onClick={() => press(k)}
            className={clsx('rounded-md text-sm transition active:scale-95', k === '=' ? 'bg-cyan font-bold text-black hover:brightness-110' : /^\d$|^\.$|^±$/.test(k) ? 'bg-white/10 hover:bg-white/15' : 'bg-white/[0.05] hover:bg-white/10')}
          >
            {k}
          </button>
        ))}
      </div>
    </div>
  )
}

/* ═════════════ Task Manager (real FPS + memory where the browser exposes it) ═════════════ */
export function TaskManager() {
  const { state, dispatch } = usePc()
  const [fps, setFps] = useState<number[]>([])
  const [sel, setSel] = useState<string | null>(null)
  useEffect(() => {
    let raf = 0
    let frames = 0
    let last = performance.now()
    const loop = (t: number) => {
      frames++
      if (t - last >= 1000) {
        const v = Math.round((frames * 1000) / (t - last))
        setFps((a) => [...a.slice(-39), v])
        frames = 0
        last = t
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])
  const mem = (performance as unknown as { memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number } }).memory
  const max = Math.max(60, ...fps)

  return (
    <div className="flex h-full flex-col bg-[#15171f] text-xs text-ink">
      <div className="grid grid-cols-2 gap-3 border-b border-white/5 p-3">
        <div className="rounded-lg bg-white/[0.04] p-3">
          <p className="text-mute">Frame rate (real)</p>
          <p className="text-2xl font-semibold text-white">{fps[fps.length - 1] ?? '—'} FPS</p>
          <svg viewBox="0 0 200 40" className="mt-2 h-10 w-full" preserveAspectRatio="none">
            <polyline fill="none" stroke="#00E5FF" strokeWidth="2" points={fps.map((v, k) => `${(k / 39) * 200},${40 - (v / max) * 38}`).join(' ')} />
          </svg>
        </div>
        <div className="rounded-lg bg-white/[0.04] p-3">
          <p className="text-mute">Memory (this tab)</p>
          <p className="text-2xl font-semibold text-white">{mem ? `${Math.round(mem.usedJSHeapSize / 1048576)} MB` : 'n/a'}</p>
          {mem && (
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
              <div className="h-full bg-blue" style={{ width: `${(mem.usedJSHeapSize / mem.jsHeapSizeLimit) * 100}%` }} />
            </div>
          )}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <table className="w-full text-left">
          <thead className="sticky top-0 bg-[#15171f] text-mute">
            <tr>
              <th className="px-3 py-2 font-normal">App</th>
              <th className="px-3 py-2 font-normal">Status</th>
            </tr>
          </thead>
          <tbody>
            {state.windows.map((w) => (
              <tr key={w.id} onClick={() => setSel(w.id)} className={clsx('cursor-default', sel === w.id ? 'bg-cyan/10' : 'hover:bg-white/5')}>
                <td className="px-3 py-2 text-white">{w.title}</td>
                <td className="px-3 py-2 text-mute">{w.min ? 'Minimised' : state.focused === w.id ? 'Active' : 'Running'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex justify-end border-t border-white/5 p-2">
        <button disabled={!sel} onClick={() => sel && (dispatch({ t: 'close', id: sel }), setSel(null))} className="rounded-md bg-white/10 px-4 py-1.5 hover:bg-white/15 disabled:opacity-40">
          End task
        </button>
      </div>
    </div>
  )
}

/* ═════════════ Recycle Bin ═════════════ */
export function RecycleBin() {
  const { state, dispatch } = usePc()
  return (
    <div className="flex h-full flex-col bg-[#11131c] text-xs text-ink">
      <div className="flex items-center gap-2 border-b border-white/5 p-2">
        <button disabled={!state.recycle.length} onClick={() => dispatch({ t: 'emptyTrash' })} className="flex items-center gap-1.5 rounded-md px-3 py-1.5 hover:bg-white/10 disabled:opacity-40">
          <Trash2 size={14} /> Empty Recycle Bin
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {!state.recycle.length && <p className="py-16 text-center text-mute">The Recycle Bin is empty.</p>}
        {state.recycle.map((d) => (
          <div key={d.id} className="flex items-center gap-3 rounded-md px-2 py-2 hover:bg-white/5">
            <AppIcon app="notepad" size={28} />
            <span className="flex-1 text-white">{d.name}</span>
            <button onClick={() => dispatch({ t: 'restoreDoc', id: d.id })} className="rounded-md px-2 py-1 text-cyan hover:bg-cyan/10">
              Restore
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
