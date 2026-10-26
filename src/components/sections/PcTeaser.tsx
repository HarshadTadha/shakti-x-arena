import { motion, useScroll, useTransform } from 'framer-motion'
import { AppWindow, Gamepad2, Monitor, MousePointer2, Power } from 'lucide-react'
import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { useSiteData } from '../../lib/SiteData'
import { brand } from '../../config/media'
import { GameCover } from '../ui/GameImage'
import { SectionHeading } from '../ui/Motion'
import { Icon3D } from '../ui/Kit'

/** Home-page teaser for the in-browser virtual gaming PC. */
export function PcTeaser() {
  const { games } = useSiteData()
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const rotX = useTransform(scrollYProgress, [0, 0.5, 1], [22, 0, -10])
  const scale = useTransform(scrollYProgress, [0, 0.5], [0.88, 1])
  const icons = Array.from(new Map(games.map((g) => [g.name, g])).values()).slice(0, 10)

  return (
    <section ref={ref} className="relative overflow-clip py-24 md:py-32">
      <div className="pointer-events-none absolute left-1/2 top-1/3 h-[30rem] w-[60rem] -translate-x-1/2 rounded-full bg-blue/15 blur-[140px]" />
      <div className="relative mx-auto max-w-7xl px-5 md:px-6">
        <SectionHeading
          align="center"
          eyebrow="New · Try it in your browser"
          title={
            <>
              Boot up the <span className="text-gradient">arena PC</span>
            </>
          }
          sub="A full virtual gaming PC — boot screen, desktop, Start menu, windows you can drag, resize, minimise and close — with every game in our library and its official intro trailer."
        />

        <motion.div style={{ rotateX: rotX, scale, transformPerspective: 1400 }} className="mx-auto max-w-5xl">
          {/* Monitor */}
          <div className="rounded-[1.4rem] border border-white/15 bg-gradient-to-b from-[#1b1f2b] to-[#0b0d14] p-2.5 shadow-[0_50px_120px_-30px_rgba(0,140,255,.45)] md:p-3.5">
            <Link to="/virtual-pc" className="group relative block aspect-video overflow-hidden rounded-xl bg-black" aria-label="Launch the virtual PC">
              <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 50% 40%, #0b3a7a 0%, #061a3a 40%, #04060f 80%)' }} />
              <div className="absolute inset-0 grid-bg opacity-25" />
              <img src={brand.emblem} alt="" className="absolute left-1/2 top-[42%] w-[24%] -translate-x-1/2 -translate-y-1/2 opacity-90 drop-shadow-[0_0_40px_rgba(0,200,255,.6)]" />
              {/* desktop icons */}
              <div className="absolute left-[2%] top-[4%] grid grid-flow-col grid-rows-5 gap-[1.2vw] md:gap-3">
                {icons.map((g) => (
                  <span key={g.id} className="relative block h-[4.2vw] w-[4.2vw] max-h-11 max-w-11 overflow-hidden rounded-md ring-1 ring-white/20">
                    <GameCover name={g.name} small className="absolute inset-0" />
                  </span>
                ))}
              </div>
              {/* a fake window */}
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.95 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.4, duration: 0.7 }}
                className="absolute right-[6%] top-[12%] w-[46%] overflow-hidden rounded-lg border border-white/15 bg-[#0d0f18]/95 shadow-2xl"
              >
                <div className="flex h-5 items-center gap-1.5 bg-white/5 px-2 md:h-6">
                  <span className="text-[7px] text-white/70 md:text-[9px]">SHAKTIX Launcher</span>
                  <span className="ml-auto flex gap-1.5 text-[8px] text-white/50">— ▢ ✕</span>
                </div>
                <div className="grid grid-cols-4 gap-1 p-1.5 md:gap-1.5 md:p-2">
                  {icons.slice(0, 8).map((g) => (
                    <span key={g.id} className="relative block aspect-[3/4] overflow-hidden rounded">
                      <GameCover name={g.name} small className="absolute inset-0" />
                    </span>
                  ))}
                </div>
              </motion.div>
              {/* taskbar */}
              <div className="absolute inset-x-0 bottom-0 flex h-[7%] items-center justify-center gap-[1%] border-t border-white/10 bg-black/60 backdrop-blur">
                {[0, 1, 2, 3, 4].map((i) => (
                  <span key={i} className={`h-[60%] w-[2.2%] rounded ${i === 0 ? 'bg-cyan/80' : 'bg-white/25'}`} />
                ))}
              </div>
              {/* hover CTA */}
              <span className="absolute inset-0 grid place-items-center bg-black/0 transition group-hover:bg-black/50">
                <span className="flex scale-90 items-center gap-2 rounded-full bg-cyan px-6 py-3 font-display text-sm font-black uppercase tracking-wider text-black opacity-0 shadow-[0_0_40px_rgba(0,229,255,.6)] transition group-hover:scale-100 group-hover:opacity-100">
                  <Power size={18} /> Power on
                </span>
              </span>
            </Link>
          </div>
          <div className="mx-auto h-10 w-28 bg-gradient-to-b from-[#1b1f2b] to-[#0b0d14] [clip-path:polygon(20%_0,80%_0,100%_100%,0_100%)]" />
          <div className="mx-auto h-2 w-64 rounded-full bg-[#1b1f2b] shadow-[0_10px_30px_rgba(0,0,0,.6)]" />
        </motion.div>

        <div className="mx-auto mt-14 grid max-w-4xl gap-4 sm:grid-cols-3">
          {[
            { icon: <Gamepad2 size={24} />, t: 'Launch any game', d: 'Watch its official intro, then explore its main menu.' },
            { icon: <AppWindow size={24} />, t: 'Real window controls', d: 'Drag, resize, snap, minimise, maximise and close.' },
            { icon: <MousePointer2 size={24} />, t: 'Feels like a real PC', d: 'Start menu, File Explorer, Settings, Notepad and more.' },
          ].map((f) => (
            <div key={f.t} className="group glass-soft flex gap-4 p-4">
              <Icon3D size={48}>{f.icon}</Icon3D>
              <div>
                <p className="font-display text-sm font-extrabold uppercase text-white">{f.t}</p>
                <p className="mt-1 text-xs text-mute">{f.d}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-10 flex justify-center">
          <Link to="/virtual-pc" className="btn-neon">
            <Monitor size={16} /> Boot the virtual PC
          </Link>
        </div>
      </div>
    </section>
  )
}
