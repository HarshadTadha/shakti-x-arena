import { ArrowLeft, ArrowRight, ArrowUp, ChevronRight, FileText, Film, Folder, HardDrive, Image as ImageIcon, LayoutGrid, List, Monitor, RotateCw, Search, Gamepad2, Download, Star } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import clsx from 'clsx'
import { usePc } from '../store'
import { AppIcon, usePcGames, type PcGame } from '../shared'
import { media } from '../../config/media'
import { gameMedia } from '../../config/gameMedia'
import { GameCover } from '../../components/ui/GameImage'

interface Item {
  id: string
  name: string
  kind: 'folder' | 'drive' | 'game' | 'image' | 'video' | 'doc' | 'exe'
  icon: ReactNode
  path?: string
  meta?: string
  open?: () => void
  usage?: number
}

const PLACES = [
  { path: 'Quick access', icon: <Star size={15} className="text-cyan" /> },
  { path: 'This PC', icon: <Monitor size={15} className="text-sky-400" /> },
  { path: 'Desktop', icon: <Monitor size={15} className="text-blue-400" /> },
  { path: 'Downloads', icon: <Download size={15} className="text-emerald-400" /> },
  { path: 'Documents', icon: <FileText size={15} className="text-blue-300" /> },
  { path: 'Pictures', icon: <ImageIcon size={15} className="text-purple-400" /> },
  { path: 'Videos', icon: <Film size={15} className="text-pink-400" /> },
  { path: 'Games (D:)', icon: <Gamepad2 size={15} className="text-cyan" /> },
]

