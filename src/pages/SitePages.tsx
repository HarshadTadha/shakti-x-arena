import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Zap } from 'lucide-react'
import { PageHero, CTABand } from '../components/ui/Kit'
import { ZoneRows, PriceCalculator, FAQ, Values, StatsBand, WhatsAppForm } from '../components/sections/Extras'
import { GamesGrid } from '../components/sections/Games'
import { FeaturedGames } from '../components/sections/FeaturedGames'
import { PcTeaser } from '../components/sections/PcTeaser'
import { Pricing } from '../components/sections/Pricing'
import { Gallery } from '../components/sections/Gallery'
import { WhyUs } from '../components/sections/WhyUs'
import { Contact } from '../components/sections/Contact'
import { FirstInNarol } from '../components/sections/FirstInNarol'
import { Testimonials } from '../components/sections/Testimonials'
import { Reveal } from '../components/ui/Motion'
import { media, brand } from '../config/media'
import { useSiteData } from '../lib/SiteData'

function useTitle(t: string) {
  useEffect(() => {
    document.title = `${t} — SHAKTI X ARENA`
  }, [t])
}

const home = { label: 'Home', to: '/' }

export function ZonesPage() {
  useTitle('Gaming Zones')
  return (
    <>
      <PageHero
        eyebrow="Choose your battlefield"
        title="Four zones."
        accent="One arena."
        image={media.pageHeroes.zones}
        crumbs={[home, { label: 'Zones' }]}
        sub="PC battlestations, a Logitech G29 racing rig and two PS5 lounges — each with its own vibe, price and game library."
      >
        <Link to="/book" className="btn-neon">
          <Zap size={16} /> Book a Slot
        </Link>
      </PageHero>
      <ZoneRows />
      <CTABand title="Found your zone?" />
    </>
  )
}

export function GamesPage() {
  useTitle('Games')
  const { games } = useSiteData()
  return (
    <>
      <PageHero
        eyebrow="The game library"
        title="Pick your"
        accent="poison."
        image={media.pageHeroes.games}
        crumbs={[home, { label: 'Games' }]}
        sub={`${new Set(games.map((g) => g.name)).size}+ titles across PC, racing and PS5 — from tactical shooters to wheel-to-wheel racing and late-night fighting tournaments. Hover any card to flip it.`}
      />
      <FeaturedGames className="pt-14" />
      <GamesGrid />
      <PcTeaser />
      <CTABand title="Got your game?" sub="Pick it while booking and we’ll have it loaded and ready when you arrive." />
    </>
  )
}

export function PricingPage() {
  useTitle('Pricing')
  return (
    <>
      <PageHero
        eyebrow="Simple hourly pricing"
        title="Pay by the hour."
        accent="Play like a pro."
        image={media.pageHeroes.pricing}
        crumbs={[home, { label: 'Pricing' }]}
        sub="No memberships, no hidden charges. Price is per seat, per hour — pick a slot, pay at the counter, play."
      />
      <Pricing heading={false} />
      <PriceCalculator />
      <FAQ />
      <CTABand />
    </>
  )
}

export function GalleryPage() {
  useTitle('Gallery')
  return (
    <>
      <PageHero
        eyebrow="Inside the arena"
        title="Lights. Rigs."
        accent="Action."
        image={media.pageHeroes.gallery}
        crumbs={[home, { label: 'Gallery' }]}
        sub="A look at the rigs, the racing wheel and the lounges. Tag @shaktixarena in your photos to get featured."
      />
      <Gallery filters heading={false} />
      <CTABand title="Your turn in the frame." />
    </>
  )
}

export function AboutPage() {
  useTitle('About')
  return (
    <>
      <PageHero
        eyebrow="Our story"
        title="Built for"
        accent="Narol."
        image={media.pageHeroes.about}
        crumbs={[home, { label: 'About' }]}
        sub="SHAKTI means power. We built an arena where anyone in Narol can feel it — on a real racing wheel, a high-refresh PC or a big-screen PS5."
      />
      <section className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 md:px-6 lg:grid-cols-2">
        <Reveal>
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-cyan/15 blur-3xl" />
            <img src={brand.logoFull} alt="SHAKTI X ARENA — Play · Compete · Connect" className="relative mx-auto w-full max-w-xl animate-float" width={1600} height={490} />
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <span className="eyebrow">First time in Narol</span>
          <h2 className="mt-4 font-display text-3xl font-black uppercase leading-tight text-white md:text-5xl">
            No more travelling across the city to <span className="text-gradient">game properly.</span>
          </h2>
          <Prose>
            Narol never had a real gaming arena — just the odd console in a corner. So we built one: serious PCs, a PlayStation-edition Logitech G29 racing
            wheel with pedals, and PS5 setups for both solo stories and squad battles.
          </Prose>
          <Prose>
            Everything is maintained daily, booking takes under a minute, and our staff are gamers too — happy to help a first-timer find the racing line or
            set up a quick tournament for your crew.
          </Prose>
        </Reveal>
      </section>
      <Values />
      <StatsBand />
      <WhyUs />
      <FirstInNarol />
      <Testimonials />
      <CTABand />
    </>
  )
}

export function ContactPage() {
  useTitle('Contact')
  return (
    <>
      <PageHero
        eyebrow="Find the arena"
        title="Pull up."
        accent="Power on."
        image={media.pageHeroes.contact}
        crumbs={[home, { label: 'Contact' }]}
        sub="Right opposite Karnavati 3 in Narolgam. Call, WhatsApp or just walk in — but booking guarantees your seat."
      />
      <Contact heading={false} />
      <section className="relative mx-auto grid max-w-7xl gap-6 px-5 pb-10 md:px-6 lg:grid-cols-2">
        <Reveal>
          <WhatsAppForm />
        </Reveal>
        <Reveal delay={0.1}>
          <FAQ
            items={[
              { q: 'Is parking available?', a: 'Ask us on WhatsApp for the best parking spot near Rashmi South Park before you come.' },
              { q: 'Can I book for a group or birthday?', a: 'Yes — book multiple seats in the same slot, or WhatsApp us and we’ll plan a group session.' },
              { q: 'How do I find you?', a: 'Rashmi South Park, 54, opposite Karnavati 3, Narolgam. Tap “Get Directions” on the map above.' },
            ]}
          />
        </Reveal>
      </section>
    </>
  )
}

function Prose({ children }: { children: ReactNode }) {
  return <p className="mt-5 leading-relaxed text-ink/75">{children}</p>
}
