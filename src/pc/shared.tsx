import {
  Calculator,
  FileText,
  Folder,
  Gauge,
  Globe,
  Image as ImageIcon,
  Monitor,
  Settings as Cog,
  Trash2,
  Gamepad2,
} from 'lucide-react'
import { useMemo, type ReactNode } from 'react'
import clsx from 'clsx'
import { useSiteData } from '../lib/SiteData'
import { media, brand } from '../config/media'
import { GameBanner, GameCover } from '../components/ui/GameImage'
import { gameMedia } from '../config/gameMedia'
import type { AppId } from './store'
import type { Game, Zone } from '../lib/types'

/* ───────── App icons ───────── */

const APP_STYLE: Record<Exclude<AppId, 'game'>, { icon: ReactNode; from: string; to: string }> = {
  launcher: { icon: <Gamepad2 />, from: '#00E5FF', to: '#2B6BFF' },
  explorer: { icon: <Folder />, from: '#FFC93C', to: '#F59E0B' },
  photos: { icon: <ImageIcon />, from: '#A855F7', to: '#EC4899' },
  browser: { icon: <Globe />, from: '#38BDF8', to: '#2563EB' },
  settings: { icon: <Cog />, from: '#94A3B8', to: '#475569' },
  notepad: { icon: <FileText />, from: '#60A5FA', to: '#1D4ED8' },
  calculator: { icon: <Calculator />, from: '#34D399', to: '#059669' },
  taskmgr: { icon: <Gauge />, from: '#22D3EE', to: '#0E7490' },
  recycle: { icon: <Trash2 />, from: '#9CA3AF', to: '#4B5563' },
}

export function AppIcon({ app, size = 40, className }: { app: Exclude<AppId, 'game'> | 'thispc'; size?: number; className?: string }) {
  if (app === 'launcher') {
    return (
      <span className={clsx('relative grid shrink-0 place-items-center rounded-[22%] bg-gradient-to-br from-[#06223f] to-[#0b4fc4] shadow-[inset_0_1px_0_rgba(255,255,255,.3),0_4px_14px_rgba(0,0,0,.45)]', className)} style={{ width: size, height: size }}>
        <img src={brand.emblemSmall} alt="" className="h-[82%] w-[82%] object-contain" draggable={false} />
      </span>
    )
  }
  const st = app === 'thispc' ? { icon: <Monitor />, from: '#22D3EE', to: '#1E40AF' } : APP_STYLE[app]
  return (
    <span
      className={clsx('relative grid shrink-0 place-items-center rounded-[22%] text-white shadow-[inset_0_1px_0_rgba(255,255,255,.35),0_4px_14px_rgba(0,0,0,.45)]', className)}
      style={{ width: size, height: size, background: `linear-gradient(145deg, ${st.from}, ${st.to})` }}
    >
      <span className="grid place-items-center [&>svg]:h-[55%] [&>svg]:w-[55%]" style={{ width: size, height: size }}>
        {st.icon}
      </span>
    </span>
  )
}

export function GameIcon({ game, size = 40, className }: { game: Game; size?: number; className?: string }) {
  return (
    <span className={clsx('relative block shrink-0 overflow-hidden rounded-[22%] bg-void-3 shadow-[0_4px_14px_rgba(0,0,0,.5)] ring-1 ring-white/15', className)} style={{ width: size, height: size }}>
      <GameCover name={game.name} uploaded={game.image_url} small className="absolute inset-0" />
    </span>
  )
}

/* ───────── Games available on the PC (unique by name) ───────── */

export interface PcGame extends Game {
  zone?: Zone
}

export function usePcGames(): PcGame[] {
  const { games, zones } = useSiteData()
  return useMemo(() => {
    const seen = new Set<string>()
    const out: PcGame[] = []
    for (const g of games) {
      const k = g.name.toLowerCase()
      if (seen.has(k)) continue
      seen.add(k)
      out.push({ ...g, zone: zones.find((z) => z.id === g.zone_id) })
    }
    return out
  }, [games, zones])
}

export const genreOf = (g: Game) => gameMedia(g.name)?.genre ?? 'Game'

/* ───────── Wallpapers ───────── */

export interface Wallpaper {
  id: string
  label: string
  kind: 'brand' | 'image' | 'game'
  value?: string
}