export function Explorer({ start = 'This PC' }: { start?: string }) {
  const { state, open } = usePc()
  const games = usePcGames()
  const [path, setPath] = useState(start)
  const [hist, setHist] = useState<string[]>([start])
  const [pos, setPos] = useState(0)
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [q, setQ] = useState('')
  const [sel, setSel] = useState<string | null>(null)
  const [spin, setSpin] = useState(false)

  const nav = (p: string) => {
    const h = [...hist.slice(0, pos + 1), p]
    setHist(h)
    setPos(h.length - 1)
    setPath(p)
    setSel(null)
    setQ('')
  }
  const parent = path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : path === 'This PC' ? null : 'This PC'

  const launch = (g: PcGame) => open('game', { id: `game-${g.id}`, title: g.name, props: { gameId: g.id }, max: true })
  const photos = useMemo(() => media.gallery.map((p, i) => ({ src: p.src, name: `${p.cat.toLowerCase()}_${String(i + 1).padStart(2, '0')}.jpg` })), [])

  const items: Item[] = useMemo(() => {
    const folder = (name: string, p: string, icon: ReactNode = <FolderIcon />): Item => ({ id: p, name, kind: 'folder', icon, path: p })
    const doc = (d: (typeof state.docs)[number]): Item => ({
      id: d.id,
      name: d.name,
      kind: 'doc',
      icon: <AppIcon app="notepad" size={44} />,
      meta: `${Math.max(1, Math.round(d.text.length / 1024))} KB · Text document`,
      open: () => open('notepad', { id: `notepad-${d.id}`, title: `${d.name} - Notepad`, props: { docId: d.id } }),
    })
    const pic = (p: { src: string; name: string }, i: number): Item => ({
      id: p.name,
      name: p.name,
      kind: 'image',
      icon: <img src={p.src.replace(/w=\d+/, 'w=200')} alt="" className="h-12 w-16 rounded object-cover" loading="lazy" />,
      meta: 'JPEG image',
      open: () => open('photos', { props: { index: i } }),
    })
    const vid = (g: PcGame): Item => ({
      id: `v-${g.id}`,
      name: `${g.name} - Official Trailer.mp4`,
      kind: 'video',
      icon: (
        <span className="relative block h-12 w-16 overflow-hidden rounded">
          <GameCover name={g.name} small className="absolute inset-0" />
          <Film size={14} className="absolute bottom-0.5 right-0.5 text-white" />
        </span>
      ),
      meta: 'Video',
      open: () => launch(g),
    })
    const gameFolder = (g: PcGame): Item => ({
      id: `g-${g.id}`,
      name: g.name,
      kind: 'game',
      icon: (
        <span className="relative block h-14 w-11 overflow-hidden rounded ring-1 ring-white/15">
          <GameCover name={g.name} small className="absolute inset-0" />
        </span>
      ),
      meta: gameMedia(g.name)?.developer ?? 'Game',
      path: `Games (D:)/${g.name}`,
    })

    if (path === 'This PC')
      return [
        { id: 'c', name: 'Local Disk (C:)', kind: 'drive', icon: <HardDrive size={40} className="text-sky-300" />, path: 'Local Disk (C:)', meta: '312 GB free of 1 TB', usage: 0.69 },
        { id: 'd', name: 'Games (D:)', kind: 'drive', icon: <HardDrive size={40} className="text-cyan" />, path: 'Games (D:)', meta: `${games.length} games installed`, usage: 0.82 },
        folder('Desktop', 'Desktop'),
        folder('Documents', 'Documents'),
        folder('Downloads', 'Downloads'),
        folder('Pictures', 'Pictures'),
        folder('Videos', 'Videos'),
      ]
    if (path === 'Quick access') return [folder('Desktop', 'Desktop'), folder('Documents', 'Documents'), folder('Pictures', 'Pictures'), folder('Games (D:)', 'Games (D:)'), ...state.docs.slice(0, 4).map(doc)]
    if (path === 'Local Disk (C:)') return [folder('Program Files', 'Local Disk (C:)/Program Files'), folder('SHAKTI OS', 'Local Disk (C:)/SHAKTI OS'), folder('Users', 'Local Disk (C:)/Users')]
    if (path === 'Local Disk (C:)/Program Files')
      return [{ id: 'launcher', name: 'SHAKTIX Launcher', kind: 'exe', icon: <AppIcon app="launcher" size={44} />, meta: 'Application', open: () => open('launcher') }]
    if (path === 'Desktop' || path === 'Documents') return state.docs.map(doc)
    if (path === 'Downloads') return []
    if (path === 'Pictures') return photos.map(pic)
    if (path === 'Videos') return games.filter((g) => gameMedia(g.name)?.youtube).map(vid)
    if (path === 'Games (D:)') return games.map(gameFolder)
    if (path.startsWith('Games (D:)/')) {
      const g = games.find((x) => x.name === path.split('/')[1])
      if (!g) return []
      const exe = `${g.name.replace(/[^a-z0-9]+/gi, '')}.exe`
      return [
        { id: 'exe', name: exe, kind: 'exe', icon: <span className="relative block h-12 w-12 overflow-hidden rounded-lg"><GameCover name={g.name} small className="absolute inset-0" /></span>, meta: 'Application', open: () => launch(g) },
        ...(gameMedia(g.name)?.youtube ? [vid(g)] : []),
        folder('Saves', `${path}/Saves`),
        folder('Config', `${path}/Config`),
      ]
    }
    return []
  }, [path, games, state.docs, photos, open]) // eslint-disable-line react-hooks/exhaustive-deps

  const shown = items.filter((i) => i.name.toLowerCase().includes(q.toLowerCase()))
  const activate = (i: Item) => (i.path ? nav(i.path) : i.open?.())

  return (
    <div className="flex h-full flex-col bg-[#11131c] text-ink">
      {/* Toolbar */}
      <div className="flex h-11 shrink-0 items-center gap-1 border-b border-white/5 px-2">
        <IconBtn label="Back" disabled={pos === 0} onClick={() => { setPos(pos - 1); setPath(hist[pos - 1]) }}>
          <ArrowLeft size={15} />
        </IconBtn>
        <IconBtn label="Forward" disabled={pos >= hist.length - 1} onClick={() => { setPos(pos + 1); setPath(hist[pos + 1]) }}>
          <ArrowRight size={15} />
        </IconBtn>
        <IconBtn label="Up" disabled={!parent} onClick={() => parent && nav(parent)}>
          <ArrowUp size={15} />
        </IconBtn>
        <IconBtn label="Refresh" onClick={() => { setSpin(true); setTimeout(() => setSpin(false), 500) }}>
          <RotateCw size={14} className={spin ? 'animate-spin' : ''} />
        </IconBtn>
        <div className="mx-1 flex h-8 min-w-0 flex-1 items-center gap-1 overflow-hidden rounded-md border border-white/10 bg-white/5 px-2 text-xs">
          <Monitor size={13} className="shrink-0 text-mute" />
          {path.split('/').map((seg, i, arr) => (
            <span key={i} className="flex shrink-0 items-center gap-1">
              <ChevronRight size={12} className="text-mute" />
              <button onClick={() => nav(arr.slice(0, i + 1).join('/'))} className="rounded px-1 hover:bg-white/10">
                {seg}
              </button>
            </span>
          ))}
        </div>
        <label className="relative hidden w-44 sm:block">
          <Search size={13} className="absolute left-2 top-1/2 -translate-y-1/2 text-mute" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${path.split('/').pop()}`} className="h-8 w-full rounded-md border border-white/10 bg-white/5 pl-7 pr-2 text-xs outline-none focus:border-cyan" />
        </label>
        <IconBtn label="Grid view" onClick={() => setView('grid')} active={view === 'grid'}>
          <LayoutGrid size={14} />
        </IconBtn>
        <IconBtn label="List view" onClick={() => setView('list')} active={view === 'list'}>
          <List size={14} />
        </IconBtn>
      </div>

      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-48 shrink-0 overflow-y-auto border-r border-white/5 p-2 sm:block">
          {PLACES.map((p) => (
            <button key={p.path} onClick={() => nav(p.path)} className={clsx('flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs', path === p.path ? 'bg-white/10 text-white' : 'text-ink/75 hover:bg-white/5')}>
              {p.icon} {p.path}
            </button>
          ))}
        </aside>
        <div className="min-w-0 flex-1 overflow-y-auto p-3" onClick={(e) => e.target === e.currentTarget && setSel(null)}>
          {!shown.length && <p className="py-16 text-center text-xs text-mute">This folder is empty.</p>}
          {view === 'grid' ? (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-1">
              {shown.map((i) => (
                <button
                  key={i.id}
                  onClick={() => setSel(i.id)}
                  onDoubleClick={() => activate(i)}
                  onKeyDown={(e) => e.key === 'Enter' && activate(i)}
                  className={clsx('flex flex-col items-center gap-1.5 rounded-md border p-2 text-center text-[11px] leading-tight', sel === i.id ? 'border-cyan/40 bg-cyan/10' : 'border-transparent hover:bg-white/5')}
                >
                  <span className="grid h-14 place-items-center">{i.icon}</span>
                  <span className="line-clamp-2 break-all text-white">{i.name}</span>
                  {i.usage !== undefined && (
                    <span className="mt-0.5 block h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <span className="block h-full rounded-full bg-cyan" style={{ width: `${i.usage * 100}%` }} />
                    </span>
                  )}
                </button>
              ))}
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="text-mute">
                <tr>
                  <th className="px-2 py-1.5 font-normal">Name</th>
                  <th className="px-2 py-1.5 font-normal">Type</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((i) => (
                  <tr key={i.id} onClick={() => setSel(i.id)} onDoubleClick={() => activate(i)} className={clsx('cursor-default', sel === i.id ? 'bg-cyan/10' : 'hover:bg-white/5')}>
                    <td className="flex items-center gap-2 px-2 py-1.5 text-white">
                      <span className="grid h-6 w-6 place-items-center overflow-hidden [&_img]:h-6 [&_img]:w-6 [&>span]:scale-50 [&>svg]:h-5 [&>svg]:w-5">{i.icon}</span>
                      <span className="truncate">{i.name}</span>
                    </td>
                    <td className="px-2 py-1.5 text-mute">{i.meta ?? (i.kind === 'folder' ? 'File folder' : i.kind)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      <div className="flex h-6 shrink-0 items-center gap-4 border-t border-white/5 px-3 text-[10px] text-mute">
        <span>{shown.length} items</span>
        {sel && <span>1 item selected</span>}
      </div>
    </div>
  )
}

function FolderIcon() {
  return <Folder size={44} className="fill-amber-400/90 text-amber-500" />
}

function IconBtn({ children, label, onClick, disabled, active }: { children: ReactNode; label: string; onClick: () => void; disabled?: boolean; active?: boolean }) {
  return (
    <button aria-label={label} title={label} disabled={disabled} onClick={onClick} className={clsx('grid h-8 w-8 shrink-0 place-items-center rounded-md text-ink/80 hover:bg-white/10 disabled:opacity-30', active && 'bg-white/10 text-white')}>
      {children}
    </button>
  )
}
