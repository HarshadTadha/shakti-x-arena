import { useEffect, useMemo, useRef, useState } from 'react'
import { animate, motion, useInView, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { ArrowRight, ChevronDown, MapPin, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import { media } from '../../config/media'
import { useSiteData } from '../../lib/SiteData'
import { Magnetic } from '../ui/Motion'
import { useIsMobile } from '../../hooks/useMedia'
import { scrollToId } from '../../lib/scroll'
import { site } from '../../config/site'
import { ThreeMount } from '../three/ThreeMount'
import { LogoMark } from '../ui/Logo'
import { SmartImage } from '../ui/SmartImage'

function Particles({ count }: { count: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas || count === 0) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let raf = 0
    let w = 0
    let h = 0
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const colors = ['0,229,255', '43,107,255', '168,85,247']
    const ps = Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 1.6 + 0.4,
      vy: -(Math.random() * 0.00035 + 0.0001),
      vx: (Math.random() - 0.5) * 0.0002,
      c: colors[Math.floor(Math.random() * 3)],
      a: Math.random() * 0.6 + 0.2,
    }))
    const resize = () => {
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)
    let visible = true
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
    io.observe(canvas)
    const draw = () => {
      raf = requestAnimationFrame(draw)
      if (!visible) return
      ctx.clearRect(0, 0, w, h)
      for (const p of ps) {
        p.x += p.vx
        p.y += p.vy
        if (p.y < -0.02) {
          p.y = 1.02
          p.x = Math.random()
        }
        ctx.beginPath()
        ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(${p.c},${p.a})`
        ctx.fill()
      }
    }
    draw()
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      window.removeEventListener('resize', resize)
    }
  }, [count])
  return <canvas ref={ref} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden />
}

export function CountUp({ to, suffix = '' }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const reduce = useReducedMotion()
  useEffect(() => {
    if (!inView || !ref.current) return
    if (reduce) {
      ref.current.textContent = `${to}${suffix}`
      return
    }
    const c = animate(0, to, {
      duration: 1.8,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        if (ref.current) ref.current.textContent = `${Math.round(v)}${suffix}`
      },
    })
    return () => c.stop()
  }, [inView, to, suffix, reduce])
  return <span ref={ref}>0{suffix}</span>
}

const headline = ["Narol's", 'First', 'PC', '&', 'Racing', 'Wheel', 'Gaming', 'Arena']

export function Hero() {
  const { zones, games } = useSiteData()
  const isMobile = useIsMobile()
  const reduce = useReducedMotion()
  const [videoOk, setVideoOk] = useState(true)
  const section = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end start'] })
  const yVideo = useTransform(scrollYProgress, [0, 1], ['0%', '25%'])
  const yContent = useTransform(scrollYProgress, [0, 1], ['0%', '35%'])
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, 0])

  const uniqueGames = useMemo(() => new Set(games.map((g) => g.name)).size, [games])
  const stats = [
    { value: zones.length, suffix: '', label: 'Gaming Zones' },
    { value: uniqueGames, suffix: '+', label: 'Top Titles' },
    { value: site.totalSeats, suffix: '+', label: 'Gaming Seats' },
  ]

  return (
    <section id="top" ref={section} className="noise relative isolate flex min-h-[100svh] items-center overflow-clip pb-16 pt-28 md:pt-32">
      <motion.div style={{ y: reduce ? 0 : yVideo }} className="absolute inset-0 -z-20">
        {videoOk && !reduce && !isMobile ? (
          <video
            className="graded h-full w-full object-cover opacity-45"
            poster={media.hero.poster}
            autoPlay
            muted
            loop
            playsInline
            preload="none"
            onError={() => setVideoOk(false)}
            aria-hidden
          >
            <source src={media.hero.videoSd} type="video/mp4" />
            <source src={media.hero.video} type="video/mp4" />
          </video>
        ) : (
          <SmartImage src={media.hero.poster} alt="" priority wrapperClassName="h-full w-full" className="opacity-45" />
        )}
      </motion.div>
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,rgba(0,150,255,.28),transparent_55%),linear-gradient(180deg,rgba(7,7,12,.5)_0%,rgba(7,7,12,.75)_55%,#07070C_100%)]" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-void via-void/70 to-transparent" />
      <div
        className="absolute inset-x-0 bottom-0 -z-10 h-[55%] grid-bg opacity-60 [mask-image:linear-gradient(to_top,black,transparent)]"
        style={{ transform: 'perspective(600px) rotateX(55deg)', transformOrigin: 'bottom' }}
      />
      {!reduce && !isMobile && <Particles count={36} />}
      <div className="pointer-events-none absolute -left-40 top-1/3 -z-10 h-96 w-96 rounded-full bg-cyan/20 blur-[120px]" />
      <div className="pointer-events-none absolute -right-20 top-10 -z-10 h-[28rem] w-[28rem] rounded-full bg-purple/20 blur-[140px]" />

      <motion.div style={{ y: reduce ? 0 : yContent, opacity: fade }} className="mx-auto grid w-full max-w-7xl items-center gap-6 px-5 md:px-6 lg:grid-cols-[1.1fr_.9fr]">
        <div className="relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="mb-6 inline-flex items-center gap-3 rounded-full border border-cyan/30 bg-cyan/[0.06] py-1.5 pl-1.5 pr-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-cyan backdrop-blur"
          >
            <LogoMark size={26} />
            First time in Narol
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan" />
            </span>
          </motion.div>

          <h1 className="font-display text-[2.3rem] font-black uppercase leading-[0.98] tracking-tight text-white sm:text-6xl lg:text-[4.4rem]" style={{ perspective: 800 }}>
            {headline.map((w, i) => (
              <span key={i} className="inline-block overflow-hidden pb-1 align-bottom">
                <motion.span
                  className={`inline-block ${['Racing', 'Wheel'].includes(w) ? 'text-gradient-anim' : ''}`}
                  initial={reduce ? false : { y: '110%', rotateX: -70 }}
                  animate={{ y: '0%', rotateX: 0 }}
                  transition={{ duration: 0.7, delay: i * 0.04, ease: [0.16, 1, 0.3, 1] }}
                >
                  {w}&nbsp;
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.p initial={false} className="mt-6 max-w-xl text-base leading-relaxed text-ink/75 md:text-lg">
            High-refresh PC rigs, a <span className="text-white">Logitech G29</span> force-feedback racing wheel with pedals, and PS5 lounges for solo epics and squad
            battles. Walk in, plug in, power up — from just <span className="font-semibold text-white">₹100/hour</span>.
          </motion.p>

          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.5 }} className="mt-9 flex flex-wrap items-center gap-3">
            <Magnetic>
              <Link to="/book" className="btn-neon">
                <Zap size={16} strokeWidth={2.5} /> Book Now
              </Link>
            </Magnetic>
            <Magnetic>
              <Link to="/zones" className="btn-ghost">
                Explore Zones <ArrowRight size={16} />
              </Link>
            </Magnetic>
          </motion.div>

          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }} className="mt-6 flex items-center gap-2 text-xs text-mute">
            <MapPin size={14} className="text-cyan" /> Opp. Karnavati 3, Narolgam, Ahmedabad
          </motion.p>

          <motion.dl initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 0.5 }} className="mt-10 grid max-w-lg grid-cols-3 gap-3">
            {stats.map((s) => (
              <div key={s.label} className="glass-soft shine px-4 py-4">
                <dt className="sr-only">{s.label}</dt>
                <dd className="font-[family-name:var(--font-tech)] text-2xl font-black text-white md:text-3xl">
                  <CountUp to={s.value} suffix={s.suffix} />
                </dd>
                <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-mute md:text-[11px]">{s.label}</p>
              </div>
            ))}
          </motion.dl>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4, duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
          className="relative order-first mx-auto aspect-square w-full max-w-[330px] sm:max-w-[420px] lg:order-none lg:max-w-none"
        >
          <div className="absolute inset-[12%] rounded-full bg-[conic-gradient(from_0deg,#00E5FF33,#2B6BFF33,#A855F733,#00E5FF33)] blur-3xl" />
          <div className="absolute inset-[5%] rounded-full border border-cyan/15 animate-spin-slow [border-style:dashed]" />
          <div className="absolute inset-[15%] rounded-full border border-blue/20" />
          <ThreeMount
            scene="hero"
            className="absolute inset-0"
            fallback={
              <div className="absolute inset-0 grid place-items-center">
                <LogoMark size={240} glow className="animate-float" />
              </div>
            }
          />
          <span className="pointer-events-none absolute bottom-[4%] left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-full border border-white/10 bg-void/60 px-3 py-1 font-[family-name:var(--font-tech)] text-[10px] tracking-[0.25em] text-mute backdrop-blur md:block">
            MOVE YOUR MOUSE TO STEER
          </span>
        </motion.div>
      </motion.div>

      <button
        onClick={() => scrollToId('first-in-narol')}
        className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-1 text-[10px] uppercase tracking-[0.3em] text-mute md:flex"
        aria-label="Scroll down"
      >
        Scroll
        <ChevronDown size={18} className="animate-bounce text-cyan" />
      </button>
    </section>
  )
}
