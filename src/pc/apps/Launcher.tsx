import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ChevronLeft, ChevronRight, Clock, Download, Home, Library, MapPin, Play, Search, ShoppingBag, Star, Users, Zap } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import clsx from 'clsx'
import { usePc } from '../store'
import { genreOf, usePcGames, type PcGame } from '../shared'
import { GameBanner, GameCover, GameLogo } from '../../components/ui/GameImage'
import { gameMedia } from '../../config/gameMedia'
import { formatINR } from '../../lib/format'
import { zoneMeta } from '../../lib/zoneMeta'
import { ZoneIcon } from '../../components/ui/Icons'
import { useSiteData } from '../../lib/SiteData'
import { gameRate, zonePrice, zonePriceLabel } from '../../lib/pricing'

type View = { page: 'home' } | { page: 'library' } | { page: 'zones' } | { page: 'game'; id: string }

export function Launcher({ initialGame }: { initialGame?: string }) {
  const games = usePcGames()
  const [view, setView] = useState<View>(initialGame ? { page: 'game', id: initialGame } : { page: 'home' })
  const [history, setHistory] = useState<View[]>([])
  const [q, setQ] = useState('')
  const { open } = usePc()

  const go = (v: View) => {
    setHistory((h) => [...h, view])
    setView(v)
  }
  const back = () => {
    setHistory((h) => {
      const prev = h[h.length - 1]
      if (prev) setView(prev)
      return h.slice(0, -1)
    })
  }

  const play = (g: PcGame) => open('game', { id: `game-${g.id}`, title: g.name, props: { gameId: g.id }, max: true })

  const nav = [
    { id: 'home', label: 'Home', icon: <Home size={18} /> },
    { id: 'library', label: 'Library', icon: <Library size={18} /> },
    { id: 'zones', label: 'Arena zones', icon: <MapPin size={18} /> },
  ] as const

  return (
    <div className="flex h-full bg-[#090b12] text-ink">
      {/* Sidebar */}
      <aside className="hidden w-52 shrink-0 flex-col border-r border-white/5 bg-black/30 p-3 md:flex">
        <div className="mb-5 flex items-center gap-2 px-2 pt-1">
          <span className="font-display text-sm font-black tracking-wider text-white">
            SHAKTIX <span className="text-cyan">LAUNCHER</span>
          </span>
        </div>
        {nav.map((n) => (
          <button
            key={n.id}
            onClick={() => go({ page: n.id })}
            className={clsx('mb-1 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition', view.page === n.id ? 'bg-cyan/15 text-white' : 'text-mute hover:bg-white/5 hover:text-white')}
          >
            {n.icon} {n.label}
          </button>
        ))}
        <p className="mb-2 mt-6 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-mute">Installed · {games.length}</p>
        <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto pr-1">
          {games.map((g) => (
            <button
              key={g.id}
              onClick={() => go({ page: 'game', id: g.id })}
              onDoubleClick={() => play(g)}
              className={clsx('flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-xs transition', view.page === 'game' && view.id === g.id ? 'bg-white/10 text-white' : 'text-ink/75 hover:bg-white/5')}
            >
              <span className="relative h-7 w-7 shrink-0 overflow-hidden rounded-md">
                <GameCover name={g.name} uploaded={g.image_url} small className="absolute inset-0" />
              </span>
              <span className="truncate">{g.name}</span>
            </button>
          ))}
        </div>
      </aside>

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-12 shrink-0 items-center gap-3 border-b border-white/5 px-4">
          <button onClick={back} disabled={!history.length} className="grid h-8 w-8 place-items-center rounded-lg text-mute hover:bg-white/5 hover:text-white disabled:opacity-30" aria-label="Back">
            <ArrowLeft size={16} />
          </button>
          <div className="flex gap-1 md:hidden">
            {nav.map((n) => (
              <button key={n.id} onClick={() => go({ page: n.id })} className={clsx('rounded-lg px-2.5 py-1.5 text-xs', view.page === n.id ? 'bg-cyan/15 text-white' : 'text-mute')}>
                {n.label}
              </button>
            ))}
          </div>
          <label className="relative ml-auto w-full max-w-xs">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
            <input
              value={q}
              onChange={(e) => {
                setQ(e.target.value)
                if (e.target.value && view.page !== 'library') setView({ page: 'library' })
              }}
              placeholder="Search library"
              className="h-8 w-full rounded-full border border-white/10 bg-white/5 pl-9 pr-3 text-xs text-white outline-none focus:border-cyan"
            />
          </label>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div key={view.page + ('id' in view ? view.id : '')} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.25 }}>
              {view.page === 'home' && <HomeView games={games} onOpen={(g) => go({ page: 'game', id: g.id })} onPlay={play} />}
              {view.page === 'library' && <LibraryView games={games} q={q} onOpen={(g) => go({ page: 'game', id: g.id })} onPlay={play} />}
              {view.page === 'zones' && <ZonesView onOpen={(g) => go({ page: 'game', id: g.id })} games={games} />}
              {view.page === 'game' && <GameView game={games.find((g) => g.id === view.id)} onPlay={play} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}

