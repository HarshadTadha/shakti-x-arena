import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Zap } from 'lucide-react'
import { media } from '../../config/media'
import { SmartImage } from '../ui/SmartImage'
import { LogoMark } from '../ui/Logo'

const words = ['First in Narol', 'PC Gaming', 'Steering Wheel Racing', 'PS5 Single Player', 'PS5 Multiplayer', 'Book Online']

/** "First time in Narol" banner. Uses Framer Motion only (no GSAP) so it can't flicker or stay hidden. */
export function FirstInNarol() {
  const root = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: root, offset: ['start end', 'end start'] })
  const bgY = useTransform(scrollYProgress, [0, 1], ['-8%', '8%'])

  const line = {
    hidden: { y: '105%' },
    show: (i: number) => ({ y: '0%', transition: { duration: 0.9, delay: 0.1 + i * 0.12, ease: [0.16, 1, 0.3, 1] as const } }),
  }

  return (
    <section id="first-in-narol" ref={root} className="relative overflow-clip py-20 md:py-28">
      {/* Marquee strip (flat, no rotation/blur so text stays crisp) */}
      <div className="relative border-y border-cyan/25 bg-gradient-to-r from-cyan/10 via-blue/15 to-purple/10 py-4">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-void to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-void to-transparent" />
        <div className="flex w-max animate-marquee gap-10 whitespace-nowrap will-change-transform">
          {[...words, ...words, ...words, ...words].map((w, i) => (
            <span key={i} className="flex items-center gap-10 font-display text-lg font-black uppercase tracking-wider text-white md:text-2xl">
              {w}
              <Zap size={20} className="fill-cyan text-cyan" />
            </span>
          ))}
        </div>
      </div>

      <div className="mx-auto mt-14 max-w-7xl px-5 md:mt-20 md:px-6">
        <div className="clip-corner relative overflow-hidden rounded-3xl border border-white/10">
          <motion.div style={{ y: reduce ? 0 : bgY }} className="absolute -inset-y-[10%] inset-x-0">
            <SmartImage src={media.banner} alt="" wrapperClassName="h-full w-full" className="opacity-40" />
          </motion.div>
          <div className="absolute inset-0 bg-gradient-to-r from-void via-void/85 to-void/40" />
          <div className="absolute inset-0 grid-bg opacity-30" />
          <div className="absolute inset-y-0 left-0 w-px bg-gradient-to-b from-transparent via-cyan to-transparent" />

          <div className="relative grid items-center gap-10 px-6 py-12 md:grid-cols-[1fr_auto] md:px-14 md:py-16">
            <div>
              <span className="eyebrow">Only at SHAKTI X ARENA</span>
              <motion.h2
                initial={reduce ? 'show' : 'hidden'}
                whileInView="show"
                viewport={{ once: true, margin: '-80px' }}
                className="mt-5 font-display text-4xl font-black uppercase leading-[1] tracking-tight text-white sm:text-5xl md:text-6xl"
              >
                <span className="block overflow-hidden pb-1">
                  <motion.span custom={0} variants={line} className="block">
                    First time
                  </motion.span>
                </span>
                <span className="block overflow-hidden pb-1">
                  <motion.span custom={1} variants={line} className="block text-gradient">
                    in Narol.
                  </motion.span>
                </span>
              </motion.h2>
              <motion.p
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.35, duration: 0.7 }}
                className="mt-6 max-w-xl text-base leading-relaxed text-ink/75 md:text-lg"
              >
                No more travelling across the city for a real gaming setup. Narol now has its own arena — serious PC rigs and a
                <span className="text-white"> Logitech G29 racing wheel </span>
                that makes every corner feel real. Built for the neighbourhood, priced for the neighbourhood.
              </motion.p>
              <Link to="/book" className="btn-neon mt-8">
                <Zap size={16} /> Claim your slot
              </Link>
            </div>
            <motion.div
              initial={{ opacity: 0, scale: 0.7, rotate: -12 }}
              whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
              viewport={{ once: true }}
              transition={{ type: 'spring', stiffness: 120, damping: 14, delay: 0.2 }}
              className="relative mx-auto grid h-48 w-48 place-items-center md:h-60 md:w-60"
            >
              <div className="absolute inset-0 rounded-full border border-cyan/30" />
              <div className="absolute inset-4 rounded-full border border-dashed border-cyan/25 animate-spin-slow" />
              <div className="absolute inset-10 rounded-full bg-blue/30 blur-2xl" />
              <LogoMark size={150} glow className="relative" />
              <span className="absolute -bottom-2 rounded-full border border-white/10 bg-void/80 px-4 py-1.5 font-[family-name:var(--font-tech)] text-[10px] tracking-[0.3em] text-cyan">
                POWER ON
              </span>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  )
}
