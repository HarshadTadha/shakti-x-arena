import { useEffect } from 'react'
import { Hero } from '../components/sections/Hero'
import { FirstInNarol } from '../components/sections/FirstInNarol'
import { Zones } from '../components/sections/Zones'
import { RacingSpotlight } from '../components/sections/RacingSpotlight'
import { GamesShowcase } from '../components/sections/Games'
import { PcTeaser } from '../components/sections/PcTeaser'
import { WhyUs } from '../components/sections/WhyUs'
import { Gallery } from '../components/sections/Gallery'
import { Testimonials } from '../components/sections/Testimonials'
import { StatsBand } from '../components/sections/Extras'
import { CTABand } from '../components/ui/Kit'
import { EnergyDivider } from '../components/ui/Motion'
import { Deferred } from '../components/ui/Deferred'

export default function Home() {
  useEffect(() => {
    document.title = "SHAKTI X ARENA — Narol's First PC & Racing Wheel Gaming Arena"
  }, [])

  return (
    <>
      <Hero />
      <FirstInNarol />
      <Zones />
      <Deferred minHeight={200}>
        <StatsBand />
      </Deferred>
      <Deferred minHeight={1800}>
        <RacingSpotlight />
      </Deferred>
      <Deferred minHeight={1400}>
        <GamesShowcase />
      </Deferred>
      <Deferred minHeight={1200}>
        <PcTeaser />
      </Deferred>
      <Deferred minHeight={1400}>
        <EnergyDivider />
        <WhyUs />
      </Deferred>
      <Deferred minHeight={1200}>
        <Gallery limit={6} />
        <Testimonials />
        <CTABand />
      </Deferred>
    </>
  )
}
