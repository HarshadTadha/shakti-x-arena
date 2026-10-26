import { motion, useMotionValue, useSpring, useReducedMotion, type HTMLMotionProps } from 'framer-motion'
import { useRef, type ReactNode, type PointerEvent } from 'react'
import clsx from 'clsx'

export function Reveal({
  children,
  delay = 0,
  y = 28,
  className,
  ...rest
}: { children: ReactNode; delay?: number; y?: number; className?: string } & HTMLMotionProps<'div'>) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  )
}

/** Element drifts toward the cursor when hovered (desktop only). */
export function Magnetic({ children, strength = 0.35, className }: { children: ReactNode; strength?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 220, damping: 16, mass: 0.4 })
  const sy = useSpring(y, { stiffness: 220, damping: 16, mass: 0.4 })

  const onMove = (e: PointerEvent) => {
    if (reduce || e.pointerType !== 'mouse' || !ref.current) return
    const r = ref.current.getBoundingClientRect()
    x.set((e.clientX - (r.left + r.width / 2)) * strength)
    y.set((e.clientY - (r.top + r.height / 2)) * strength)
  }
  const reset = () => {
    x.set(0)
    y.set(0)
  }
  return (
    <motion.div ref={ref} style={{ x: sx, y: sy }} onPointerMove={onMove} onPointerLeave={reset} className={clsx('inline-block', className)}>
      {children}
    </motion.div>
  )
}

/** 3D tilt card that follows the pointer. */
export function Tilt({ children, className, max = 8 }: { children: ReactNode; className?: string; max?: number }) {
  const reduce = useReducedMotion()
  const rx = useMotionValue(0)
  const ry = useMotionValue(0)
  const gx = useMotionValue(50)
  const gy = useMotionValue(50)
  const srx = useSpring(rx, { stiffness: 160, damping: 18 })
  const sry = useSpring(ry, { stiffness: 160, damping: 18 })

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== 'mouse') return
    const r = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width
    const py = (e.clientY - r.top) / r.height
    ry.set((px - 0.5) * max * 2)
    rx.set(-(py - 0.5) * max * 2)
    gx.set(px * 100)
    gy.set(py * 100)
  }
  const reset = () => {
    rx.set(0)
    ry.set(0)
  }
  return (
    <motion.div
      onPointerMove={onMove}
      onPointerLeave={reset}
      style={{ rotateX: srx, rotateY: sry, transformPerspective: 1000, ['--gx' as string]: gx, ['--gy' as string]: gy }}
      className={clsx('[transform-style:preserve-3d]', className)}
    >
      {children}
    </motion.div>
  )
}

export function SectionHeading({
  eyebrow,
  title,
  sub,
  align = 'left',
}: {
  eyebrow: string
  title: ReactNode
  sub?: ReactNode
  align?: 'left' | 'center'
}) {
  return (
    <Reveal className={clsx('mb-12 max-w-3xl md:mb-16', align === 'center' && 'mx-auto text-center')}>
      <span className={clsx('eyebrow', align === 'center' && 'justify-center')}>{eyebrow}</span>
      <h2 className="mt-4 font-display text-3xl font-black uppercase leading-[1.05] tracking-tight text-white sm:text-4xl md:text-5xl">
        {title}
      </h2>
      {sub && <p className="mt-5 text-base leading-relaxed text-mute md:text-lg">{sub}</p>}
    </Reveal>
  )
}

/** Animated lightning line used between sections. */
export function EnergyDivider({ className }: { className?: string }) {
  return (
    <div className={clsx('relative mx-auto h-10 max-w-7xl px-6', className)} aria-hidden>
      <svg viewBox="0 0 1200 40" preserveAspectRatio="none" className="h-full w-full overflow-visible">
        <defs>
          <linearGradient id="ed-g" x1="0" x2="1">
            <stop offset="0" stopColor="#00F0FF" stopOpacity="0" />
            <stop offset=".3" stopColor="#00F0FF" />
            <stop offset=".55" stopColor="#2B6BFF" />
            <stop offset=".8" stopColor="#A855F7" />
            <stop offset="1" stopColor="#A855F7" stopOpacity="0" />
          </linearGradient>
        </defs>
        <motion.path
          d="M0 20 H470 L500 6 L520 32 L545 10 L565 28 L590 14 L610 20 H1200"
          fill="none"
          stroke="url(#ed-g)"
          strokeWidth="1.6"
          initial={{ pathLength: 0, opacity: 0 }}
          whileInView={{ pathLength: 1, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.6, ease: 'easeInOut' }}
          style={{ filter: 'drop-shadow(0 0 6px rgba(0,240,255,.7))' }}
        />
      </svg>
    </div>
  )
}