/* ───────── Home: hero slider + rows ───────── */
function HomeView({ games, onOpen, onPlay }: { games: PcGame[]; onOpen: (g: PcGame) => void; onPlay: (g: PcGame) => void }) {
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const featured = games.slice(0, 8)
  useEffect(() => {
    if (paused || featured.length < 2) return
    const t = setTimeout(() => setI((v) => (v + 1) % featured.length), 6000)
    return () => clearTimeout(t)
  }, [i, paused, featured.length])
  const g = featured[i]

  const rows = useMemo(() => {
    const by = (re: RegExp) => games.filter((x) => re.test(genreOf(x)))
    return [
      { title: 'Racing & driving', items: by(/racing|driving/i) },
      { title: 'Shooters', items: by(/shoot|battle/i) },
      { title: 'Fighting & sports', items: by(/fight|wrestl|football/i) },
      { title: 'Story & open world', items: by(/adventure|open|sandbox/i) },
    ].filter((r) => r.items.length)
  }, [games])

  if (!g) return null
  return (
    <div className="p-4 md:p-6">
      <div className="relative aspect-[16/9] overflow-hidden rounded-2xl md:aspect-[21/8]" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
        <AnimatePresence initial={false}>
          <motion.div
            key={g.id}
            className="absolute inset-0"
            initial={{ opacity: 0, scale: 1.06 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            onDragEnd={(_, info) => {
              if (info.offset.x < -60) setI((v) => (v + 1) % featured.length)
              if (info.offset.x > 60) setI((v) => (v - 1 + featured.length) % featured.length)
            }}
          >
            <GameBanner name={g.name} uploaded={g.image_url} eager hero className="absolute inset-0" />
          </motion.div>
        </AnimatePresence>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/90 via-black/40 to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent" />
        <div className="absolute bottom-0 left-0 max-w-sm p-5 md:p-8">
          <div className="flex h-14 items-end md:h-20">
            <GameLogo name={g.name} className="max-h-14 max-w-[240px] md:max-h-20" textClassName="text-2xl md:text-4xl" />
          </div>
          <p className="mt-2 text-[11px] uppercase tracking-[0.2em] text-mute">{genreOf(g)}</p>
          <div className="mt-4 flex gap-2">
            <button onClick={() => onPlay(g)} className="flex items-center gap-2 rounded-lg bg-cyan px-5 py-2.5 text-sm font-bold text-black transition hover:brightness-110">
              <Play size={16} className="fill-current" /> Play
            </button>
            <button onClick={() => onOpen(g)} className="rounded-lg border border-white/20 bg-black/40 px-4 py-2.5 text-sm text-white backdrop-blur hover:border-white/50">
              Details
            </button>
          </div>
        </div>
        <div className="absolute bottom-4 right-4 flex items-center gap-1.5">
          <button onClick={() => setI((v) => (v - 1 + featured.length) % featured.length)} className="grid h-8 w-8 place-items-center rounded-full bg-black/50 text-white backdrop-blur hover:bg-black/70" aria-label="Previous">
            <ChevronLeft size={16} />
          </button>
          {featured.map((_, k) => (
            <button key={k} onClick={() => setI(k)} className={clsx('h-1.5 rounded-full transition-all', k === i ? 'w-6 bg-cyan' : 'w-1.5 bg-white/40')} aria-label={`Slide ${k + 1}`} />
          ))}
          <button onClick={() => setI((v) => (v + 1) % featured.length)} className="grid h-8 w-8 place-items-center rounded-full bg-black/50 text-white backdrop-blur hover:bg-black/70" aria-label="Next">
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {rows.map((r) => (
        <Row key={r.title} title={r.title} items={r.items} onOpen={onOpen} onPlay={onPlay} />
      ))}
      <Row title="All games" items={games} onOpen={onOpen} onPlay={onPlay} />
    </div>
  )
}

function Row({ title, items, onOpen, onPlay }: { title: string; items: PcGame[]; onOpen: (g: PcGame) => void; onPlay: (g: PcGame) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const scroll = (d: number) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.8, behavior: 'smooth' })
  // drag-to-scroll with the mouse
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null)
  return (
    <section className="mt-7">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-bold text-white">{title}</h3>
        <div className="flex gap-1">
          <button onClick={() => scroll(-1)} className="grid h-7 w-7 place-items-center rounded-md text-mute hover:bg-white/10 hover:text-white" aria-label="Scroll left">
            <ChevronLeft size={16} />
          </button>
          <button onClick={() => scroll(1)} className="grid h-7 w-7 place-items-center rounded-md text-mute hover:bg-white/10 hover:text-white" aria-label="Scroll right">
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
      <div
        ref={ref}
        className="flex cursor-grab gap-3 overflow-x-auto pb-2 [scrollbar-width:thin] active:cursor-grabbing"
        onPointerDown={(e) => {
          if (e.pointerType !== 'mouse') return
          drag.current = { x: e.clientX, left: ref.current!.scrollLeft, moved: false }
        }}
        onPointerMove={(e) => {
          const d = drag.current
          if (!d) return
          const dx = e.clientX - d.x
          if (Math.abs(dx) > 4) d.moved = true
          ref.current!.scrollLeft = d.left - dx
        }}
        onPointerUp={() => setTimeout(() => (drag.current = null), 0)}
        onPointerLeave={() => (drag.current = null)}
        onClickCapture={(e) => {
          if (drag.current?.moved) {
            e.stopPropagation()
            e.preventDefault()
          }
        }}
      >
        {items.map((g) => (
          <motion.button
            key={g.id}
            whileHover={{ y: -6 }}
            onClick={() => onOpen(g)}
            onDoubleClick={() => onPlay(g)}
            className="group relative w-32 shrink-0 text-left md:w-36"
          >
            <span className="relative block aspect-[3/4] overflow-hidden rounded-xl ring-1 ring-white/10 transition group-hover:ring-2 group-hover:ring-cyan">
              <GameCover name={g.name} uploaded={g.image_url} className="absolute inset-0 transition-transform duration-500 group-hover:scale-105" />
              <span className="absolute inset-0 grid place-items-center bg-black/40 opacity-0 transition group-hover:opacity-100">
                <span
                  role="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.stopPropagation()
                    onPlay(g)
                  }}
                  className="grid h-11 w-11 place-items-center rounded-full bg-cyan text-black shadow-[0_0_20px_rgba(0,229,255,.6)]"
                >
                  <Play size={18} className="fill-current" />
                </span>
              </span>
            </span>
            <span className="mt-2 block truncate text-xs font-semibold text-white">{g.name}</span>
            <span className="block truncate text-[10px] text-mute">{genreOf(g)}</span>
          </motion.button>
        ))}
      </div>
    </section>
  )
}

