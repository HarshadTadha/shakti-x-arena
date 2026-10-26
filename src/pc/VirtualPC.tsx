import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ChevronUp, Maximize, Minimize, Power } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PcProvider, usePc, type AppId, type Win } from './store'
import { Window } from './Window'
import { Desktop } from './Desktop'
import { TASKBAR_H, Taskbar, Toasts } from './Taskbar'
import { AppIcon, GameIcon, WallpaperView, fmtClock, playSound, usePcGames } from './shared'
import { Launcher } from './apps/Launcher'
import { GamePlayer } from './apps/GamePlayer'
import { Explorer } from './apps/Explorer'
import { Browser, CalculatorApp, Notepad, Photos, RecycleBin, SettingsApp, TaskManager } from './apps/Utilities'
import { brand } from '../config/media'

type Phase = 'boot' | 'lock' | 'desktop' | 'shutting' | 'off'

/** SHAKTI OS — a virtual gaming PC that runs in the browser. Route: /virtual-pc */
export default function VirtualPC() {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 1280, h: 720 })

  useEffect(() => {
    document.title = 'Virtual Gaming PC — SHAKTI X ARENA'
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setSize({ w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height) }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <div ref={ref} className="fixed inset-0 select-none overflow-hidden bg-black font-sans text-ink" style={{ height: '100dvh' }}>
      <PcProvider area={{ x: 0, y: 0, w: size.w, h: size.h - TASKBAR_H }}>
        <Machine />
      </PcProvider>
    </div>
  )
}

function Machine() {
  const { state, dispatch, notify } = usePc()
  const navigate = useNavigate()
  const [phase, setPhase] = useState<Phase>('boot')
  const s = state.settings

  const power = useCallback(
    (a: 'sleep' | 'restart' | 'shutdown' | 'exit') => {
      if (a === 'exit') return navigate('/')
      if (a === 'sleep') return setPhase('lock')
      dispatch({ t: 'closeAll' })
      setPhase('shutting')
      setTimeout(() => setPhase(a === 'restart' ? 'boot' : 'off'), 1600)
    },
    [dispatch, navigate],
  )

  return (
    <div className="absolute inset-0" style={{ filter: `brightness(${s.brightness / 100})${s.night ? ' sepia(.35) saturate(.9)' : ''}` }}>
      <AnimatePresence mode="wait">
        {phase === 'boot' && (
          <Boot
            key="boot"
            onDone={() => {
              setPhase('lock')
              if (s.sounds) playSound('boot', s.volume / 100)
            }}
          />
        )}
        {phase === 'lock' && (
          <LockScreen
            key="lock"
            onUnlock={() => {
              setPhase('desktop')
              setTimeout(() => notify('Welcome to SHAKTI OS', 'Open the SHAKTIX Launcher to browse every game in the arena.'), 900)
            }}
          />
        )}
        {phase === 'desktop' && (
          <motion.div key="desk" className="absolute inset-0" initial={{ opacity: 0, scale: 1.02 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
            <Desktop />
            <Windows />
            <Toasts />
            <Taskbar onPower={power} />
            <FullscreenToggle />
          </motion.div>
        )}
        {phase === 'shutting' && (
          <motion.div key="shut" className="absolute inset-0 grid place-items-center bg-[#04060f]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="flex flex-col items-center gap-6">
              <Spinner />
              <p className="text-sm text-white/80">Shutting down…</p>
            </div>
          </motion.div>
        )}
        {phase === 'off' && (
          <motion.div key="off" className="absolute inset-0 grid place-items-center bg-black" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="flex flex-col items-center gap-5">
              <motion.button
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => setPhase('boot')}
                className="grid h-20 w-20 place-items-center rounded-full border border-cyan/40 text-cyan shadow-[0_0_40px_rgba(0,229,255,.3)]"
                aria-label="Power on"
              >
                <Power size={32} />
              </motion.button>
              <p className="text-xs uppercase tracking-[0.3em] text-white/50">Press to power on</p>
              <button onClick={() => navigate('/')} className="mt-4 flex items-center gap-2 text-xs text-mute hover:text-white">
                <ArrowLeft size={14} /> Back to website
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ───────── Window host ───────── */
function Windows() {
  const { state } = usePc()
  const games = usePcGames()
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0" style={{ bottom: TASKBAR_H }}>
      <AnimatePresence>
        {state.windows.map((w) => {
          const g = w.app === 'game' ? games.find((x) => x.id === w.props.gameId) : null
          const icon = g ? <GameIcon game={g} size={18} className="!rounded" /> : <AppIcon app={w.app as Exclude<AppId, 'game'>} size={18} className="!rounded" />
          return (
            <Window key={w.id} win={w} icon={icon}>
              <AppBody win={w} />
            </Window>
          )
        })}
      </AnimatePresence>
    </div>
  )
}

function AppBody({ win }: { win: Win }) {
  const p = win.props as Record<string, string | number | undefined>
  switch (win.app) {
    case 'launcher':
      return <Launcher initialGame={p.gameId as string | undefined} />
    case 'game':
      return <GamePlayer winId={win.id} gameId={p.gameId as string} />
    case 'explorer':
      return <Explorer start={(p.start as string) ?? 'This PC'} />
    case 'photos':
      return <Photos index={(p.index as number) ?? 0} />
    case 'browser':
      return <Browser winId={win.id} path={(p.path as string) ?? ''} />
    case 'settings':
      return <SettingsApp page={(p.page as string) ?? 'personal'} />
    case 'notepad':
      return <Notepad winId={win.id} docId={p.docId as string | undefined} />
    case 'calculator':
      return <CalculatorApp />
    case 'taskmgr':
      return <TaskManager />
    case 'recycle':
      return <RecycleBin />
  }
}

/* ───────── Boot ───────── */
function Boot({ onDone }: { onDone: () => void }) {
  const [stage, setStage] = useState<'post' | 'logo'>('post')
  const [lines, setLines] = useState<string[]>([])
  const done = useRef(onDone)
  done.current = onDone
  useEffect(() => {
    const post = [
      'SHAKTI BIOS v2.6 — Arena Edition',
      `CPU: ${navigator.hardwareConcurrency ?? 8} threads detected … OK`,
      'Memory test … OK',
      'Detecting USB devices … Logitech G29 Racing Wheel … OK',
      'Detecting controllers … DualSense x2 … OK',
      'Booting SHAKTI OS…',
    ]
    const timers = post.map((l, i) => setTimeout(() => setLines((a) => [...a, l]), 140 * i))
    timers.push(setTimeout(() => setStage('logo'), 140 * post.length + 300))
    timers.push(setTimeout(() => done.current(), 140 * post.length + 2800))
    return () => timers.forEach(clearTimeout)
  }, [])

  return (
    <motion.div className="absolute inset-0 cursor-pointer bg-black" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.6 } }} onClick={onDone} title="Click to skip">
      {stage === 'post' ? (
        <div className="p-6 font-mono text-xs leading-6 text-[#9fe8ff] md:p-10 md:text-sm">
          {lines.map((l, i) => (
            <p key={i}>{l}</p>
          ))}
          <span className="inline-block h-4 w-2 animate-pulse bg-[#9fe8ff]" />
        </div>
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.img
            src={brand.emblem}
            alt=""
            className="w-40 drop-shadow-[0_0_40px_rgba(0,200,255,.6)] md:w-52"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
            draggable={false}
          />
          <motion.img src={brand.wordmark} alt="SHAKTI X ARENA" className="mt-4 w-48" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} draggable={false} />
          <div className="mt-14">
            <Spinner />
          </div>
        </div>
      )}
    </motion.div>
  )
}

