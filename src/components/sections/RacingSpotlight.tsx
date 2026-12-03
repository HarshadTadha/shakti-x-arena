import { useRef, useState } from 'react'
import { useMotionValueEvent, useScroll } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Footprints, Gauge, RotateCw, Vibrate, Zap } from 'lucide-react'
import clsx from 'clsx'
import { ThreeMount } from '../three/ThreeMount'
import { Icon3D } from '../ui/Kit'
import { SmartImage } from '../ui/SmartImage'
import { media } from '../../config/media'
import { useSiteData } from '../../lib/SiteData'
import { zonePrice, zonePriceLabel } from '../../lib/pricing'
import { zoneMeta } from '../../lib/zoneMeta'

const STEPS = [
  { icon: <Vibrate size={26} />, title: 'Dual-motor force feedback', text: 'Feel grip loss, kerbs and road texture fight back through the rim.' },
  { icon: <RotateCw size={26} />, title: '900° of rotation', text: 'Lock-to-lock steering like a real car — hairpins and drifts feel natural.' },
  { icon: <Gauge size={26} />, title: 'Rev lights & paddles', text: 'Shift on the limit with paddle shifters and live rev indicators.' },
  { icon: <Footprints size={26} />, title: 'Three-pedal set', text: 'Throttle, clutch and a progressive brake for proper trail-braking.' },
]

/** Sticky, scroll-driven showcase of the G29-class PlayStation racing rig (desktop); stacked on phones. */
export function RacingSpotlight() {
  const root = useRef<HTMLElement>(null)
  const progress = useRef(0)
  const [step, setStep] = useState(0)
  const { zones, games } = useSiteData()
  const racing = zones.find((z) => zoneMeta(z).kind === 'racing')
  const racingPrice = racing ? zonePrice(racing, games) : null

  // CSS sticky + scroll progress: no JS pinning, so it can never overlap neighbouring sections
  const { scrollYProgress } = useScroll({ target: root, offset: ['start start', 'end end'] })
  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    progress.current = v
    const next = Math.min(STEPS.length - 1, Math.floor(v * STEPS.length))
    setStep((s) => (s === next ? s : next))
  })

  return (
    <>
    <section ref={root} id="racing" className="relative isolate bg-void lg:h-[240vh]">
      <div className="relative overflow-clip lg:sticky lg:top-0 lg:h-screen">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,150,255,.18),transparent_60%)]" />
        <div className="pointer-events-none absolute inset-0 grid-bg opacity-25 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
        <div className="relative mx-auto grid h-full max-w-7xl items-center gap-8 px-5 py-20 md:px-6 lg:grid-cols-[.9fr_1.1fr] lg:py-0">
          <div className="relative z-10">
            <span className="eyebrow">First time in Narol</span>
            <h2 className="mt-4 font-display text-4xl font-black uppercase leading-[0.95] text-white md:text-6xl">
              The <span className="text-brand">racing rig</span>
            </h2>
            <p className="mt-5 max-w-md text-ink/75">
              A PlayStation-edition <b className="text-white">Logitech G29</b> force-feedback wheel and pedal set, tuned for PS5 & PC
              racing. Scroll to take it for a spin.
            </p>

            <ol className="mt-8 space-y-3">
              {STEPS.map((s, i) => (
                <li
                  key={s.title}
                  className={clsx(
                    'group flex items-start gap-4 rounded-2xl border p-4 transition-all duration-500',
                    i === step ? 'border-cyan/50 bg-cyan/[0.07] shadow-[0_0_30px_rgba(0,229,255,.12)]' : 'border-white/5 bg-white/[0.02] lg:opacity-50',
                  )}
                >
                  <Icon3D size={50} color={i === step ? '#00E5FF' : '#2B6BFF'}>
                    {s.icon}
                  </Icon3D>
                  <div>
                    <h3 className="font-display text-sm font-extrabold uppercase tracking-wide text-white">{s.title}</h3>
                    <p className="mt-1 text-sm text-mute">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link to={racing ? `/book?zone=${racing.id}` : '/book'} className="btn-neon">
                <Zap size={16} /> Book the rig {racingPrice && racingPrice.min !== null && `· ${zonePriceLabel(racingPrice)}/hr`}
              </Link>
              <Link to={racing ? `/zones/${racing.slug}` : '/zones'} className="btn-ghost">
                Zone details
              </Link>
            </div>
          </div>

          <div className="relative aspect-square w-full lg:aspect-auto lg:h-[88vh]">
            <div className="absolute inset-[15%] rounded-full bg-cyan/15 blur-3xl" />
            <ThreeMount
              scene="rig"
              progress={progress}
              className="absolute inset-0"
              fallback={<SmartImage src={media.racing.wheel} alt="PlayStation racing wheel" wrapperClassName="absolute inset-6 rounded-3xl" />}
            />
            <span className="pointer-events-none absolute bottom-4 left-1/2 hidden -translate-x-1/2 rounded-full border border-white/10 bg-void/70 px-4 py-1.5 font-[family-name:var(--font-tech)] text-[10px] tracking-[0.3em] text-mute backdrop-blur lg:block">
              KEEP SCROLLING
            </span>
          </div>
        </div>
      </div>

    </section>

      {/* Real photos strip */}
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-3 px-5 pb-16 md:grid-cols-4 md:px-6">
        {[media.racing.wheelClose, media.racing.pedals, media.racing.cockpit, media.racing.driver].map((src, i) => (
          <SmartImage key={src} src={src} alt={['Wheel close-up', 'Pedals', 'Racing cockpit', 'Driver on the rig'][i]} wrapperClassName="aspect-[4/3] rounded-2xl border border-white/10" className="transition-transform duration-700 hover:scale-110" />
        ))}
      </div>
    </>
  )
}
