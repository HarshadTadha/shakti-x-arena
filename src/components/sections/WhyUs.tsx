import { Armchair, Cpu, Gauge, HeartHandshake, Users } from 'lucide-react'
import type { ReactNode } from 'react'
import clsx from 'clsx'
import { media } from '../../config/media'
import { Reveal, SectionHeading } from '../ui/Motion'
import { SmartImage } from '../ui/SmartImage'
import { LogoMark } from '../ui/Logo'
import { WheelIcon } from '../ui/Icons'

function Tile({
  className,
  img,
  icon,
  title,
  text,
  accent = '#00F0FF',
  children,
  delay = 0,
}: {
  className?: string
  img?: string
  icon: ReactNode
  title: string
  text: string
  accent?: string
  children?: ReactNode
  delay?: number
}) {
  return (
    <Reveal delay={delay} className={clsx('group', className)}>
      <div className="glass relative flex h-full min-h-[240px] flex-col justify-end overflow-hidden p-6 md:p-7">
        {img && (
          <>
            <SmartImage src={img} alt="" wrapperClassName="absolute inset-0 rounded-[1.25rem]" className="opacity-45 transition-transform duration-1000 group-hover:scale-105" />
            <div className="absolute inset-0 rounded-[1.25rem] bg-gradient-to-t from-void via-void/75 to-void/20" />
          </>
        )}
        <div
          className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full opacity-30 blur-3xl transition-opacity duration-500 group-hover:opacity-60"
          style={{ background: accent }}
        />
        {children}
        <div className="relative">
          <span className="mb-4 grid h-12 w-12 place-items-center rounded-xl border backdrop-blur" style={{ color: accent, borderColor: `${accent}55`, background: `${accent}12` }}>
            {icon}
          </span>
          <h3 className="font-display text-lg font-bold uppercase tracking-wide text-white md:text-xl">{title}</h3>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-ink/70">{text}</p>
        </div>
      </div>
    </Reveal>
  )
}

export function WhyUs() {
  return (
    <section id="why" className="cv-auto relative mx-auto max-w-7xl px-5 py-24 md:px-6 md:py-32">
      <SectionHeading
        eyebrow="Why SHAKTI X ARENA"
        title={
          <>
            Built different. <span className="text-gradient">Built for gamers.</span>
          </>
        }
        sub="We obsessed over the details so you can obsess over the game."
      />

      <div className="grid auto-rows-[minmax(240px,auto)] gap-4 md:grid-cols-6 md:gap-5">
        <Tile
          className="md:col-span-4 md:row-span-2"
          img={media.why.pcs}
          icon={<Cpu size={24} />}
          title="High-end gaming PCs"
          text="Powerful GPUs, high-refresh displays, mechanical keyboards and precise mice. Competitive shooters run buttery-smooth, open worlds look stunning — no lag, no excuses."
        >
          <div className="relative mb-auto flex flex-wrap gap-2">
            {['High FPS', 'Low latency', 'RGB everything'].map((t) => (
              <span key={t} className="rounded-full border border-cyan/30 bg-void/60 px-3 py-1 font-display text-[10px] tracking-[0.2em] text-cyan backdrop-blur">
                {t.toUpperCase()}
              </span>
            ))}
          </div>
        </Tile>
        <Tile
          className="md:col-span-2 md:row-span-2"
          img={media.why.wheel}
          icon={<WheelIcon size={24} />}
          accent="#A855F7"
          title="Logitech G29 racing wheel"
          text="PlayStation-edition G29 with force feedback, three pedals and paddle shifters. The closest you’ll get to a race seat in Narol."
          delay={0.1}
        />
        <Tile
          className="md:col-span-2"
          img={media.why.ps5}
          icon={<Users size={24} />}
          accent="#2B6BFF"
          title="PS5 single & multiplayer"
          text="Solo story epics or full-squad fighting and football nights."
        />
        <Tile
          className="md:col-span-2"
          img={media.why.comfort}
          icon={<Armchair size={24} />}
          title="Comfortable setup"
          text="Gaming chairs, cool air and a clean space for long sessions."
          delay={0.08}
        />
        <Tile
          className="md:col-span-2"
          icon={<HeartHandshake size={24} />}
          accent="#A855F7"
          title="Friendly staff"
          text="New to racing sims or PC controls? We’ll set you up and get you playing in minutes."
          delay={0.16}
        >
          <LogoMark size={130} glow className="pointer-events-none absolute -right-3 -top-3 animate-float opacity-90" />
        </Tile>
        <Tile
          className="md:col-span-6"
          icon={<Gauge size={24} />}
          accent="#00F0FF"
          title="Book online in under a minute"
          text="See live seats left for every hour, pick your game, get an instant booking code. Your seat is held — just show up and play."
        >
          <div className="relative mb-6 grid grid-cols-3 gap-2 md:absolute md:right-7 md:top-1/2 md:mb-0 md:w-[46%] md:-translate-y-1/2">
            {['4:00 PM · 6 left', '5:00 PM · 2 left', '6:00 PM · Full'].map((s, i) => (
              <span
                key={s}
                className={clsx(
                  'rounded-xl border px-3 py-3 text-center text-[11px] font-semibold md:text-xs',
                  i === 2 ? 'border-white/10 text-mute line-through' : i === 1 ? 'border-magenta/50 bg-magenta/10 text-white' : 'border-cyan/40 bg-cyan/10 text-white',
                )}
              >
                {s}
              </span>
            ))}
          </div>
        </Tile>
      </div>
    </section>
  )
}