function Spinner() {
  return (
    <div className="relative h-10 w-10">
      {[0, 1, 2, 3, 4].map((i) => (
        <motion.span
          key={i}
          className="absolute left-1/2 top-0 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-white"
          style={{ transformOrigin: '50% 20px' }}
          animate={{ rotate: [0, 360] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: [0.6, 0.1, 0.4, 0.9], delay: i * 0.12 }}
        />
      ))}
    </div>
  )
}

/* ───────── Lock / sign-in ───────── */
function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const { state } = usePc()
  const [now, setNow] = useState(new Date())
  const [signin, setSignin] = useState(false)
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 10_000)
    return () => clearInterval(t)
  }, [])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!signin) setSignin(true)
      else if (e.key === 'Enter') onUnlock()
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [signin, onUnlock])

  return (
    <motion.div className="absolute inset-0 overflow-hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.05 }} transition={{ duration: 0.5 }}>
      <motion.div className="absolute inset-0" animate={{ filter: signin ? 'blur(18px) brightness(.6)' : 'blur(0px) brightness(.85)' }} transition={{ duration: 0.5 }}>
        <WallpaperView id={state.settings.wallpaper === 'brand' ? 'game:Forza Horizon 5' : state.settings.wallpaper} />
      </motion.div>
      <AnimatePresence mode="wait">
        {!signin ? (
          <motion.div
            key="clock"
            className="absolute inset-0 flex cursor-pointer flex-col items-center pt-[14vh] text-white"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -80 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.6, bottom: 0 }}
            onDragEnd={(_, info) => info.offset.y < -60 && setSignin(true)}
            onClick={() => setSignin(true)}
          >
            <p className="text-7xl font-light tracking-tight drop-shadow-lg md:text-8xl">{fmtClock(now).replace(/\s?[AP]M/i, '')}</p>
            <p className="mt-2 text-lg drop-shadow md:text-xl">{now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
            <motion.p className="absolute bottom-10 flex flex-col items-center gap-1 text-xs text-white/80" animate={{ y: [0, -6, 0] }} transition={{ duration: 2, repeat: Infinity }}>
              <ChevronUp size={18} />
              Click, swipe up or press any key to sign in
            </motion.p>
          </motion.div>
        ) : (
          <motion.div key="signin" className="absolute inset-0 flex flex-col items-center justify-center text-white" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="grid h-32 w-32 place-items-center rounded-full bg-gradient-to-br from-[#06223f] to-[#0b4fc4] shadow-[0_0_60px_rgba(0,170,255,.45)] ring-2 ring-white/20">
              <img src={brand.emblem} alt="" className="h-24 w-24 object-contain" draggable={false} />
            </div>
            <p className="mt-5 text-2xl font-semibold">Gamer</p>
            <p className="mt-1 text-xs text-white/70">SHAKTI X ARENA · Narol</p>
            <motion.button
              autoFocus
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={onUnlock}
              className="mt-7 rounded-lg border border-white/25 bg-white/15 px-10 py-2.5 text-sm font-semibold backdrop-blur hover:bg-white/25"
            >
              Sign in
            </motion.button>
            <p className="mt-3 text-[11px] text-white/60">No password needed — this is a demo PC.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

function FullscreenToggle() {
  const [fs, setFs] = useState(false)
  useEffect(() => {
    const on = () => setFs(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', on)
    return () => document.removeEventListener('fullscreenchange', on)
  }, [])
  if (!document.fullscreenEnabled) return null
  return (
    <button
      onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())}
      className="absolute right-3 top-3 z-[9989] grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-black/40 text-white/80 backdrop-blur hover:text-white"
      title={fs ? 'Exit full screen' : 'Full screen'}
      aria-label={fs ? 'Exit full screen' : 'Full screen'}
    >
      {fs ? <Minimize size={16} /> : <Maximize size={16} />}
    </button>
  )
}
