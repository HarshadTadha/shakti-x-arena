import { motion } from 'framer-motion'
import { Copy, Minus, Square, X } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from 'react'
import clsx from 'clsx'
import { usePc, type Win } from './store'
import { playSound } from './shared'

const MIN_W = 300
const MIN_H = 200
type Edge = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'

/** A draggable, resizable, snappable window with minimise / maximise / close. */
export function Window({ win, icon, children, dark = true, bodyClassName }: { win: Win; icon: ReactNode; children: ReactNode; dark?: boolean; bodyClassName?: string }) {
  const { state, dispatch, area } = usePc()
  const focused = state.focused === win.id
  const small = area.w < 768
  const [live, setLive] = useState<{ x: number; y: number; w: number; h: number } | null>(null)
  const [snap, setSnap] = useState<'max' | 'left' | 'right' | null>(null)
  const [interacting, setInteracting] = useState(false)
  const startRef = useRef<{ px: number; py: number; x: number; y: number; w: number; h: number; edge?: Edge } | null>(null)

  const maxed = win.max || small
  const r = maxed ? { x: 0, y: 0, w: area.w, h: area.h } : live ?? { x: win.x, y: win.y, w: win.w, h: win.h }

  const focus = () => {
    if (!focused) dispatch({ t: 'focus', id: win.id })
  }

  // ── Drag by title bar ──
  const onTitleDown = (e: RPointerEvent) => {
    if ((e.target as HTMLElement).closest('button') || e.button !== 0 || small) return
    focus()
    let base = { x: win.x, y: win.y, w: win.w, h: win.h }
    if (win.max) {
      // un-maximise under the pointer, keeping the grab point proportional
      const rw = win.restore?.w ?? win.w
      const rh = win.restore?.h ?? win.h
      const ratio = e.clientX / area.w
      base = { x: e.clientX - rw * ratio, y: 0, w: rw, h: rh }
      dispatch({ t: 'rect', id: win.id, rect: base, max: false })
    }
    startRef.current = { px: e.clientX, py: e.clientY, ...base }
    setInteracting(true)
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  const onTitleMove = (e: RPointerEvent) => {
    const s = startRef.current
    if (!s || s.edge) return
    const x = Math.max(120 - s.w, Math.min(area.w - 120, s.x + (e.clientX - s.px)))
    const y = Math.max(0, Math.min(area.h - 40, s.y + (e.clientY - s.py)))
    setLive({ x, y, w: s.w, h: s.h })
    setSnap(e.clientY <= 2 ? 'max' : e.clientX <= 2 ? 'left' : e.clientX >= area.w - 2 ? 'right' : null)
  }
  const onTitleUp = () => {
    const s = startRef.current
    startRef.current = null
    setInteracting(false)
    if (!s || s.edge) return
    if (snap === 'max') dispatch({ t: 'rect', id: win.id, rect: {}, max: true })
    else if (snap === 'left') dispatch({ t: 'rect', id: win.id, rect: { x: 0, y: 0, w: Math.round(area.w / 2), h: area.h }, max: false })
    else if (snap === 'right') dispatch({ t: 'rect', id: win.id, rect: { x: Math.round(area.w / 2), y: 0, w: Math.round(area.w / 2), h: area.h }, max: false })
    else if (live) dispatch({ t: 'rect', id: win.id, rect: live })
    setLive(null)
    setSnap(null)
  }

  // ── Resize from edges ──
  const onEdgeDown = (edge: Edge) => (e: RPointerEvent) => {
    if (e.button !== 0) return
    e.stopPropagation()
    focus()
    startRef.current = { px: e.clientX, py: e.clientY, x: win.x, y: win.y, w: win.w, h: win.h, edge }
    setInteracting(true)
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  const onEdgeMove = (e: RPointerEvent) => {
    const s = startRef.current
    if (!s?.edge) return
    const dx = e.clientX - s.px
    const dy = e.clientY - s.py
    let { x, y, w, h } = s
    if (s.edge.includes('e')) w = Math.max(MIN_W, s.w + dx)
    if (s.edge.includes('s')) h = Math.max(MIN_H, s.h + dy)
    if (s.edge.includes('w')) {
      w = Math.max(MIN_W, s.w - dx)
      x = s.x + (s.w - w)
    }
    if (s.edge.includes('n')) {
      h = Math.max(MIN_H, s.h - dy)
      y = Math.max(0, s.y + (s.h - h))
    }
    setLive({ x, y, w, h })
  }
  const onEdgeUp = () => {
    startRef.current = null
    setInteracting(false)
    if (live) dispatch({ t: 'rect', id: win.id, rect: live })
    setLive(null)
  }

  useEffect(() => {
    if (focused) return
    setSnap(null)
  }, [focused])

  const edges: [Edge, string][] = [
    ['n', 'top-0 left-2 right-2 h-1.5 cursor-ns-resize'],
    ['s', 'bottom-0 left-2 right-2 h-1.5 cursor-ns-resize'],
    ['e', 'right-0 top-2 bottom-2 w-1.5 cursor-ew-resize'],
    ['w', 'left-0 top-2 bottom-2 w-1.5 cursor-ew-resize'],
    ['ne', 'right-0 top-0 h-3 w-3 cursor-nesw-resize'],
    ['nw', 'left-0 top-0 h-3 w-3 cursor-nwse-resize'],
    ['se', 'right-0 bottom-0 h-3 w-3 cursor-nwse-resize'],
    ['sw', 'left-0 bottom-0 h-3 w-3 cursor-nesw-resize'],
  ]

  return (
    <>
      {snap && (
        <div
          className="pointer-events-none absolute z-[9998] rounded-xl border-2 border-cyan/60 bg-cyan/10 backdrop-blur-sm transition-all"
          style={snap === 'max' ? { inset: 6 } : snap === 'left' ? { left: 6, top: 6, bottom: 6, width: area.w / 2 - 12 } : { right: 6, top: 6, bottom: 6, width: area.w / 2 - 12 }}
        />
      )}
      <motion.div
        role="dialog"
        aria-label={win.title}
        onPointerDownCapture={focus}
        initial={{ opacity: 0, scale: 0.92, y: 20 }}
        animate={win.min ? { opacity: 0, scale: 0.6, y: area.h * 0.6 } : { opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.15 } }}
        transition={{ type: 'spring', stiffness: 420, damping: 34, mass: 0.6 }}
        className={clsx(
          'absolute flex flex-col overflow-hidden border shadow-[0_30px_80px_-20px_rgba(0,0,0,.85)]',
          maxed ? 'rounded-none' : 'rounded-xl',
          focused ? 'border-white/20' : 'border-white/10',
          dark ? 'bg-[#0d0f18]/95 text-ink backdrop-blur-2xl' : 'bg-white text-slate-900',
          win.min ? 'pointer-events-none' : 'pointer-events-auto',
          !interacting && !maxed && 'transition-[left,top,width,height] duration-200',
        )}
        style={{ left: r.x, top: r.y, width: r.w, height: r.h, zIndex: win.z, visibility: win.min ? 'hidden' : undefined, transitionProperty: interacting ? 'none' : undefined }}
      >
        {/* Title bar */}
        <div
          className={clsx('flex h-10 shrink-0 select-none items-center gap-2 pl-3', focused ? 'bg-white/[0.06]' : 'bg-white/[0.02]', !small && 'cursor-default')}
          onPointerDown={onTitleDown}
          onPointerMove={onTitleMove}
          onPointerUp={onTitleUp}
          onDoubleClick={(e) => {
            if ((e.target as HTMLElement).closest('button') || small) return
            dispatch({ t: 'toggleMax', id: win.id, area: { x: 0, y: 0, w: area.w, h: area.h } })
          }}
          style={{ touchAction: 'none' }}
        >
          <span className="grid h-5 w-5 shrink-0 place-items-center">{icon}</span>
          <span className={clsx('flex-1 truncate text-xs', focused ? 'text-white' : 'text-mute')}>{win.title}</span>
          <div className="flex h-full">
            <button className="grid h-full w-11 place-items-center text-ink/80 hover:bg-white/10" aria-label="Minimise" onClick={() => dispatch({ t: 'min', id: win.id })}>
              <Minus size={15} />
            </button>
            {!small && (
              <button className="grid h-full w-11 place-items-center text-ink/80 hover:bg-white/10" aria-label={win.max ? 'Restore' : 'Maximise'} onClick={() => dispatch({ t: 'toggleMax', id: win.id, area: { x: 0, y: 0, w: area.w, h: area.h } })}>
                {win.max ? <Copy size={13} className="-scale-x-100" /> : <Square size={12} />}
              </button>
            )}
            <button
              className="grid h-full w-11 place-items-center text-ink/80 hover:bg-[#e81123] hover:text-white"
              aria-label="Close"
              onClick={() => {
                if (state.settings.sounds) playSound('close', state.settings.volume / 100)
                dispatch({ t: 'close', id: win.id })
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className={clsx('relative min-h-0 flex-1 overflow-hidden', bodyClassName)}>
          {children}
          {/* While dragging/resizing, block iframes from swallowing pointer events */}
          {interacting && <div className="absolute inset-0 z-50" />}
        </div>

        {!maxed &&
          edges.map(([edge, cls]) => (
            <div key={edge} className={clsx('absolute z-40', cls)} onPointerDown={onEdgeDown(edge)} onPointerMove={onEdgeMove} onPointerUp={onEdgeUp} style={{ touchAction: 'none' }} />
          ))}
      </motion.div>
    </>
  )
}