/* ───────── Library grid ───────── */
function LibraryView({ games, q, onOpen, onPlay }: { games: PcGame[]; q: string; onOpen: (g: PcGame) => void; onPlay: (g: PcGame) => void }) {
  const { zones } = useSiteData()
  const [zone, setZone] = useState('all')
  const [sort, setSort] = useState<'az' | 'za'>('az')
  const list = games
    .filter((g) => (zone === 'all' || g.zone_id === zone) && g.name.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (sort === 'az' ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name)))
  return (
    <div className="p-4 md:p-6">
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-lg font-bold text-white">Library</h2>
        <select value={zone} onChange={(e) => setZone(e.target.value)} className="h-8 rounded-lg border border-white/10 bg-white/5 px-2 text-xs text-white">
          <option value="all">All zones</option>
          {zones.map((z) => (
            <option key={z.id} value={z.id}>
              {z.name}
            </option>
          ))}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value as 'az' | 'za')} className="h-8 rounded-lg border border-white/10 bg-white/5 px-2 text-xs text-white">
          <option value="az">A → Z</option>
          <option value="za">Z → A</option>
        </select>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-4">
        {list.map((g, k) => (
          <motion.button
            key={g.id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: k * 0.03 }}
            whileHover={{ y: -6, rotateX: 6 }}
            style={{ transformPerspective: 600 }}
            onClick={() => onOpen(g)}
            onDoubleClick={() => onPlay(g)}
            className="group text-left"
          >
            <span className="relative block aspect-[3/4] overflow-hidden rounded-xl ring-1 ring-white/10 transition group-hover:shadow-[0_14px_30px_-10px_rgba(0,229,255,.5)] group-hover:ring-cyan">
              <GameCover name={g.name} uploaded={g.image_url} className="absolute inset-0" />
            </span>
            <span className="mt-2 block truncate text-xs font-semibold text-white">{g.name}</span>
            <span className="block text-[10px] text-cyan">Installed</span>
          </motion.button>
        ))}
      </div>
      {!list.length && <p className="py-20 text-center text-sm text-mute">No games match “{q}”.</p>}
    </div>
  )
}