export const WALLPAPERS: Wallpaper[] = [
  { id: 'brand', label: 'SHAKTI Crystal', kind: 'brand' },
  { id: 'aurora', label: 'Neon Aurora', kind: 'brand', value: 'aurora' },
  { id: 'arena', label: 'The Arena', kind: 'image', value: media.banner },
  { id: 'rig', label: 'Racing Rig', kind: 'image', value: media.racing.wheel },
  { id: 'setup', label: 'Battlestation', kind: 'image', value: media.why.pcs },
  { id: 'game:GTA V', label: 'GTA V', kind: 'game', value: 'GTA V' },
  { id: 'game:Forza Horizon 5', label: 'Forza Horizon 5', kind: 'game', value: 'Forza Horizon 5' },
  { id: 'game:God of War', label: 'God of War', kind: 'game', value: 'God of War' },
  { id: 'game:Counter-Strike 2', label: 'Counter-Strike 2', kind: 'game', value: 'Counter-Strike 2' },
  { id: 'game:Tekken 8', label: 'Tekken 8', kind: 'game', value: 'Tekken 8' },
]

export function WallpaperView({ id, className }: { id: string; className?: string }) {
  const wp = WALLPAPERS.find((w) => w.id === id) ?? WALLPAPERS[0]
  if (wp.kind === 'image') {
    return (
      <div className={clsx('absolute inset-0 overflow-hidden bg-void', className)}>
        <img src={wp.value} alt="" className="h-full w-full object-cover" draggable={false} />
        <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/40" />
      </div>
    )
  }
  if (wp.kind === 'game') {
    return (
      <div className={clsx('absolute inset-0 overflow-hidden bg-void', className)}>
        <GameBanner name={wp.value!} eager hero className="absolute inset-0" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/40" />
      </div>
    )
  }
  const aurora = wp.value === 'aurora'
  return (
    <div className={clsx('absolute inset-0 overflow-hidden', className)} style={{ background: aurora ? '#04040a' : 'radial-gradient(ellipse at 50% 40%, #0b3a7a 0%, #061a3a 40%, #04060f 80%)' }}>
      {aurora ? (
        <>
          <div className="absolute -left-1/4 top-0 h-[70%] w-[90%] rounded-full bg-cyan/30 blur-[120px]" />
          <div className="absolute -right-1/4 top-1/4 h-[70%] w-[80%] rounded-full bg-purple/30 blur-[140px]" />
          <div className="absolute bottom-0 left-1/4 h-[50%] w-[60%] rounded-full bg-blue/30 blur-[120px]" />
        </>
      ) : (
        <>
          <div className="absolute inset-0 grid-bg opacity-30 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
          <img src={brand.emblem} alt="" className="absolute left-1/2 top-[44%] w-[min(38vw,420px)] -translate-x-1/2 -translate-y-1/2 opacity-90 drop-shadow-[0_0_60px_rgba(0,200,255,.6)]" draggable={false} />
        </>
      )}
    </div>
  )
}

/* ───────── Tiny UI sound effects (WebAudio, no files) ───────── */

let ctx: AudioContext | null = null
export function playSound(kind: 'boot' | 'click' | 'open' | 'close' | 'notify' | 'error', volume = 0.7) {
  try {
    ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    const notes: Record<string, [number, number, number][]> = {
      boot: [
        [392, 0, 0.5],
        [523.25, 0.12, 0.6],
        [659.25, 0.24, 0.7],
        [783.99, 0.36, 1.1],
      ],
      click: [[880, 0, 0.05]],
      open: [
        [660, 0, 0.08],
        [990, 0.05, 0.1],
      ],
      close: [
        [700, 0, 0.07],
        [440, 0.05, 0.1],
      ],
      notify: [
        [880, 0, 0.12],
        [1320, 0.1, 0.25],
      ],
      error: [
        [220, 0, 0.18],
        [196, 0.12, 0.25],
      ],
    }
    const now = ctx.currentTime
    for (const [f, t, d] of notes[kind]) {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = kind === 'boot' ? 'sine' : 'triangle'
      o.frequency.value = f
      g.gain.setValueAtTime(0, now + t)
      g.gain.linearRampToValueAtTime(0.12 * volume, now + t + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, now + t + d)
      o.connect(g).connect(ctx.destination)
      o.start(now + t)
      o.stop(now + t + d + 0.05)
    }
  } catch {
    /* audio not available */
  }
}

export const fmtClock = (d: Date) => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
export const fmtDate = (d: Date) => d.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' })
