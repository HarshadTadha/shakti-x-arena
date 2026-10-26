import { media } from '../config/media'
import type { Zone, ZoneKind } from './types'

export interface ZoneMeta {
  kind: ZoneKind
  label: string
  accent: string
  accent2: string
  image: string
  tagline: string
  perks: string[]
  /** Longer selling points for the zone detail page */
  features: { title: string; text: string }[]
}

const META: Record<ZoneKind, Omit<ZoneMeta, 'kind'>> = {
  pc: {
    label: 'PC',
    accent: '#00F0FF',
    accent2: '#2B6BFF',
    image: media.zones.pc,
    tagline: 'Frames. Flicks. Clutches.',
    perks: ['High-refresh monitors', 'Mechanical keyboards', 'Pro gaming headsets'],
    features: [
      { title: 'High-refresh displays', text: 'Silky-smooth frames so every flick, spray and peek lands exactly where you aim.' },
      { title: 'Tournament peripherals', text: 'Mechanical keyboards, light gaming mice and closed-back headsets on every seat.' },
      { title: 'Ready-to-play library', text: 'Competitive shooters, battle royales and open worlds — installed, updated, waiting.' },
      { title: 'Squad seating', text: 'Book several seats in the same slot and sit together for 5-stacks and LAN-style sessions.' },
    ],
  },
  racing: {
    label: 'Racing',
    accent: '#38E8FF',
    accent2: '#A855F7',
    image: media.zones.racing,
    tagline: 'Feel the road. Own the apex.',
    perks: ['Logitech G29 wheel', 'Force feedback', 'Pedal set'],
    features: [
      { title: 'Logitech G29 wheel', text: 'A PlayStation & PC compatible racing wheel with a hand-stitched leather rim and paddle shifters.' },
      { title: 'Dual-motor force feedback', text: 'Feel grip loss, kerbs and road texture through the rim — not just on screen.' },
      { title: '900° lock-to-lock', text: 'Full steering rotation like a real car, so drifts and hairpins feel natural.' },
      { title: 'Three-pedal set', text: 'Throttle, brake and clutch with a progressive brake for proper trail-braking.' },
    ],
  },
  'ps5-single': {
    label: 'PS5 Single',
    accent: '#2B6BFF',
    accent2: '#00F0FF',
    image: media.zones.ps5Single,
    tagline: 'Your story. Big screen.',
    perks: ['DualSense haptics', 'Big screen', 'Solo epics'],
    features: [
      { title: 'Big-screen immersion', text: 'Cinematic story games on a large display with rich, punchy colour.' },
      { title: 'DualSense haptics', text: 'Feel every web-swing, axe-throw and engine rumble through the controller.' },
      { title: 'Comfy solo seat', text: 'Lean back and lose a few hours in a blockbuster adventure.' },
      { title: 'Save-friendly', text: 'Bring your PSN account and pick up exactly where you left off.' },
    ],
  },
  'ps5-multi': {
    label: 'PS5 Multiplayer',
    accent: '#A855F7',
    accent2: '#2B6BFF',
    image: media.zones.ps5Multi,
    tagline: 'Squad up. Trash talk. Repeat.',
    perks: ['Couch co-op & versus', 'Fighting & sports', 'Bring your crew'],
    features: [
      { title: 'Versus nights', text: 'Fighting games, wrestling and football — perfect for settling scores with friends.' },
      { title: 'Multiple controllers', text: 'Fully charged controllers ready so nobody waits for a turn.' },
      { title: 'Mini tournaments', text: 'Ask the staff to run a quick bracket for your group.' },
      { title: 'Lounge seating', text: 'Sofa-style seating built for loud, competitive couch sessions.' },
    ],
  },
  other: {
    label: 'Zone',
    accent: '#00F0FF',
    accent2: '#A855F7',
    image: media.banner,
    tagline: 'Level up your day.',
    perks: ['Premium setup', 'Comfortable seating', 'Friendly staff'],
    features: [
      { title: 'Premium setup', text: 'Quality hardware, maintained daily.' },
      { title: 'Comfortable seating', text: 'Built for long sessions.' },
    ],
  },
}

export function zoneKind(z: Pick<Zone, 'slug' | 'name'>): ZoneKind {
  const s = `${z.slug} ${z.name}`.toLowerCase()
  if (s.includes('racing') || s.includes('wheel')) return 'racing'
  if (s.includes('ps5') && (s.includes('multi') || s.includes('squad'))) return 'ps5-multi'
  if (s.includes('ps5') || s.includes('playstation')) return 'ps5-single'
  if (s.includes('pc')) return 'pc'
  return 'other'
}

export function zoneMeta(z: Zone): ZoneMeta {
  const kind = zoneKind(z)
  const m = META[kind]
  return { kind, ...m, image: z.image_url || m.image }
}