/* ───────── Zones ───────── */
function ZonesView({ games, onOpen }: { games: PcGame[]; onOpen: (g: PcGame) => void }) {
  const { zones, games: allGames } = useSiteData()
  const { open } = usePc()
  return (
    <div className="space-y-6 p-4 md:p-6">
      {zones.map((z) => {
        const m = zoneMeta(z)
        const list = games.filter((g) => g.zone_id === z.id)
        return (
          <section key={z.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl" style={{ background: `${m.accent}22`, color: m.accent }}>
                <ZoneIcon kind={m.kind} size={20} />
              </span>
              <div className="mr-auto">
                <p className="font-bold text-white">{z.name}</p>
                <p className="text-xs text-mute">
                  {zonePrice(z, allGames).min !== null && `${zonePriceLabel(zonePrice(z, allGames))}/hour · `}
                  {list.length} games
                </p>
              </div>
              <button onClick={() => open('browser', { props: { path: `book?zone=${z.id}` } })} className="flex items-center gap-1.5 rounded-lg bg-cyan px-3 py-2 text-xs font-bold text-black">
                <Zap size={14} /> Book a seat
              </button>
            </div>
            <div className="mt-4 flex gap-3 overflow-x-auto pb-1">
              {list.map((g) => (
                <button key={g.id} onClick={() => onOpen(g)} className="relative aspect-[3/4] w-24 shrink-0 overflow-hidden rounded-lg ring-1 ring-white/10 hover:ring-cyan">
                  <GameCover name={g.name} uploaded={g.image_url} className="absolute inset-0" />
                </button>
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}

/* ───────── Game page ───────── */
function GameView({ game, onPlay }: { game?: PcGame; onPlay: (g: PcGame) => void }) {
  const { open } = usePc()
  const [installing, setInstalling] = useState(false)
  if (!game) return <p className="p-10 text-center text-mute">Game not found.</p>
  const gm = gameMedia(game.name)
  const z = game.zone
  return (
    <div>
      <div className="relative h-56 overflow-hidden md:h-72">
        <GameBanner name={game.name} uploaded={game.image_url} eager hero className="absolute inset-0" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090b12] via-[#090b12]/30 to-transparent" />
        <div className="absolute bottom-4 left-5 right-5 flex items-end gap-4 md:left-8">
          <span className="relative hidden aspect-[3/4] w-28 shrink-0 overflow-hidden rounded-xl shadow-2xl ring-1 ring-white/20 md:block">
            <GameCover name={game.name} uploaded={game.image_url} className="absolute inset-0" />
          </span>
          <div className="min-w-0">
            <div className="flex h-14 items-end md:h-20">
              <GameLogo name={game.name} className="max-h-14 max-w-[260px] md:max-h-20" textClassName="text-2xl md:text-4xl" />
            </div>
          </div>
        </div>
      </div>
      <div className="grid gap-6 p-5 md:grid-cols-[1fr_260px] md:p-8">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <button onClick={() => onPlay(game)} className="flex items-center gap-2 rounded-lg bg-cyan px-7 py-3 text-sm font-black uppercase tracking-wider text-black shadow-[0_0_30px_rgba(0,229,255,.45)] transition hover:brightness-110">
              <Play size={18} className="fill-current" /> Play
            </button>
            <button
              onClick={() => {
                setInstalling(true)
                setTimeout(() => setInstalling(false), 1800)
              }}
              className="flex items-center gap-2 rounded-lg border border-white/15 px-4 py-3 text-sm text-white hover:border-white/40"
            >
              <Download size={16} className={installing ? 'animate-bounce' : ''} /> {installing ? 'Verifying files…' : 'Verify files'}
            </button>
            {z && (
              <button onClick={() => open('browser', { props: { path: `book?zone=${z.id}&game=${game.id}` } })} className="flex items-center gap-2 rounded-lg border border-cyan/40 px-4 py-3 text-sm text-cyan hover:bg-cyan/10">
                <ShoppingBag size={16} /> Book at the arena
              </button>
            )}
          </div>
          <h3 className="mt-7 text-sm font-bold text-white">About this game</h3>
          <p className="mt-2 text-sm leading-relaxed text-ink/75">{game.description}</p>
          {gm?.youtube && (
            <>
              <h3 className="mt-7 text-sm font-bold text-white">Trailer</h3>
              <button onClick={() => onPlay(game)} className="group relative mt-2 block aspect-video w-full max-w-lg overflow-hidden rounded-xl ring-1 ring-white/10">
                <GameBanner name={game.name} uploaded={game.image_url} className="absolute inset-0 transition group-hover:scale-105" />
                <span className="absolute inset-0 grid place-items-center bg-black/30">
                  <span className="grid h-14 w-14 place-items-center rounded-full bg-cyan text-black">
                    <Play size={22} className="fill-current" />
                  </span>
                </span>
              </button>
            </>
          )}
        </div>
        <aside className="space-y-3 text-sm">
          {[
            { k: 'Genre', v: gm?.genre ?? '—', i: <Star size={14} /> },
            { k: 'Developer', v: gm?.developer ?? '—', i: <Users size={14} /> },
            { k: 'Zone', v: z?.name ?? '—', i: <MapPin size={14} /> },
            { k: 'Price at arena', v: gameRate(game, z) !== null ? `${formatINR(gameRate(game, z))} / hour` : '—', i: <Clock size={14} /> },
          ].map((r) => (
            <div key={r.k} className="flex items-center justify-between gap-3 rounded-lg bg-white/[0.04] px-3 py-2.5">
              <span className="flex items-center gap-2 text-mute">
                {r.i} {r.k}
              </span>
              <span className="text-right text-white">{r.v}</span>
            </div>
          ))}
        </aside>
      </div>
    </div>
  )
}
