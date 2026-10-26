import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Quote, Star } from 'lucide-react'
import { useEffect, useState } from 'react'
import { SectionHeading } from '../ui/Motion'
import { testimonials, testimonialsAreSamples } from '../../config/testimonials'

export function Testimonials() {
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const n = testimonials.length
  const go = (d: number) => setI((v) => (v + d + n) % n)

  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => setI((v) => (v + 1) % n), 5500)
    return () => clearInterval(t)
  }, [paused, n])

  // Sample reviews are never shown on the live site — add real ones in src/config/testimonials.ts
  if (n === 0 || (testimonialsAreSamples && !import.meta.env.DEV)) return null

  const t = testimonials[i]
  return (
    <section id="testimonials" className="cv-auto relative mx-auto max-w-5xl px-5 py-24 md:px-6 md:py-28">
      <SectionHeading align="center" eyebrow="Player reviews" title={<>Heard in the <span className="text-gradient">lobby</span></>} />
      {testimonialsAreSamples && (
        <p className="-mt-8 mb-6 text-center text-xs text-magenta">
          Preview only: sample reviews (hidden on the live site). Replace them with real customer reviews in src/config/testimonials.ts.
        </p>
      )}
      <div
        className="glass relative overflow-hidden px-6 py-12 md:px-16 md:py-16"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        aria-roledescription="carousel"
      >
        <Quote className="absolute left-6 top-6 h-14 w-14 text-cyan/15 md:left-10 md:top-10 md:h-20 md:w-20" />
        <div className="relative min-h-[200px] md:min-h-[170px]">
          <AnimatePresence mode="wait">
            <motion.blockquote
              key={i}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              onDragEnd={(_, info) => {
                if (info.offset.x < -60) go(1)
                if (info.offset.x > 60) go(-1)
              }}
              className="cursor-grab text-center active:cursor-grabbing"
              aria-live="polite"
            >
              <div className="mb-5 flex justify-center gap-1 text-cyan">
                {[...Array(5)].map((_, k) => (
                  <Star key={k} size={16} className="fill-current" />
                ))}
              </div>
              <p className="mx-auto max-w-3xl text-lg leading-relaxed text-white md:text-2xl">“{t.text}”</p>
              <footer className="mt-6">
                <p className="font-display text-sm font-bold uppercase tracking-[0.2em] text-white">{t.name}</p>
                <p className="mt-1 text-xs text-mute">{t.tag}</p>
              </footer>
            </motion.blockquote>
          </AnimatePresence>
        </div>
        <div className="mt-8 flex items-center justify-center gap-4">
          <button onClick={() => go(-1)} className="grid h-10 w-10 place-items-center rounded-full border border-white/15 text-white transition hover:border-cyan hover:text-cyan" aria-label="Previous review">
            <ChevronLeft size={18} />
          </button>
          <div className="flex gap-2">
            {testimonials.map((_, k) => (
              <button
                key={k}
                onClick={() => setI(k)}
                aria-label={`Show review ${k + 1}`}
                className={`h-1.5 rounded-full transition-all ${k === i ? 'w-8 bg-gradient-to-r from-cyan to-magenta' : 'w-3 bg-white/20'}`}
              />
            ))}
          </div>
          <button onClick={() => go(1)} className="grid h-10 w-10 place-items-center rounded-full border border-white/15 text-white transition hover:border-cyan hover:text-cyan" aria-label="Next review">
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </section>
  )
}
