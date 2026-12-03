import { AnimatePresence, motion } from 'framer-motion'
import { Gamepad2, Keyboard, MapPin, SkipForward, Volume2, X, Zap } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import clsx from 'clsx'
import { usePc } from '../store'
import { usePcGames } from '../shared'
import { GameBanner, GameLogo } from '../../components/ui/GameImage'
import { YouTubeEmbed } from '../../components/ui/Trailer'
import { gameMedia } from '../../config/gameMedia'
import { formatINR } from '../../lib/format'
import { gameRate } from '../../lib/pricing'
import { LogoMark } from '../../components/ui/Logo'

const TIPS = [
  'Tip: book the same slot for your squad to sit together.',
  'Tip: the racing rig has a full three-pedal set — try heel-and-toe!',
  'Tip: show your booking code at the counter and you’re in.',
  'Tip: bring your own account to keep your progress.',
]

type Phase = 'launch' | 'intro' | 'menu'

/** Launch sequence → official intro trailer → game main menu. */
export function GamePlayer({ winId, gameId }: { winId: string; gameId: string }) {
  const games = usePcGames()
  const game = games.find((g) => g.id === gameId)
  const { dispatch, open, state } = usePc()
  const gm = game ? gameMedia(game.name) : null
  const [phase, setPhase] = useState<Phase>('launch')
  const [progress, setProgress] = useState(0)
  const [canSkip, setCanSkip] = useState(false)
  const [sel, setSel] = useState(0)
  const [panel, setPanel] = useState<null | 'play' | 'controls'>(null)
  const tip = useMemo(() => TIPS[Math.floor(Math.random() * TIPS.length)], [])
  const focused = state.focused === winId

  // Launch loading bar
  useEffect(() => {
    if (phase !== 'launch') return
    let p = 0
    const t = setInterval(() => {
      p = Math.min(100, p + 4 + Math.random() * 9)
      setProgress(p)
      if (p >= 100) {
        clearInterval(t)
        setTimeout(() => setPhase(gm?.youtube || gm?.mp4 ? 'intro' : 'menu'), 350)
      }
    }, 140)
    return () => clearInterval(t)
  }, [phase, gm?.youtube, gm?.mp4])

  useEffect(() => {
    if (phase !== 'intro') return
    setCanSkip(false)
    const t = setTimeout(() => setCanSkip(true), 1500)
    return () => clearTimeout(t)
  }, [phase])

  const items = [
    { label: 'Start game', run: () => setPanel('play') },
    { label: 'Watch intro again', run: () => setPhase('intro') },
    { label: 'Controls', run: () => setPanel('controls') },
    { label: 'Quit to desktop', run: () => dispatch({ t: 'close', id: winId }) },
  ]

  // Keyboard navigation in the menu (only for the focused window)
  useEffect(() => {
    if (!focused) return
    const k = (e: KeyboardEvent) => {
      if (phase === 'intro' && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault()
        setPhase('menu')
        return
      }
      if (phase !== 'menu') return
      if (panel) {
        if (e.key === 'Escape') setPanel(null)
        return
      }
      if (e.key === 'ArrowDown') setSel((s) => (s + 1) % items.length)
      if (e.key === 'ArrowUp') setSel((s) => (s - 1 + items.length) % items.length)
      if (e.key === 'Enter') items[sel].run()
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  })

  if (!game) return <div className="grid h-full place-items-center bg-black text-mute">Game not found.</div>

  return (
    <div className="relative h-full overflow-hidden bg-black text-white">
      <AnimatePresence mode="wait">
        {phase === 'launch' && (
          <motion.div key="launch" className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <GameBanner name={game.name} uploaded={game.image_url} eager className="absolute inset-0 scale-110 opacity-40 blur-md" />
            <div className="absolute inset-0 bg-black/60" />
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
              <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.8 }} className="flex h-28 items-center md:h-36">
                <GameLogo name={game.name} className="max-h-28 max-w-[80%] md:max-h-36" textClassName="text-4xl md:text-6xl" />
              </motion.div>
              <div className="mt-10 h-1 w-64 overflow-hidden rounded-full bg-white/15 md:w-96">
                <motion.div className="h-full rounded-full" style={{ width: `${progress}%`, background: gm?.color ?? '#00E5FF', boxShadow: `0 0 12px ${gm?.color ?? '#00E5FF'}` }} />
              </div>
              <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.25em] text-white/60">
                {progress < 35 ? 'Starting' : progress < 70 ? 'Loading assets' : progress < 100 ? 'Compiling shaders' : 'Ready'} · {Math.round(progress)}%
              </p>
              <p className="absolute bottom-6 left-0 right-0 text-center text-xs text-white/50">{tip}</p>
            </div>
            <div className="absolute bottom-5 right-5 flex items-center gap-2 opacity-70">
              <LogoMark size={26} />
              <span className="text-[10px] uppercase tracking-[0.2em] text-white/60">SHAKTI X ARENA</span>
            </div>
          </motion.div>
        )}

        {phase === 'intro' && (
          <motion.div key="intro" className="absolute inset-0 bg-black" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {gm?.youtube ? (
              <YouTubeEmbed id={gm.youtube} title={`${game.name} intro`} className="h-full w-full" controls={false} />
            ) : (
              <video src={gm?.mp4} autoPlay playsInline className="h-full w-full object-cover" onEnded={() => setPhase('menu')} />
            )}
            <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 rounded-full bg-black/50 px-3 py-1.5 text-[11px] text-white/80 backdrop-blur">
              <Volume2 size={13} /> Official intro trailer
            </div>
            <AnimatePresence>
              {canSkip && (
                <motion.button
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setPhase('menu')}
                  className="absolute bottom-6 right-6 flex items-center gap-2 rounded-lg border border-white/25 bg-black/60 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur hover:border-white/60"
                >
                  Skip intro <SkipForward size={16} />
                  <kbd className="ml-1 rounded border border-white/30 px-1.5 text-[10px] text-white/70">Esc</kbd>
                </motion.button>
              )}
            </AnimatePresence>
          </motion.div>
        )}

        {phase === 'menu' && (
          <motion.div key="menu" className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="absolute inset-0" animate={{ scale: [1, 1.08] }} transition={{ duration: 30, repeat: Infinity, repeatType: 'mirror', ease: 'linear' }}>
              <GameBanner name={game.name} uploaded={game.image_url} eager hero className="absolute inset-0" />
            </motion.div>
            <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/60 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent" />
            <div className="absolute inset-0 flex flex-col justify-center p-8 md:p-16">
              <motion.div initial={{ x: -30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.6 }} className="flex h-24 items-end md:h-32">
                <GameLogo name={game.name} className="max-h-24 max-w-[320px] md:max-h-32 md:max-w-[440px]" textClassName="text-4xl md:text-6xl" />
              </motion.div>
              <ul className="mt-10 space-y-1.5">
                {items.map((it, k) => (
                  <motion.li key={it.label} initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.15 + k * 0.07 }}>
                    <button
                      onMouseEnter={() => setSel(k)}
                      onClick={it.run}
                      className={clsx('group flex items-center gap-3 py-1.5 text-left font-display text-xl font-black uppercase tracking-wide transition md:text-2xl', sel === k ? 'text-white' : 'text-white/45')}
                    >
                      <span className={clsx('h-6 w-1 rounded-full transition', sel === k ? 'bg-cyan shadow-[0_0_12px_#00E5FF]' : 'bg-transparent')} />
                      {it.label}
                    </button>
                  </motion.li>
                ))}
              </ul>
              <p className="mt-10 flex items-center gap-4 text-[11px] text-white/50">
                <span>↑ ↓ navigate</span>
                <span>Enter select</span>
                <span>Esc back</span>
              </p>
            </div>

            <AnimatePresence>
              {panel && (
                <motion.div className="absolute inset-0 grid place-items-center bg-black/70 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setPanel(null)}>
                  <motion.div initial={{ scale: 0.92, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }} onClick={(e) => e.stopPropagation()} className="relative w-full max-w-md rounded-2xl border border-cyan/30 bg-[#0b0e18]/95 p-6 shadow-[0_0_60px_rgba(0,229,255,.2)]">
                    <button onClick={() => setPanel(null)} className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-lg text-mute hover:bg-white/10 hover:text-white" aria-label="Close">
                      <X size={16} />
                    </button>
                    {panel === 'play' ? (
                      <>
                        <LogoMark size={52} />
                        <h3 className="mt-4 font-display text-xl font-black uppercase text-white">Play it for real</h3>
                        <p className="mt-2 text-sm leading-relaxed text-ink/75">
                          This virtual PC is a preview. Book a seat at SHAKTI X ARENA to play <b className="text-white">{game.name}</b> on our real setup
                          {game.zone && (
                            <>
                              {' '}
                              in the <b className="text-white">{game.zone.name}</b>
                              {gameRate(game, game.zone) !== null && ` — ${formatINR(gameRate(game, game.zone))}/hour`}
                            </>
                          )}
                          .
                        </p>
                        <div className="mt-5 flex flex-wrap gap-2">
                          <button
                            onClick={() => {
                              setPanel(null)
                              open('browser', { props: { path: `book?zone=${game.zone_id}&game=${game.id}` } })
                            }}
                            className="flex items-center gap-2 rounded-lg bg-cyan px-4 py-2.5 text-sm font-bold text-black"
                          >
                            <Zap size={15} /> Book a seat
                          </button>
                          <button onClick={() => setPanel(null)} className="rounded-lg border border-white/15 px-4 py-2.5 text-sm text-white">
                            Back to menu
                          </button>
                        </div>
                        <p className="mt-4 flex items-center gap-1.5 text-[11px] text-mute">
                          <MapPin size={12} /> Opp. Karnavati 3, Narolgam, Ahmedabad
                        </p>
                      </>
                    ) : (
                      <>
                        <h3 className="font-display text-xl font-black uppercase text-white">Controls at the arena</h3>
                        <ul className="mt-4 space-y-3 text-sm text-ink/80">
                          <li className="flex gap-3">
                            <Keyboard size={18} className="shrink-0 text-cyan" /> PC zone: mechanical keyboard + gaming mouse, or a controller on request.
                          </li>
                          <li className="flex gap-3">
                            <Gamepad2 size={18} className="shrink-0 text-cyan" /> PS5 zones: DualSense controllers, fully charged.
                          </li>
                          <li className="flex gap-3">
                            <Zap size={18} className="shrink-0 text-cyan" /> Racing zone: Logitech G29 wheel with three pedals and paddle shifters.
                          </li>
                        </ul>
                      </>
                    )}
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
