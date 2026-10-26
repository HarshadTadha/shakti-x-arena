/**
 * ─────────────────────────────────────────────────────────────
 *  ALL IMAGE & VIDEO URLS LIVE HERE.
 *  Swap any URL for a photo of your own cafe later — put files in
 *  /public/media/ and use e.g. '/media/racing-rig.webp'.
 *  Unsplash/Pexels URLs are auto-served as compressed WebP/AVIF.
 * ─────────────────────────────────────────────────────────────
 */

const u = (id: string, w = 1000) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=75`
const px = (id: number, w = 1000) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}`

const base = import.meta.env.BASE_URL

export const brand = {
  logoFull: `${base}brand/logo-full.webp`,
  emblem: `${base}brand/emblem.webp`,
  emblemSmall: `${base}brand/emblem-160.webp`,
  wordmark: `${base}brand/wordmark-440.webp`,
}

export const media = {
  hero: {
    // Pexels video — "Gaming computers set up in an arcade" (free licence)
    videoSd: 'https://videos.pexels.com/video-files/7914779/7914779-sd_960_540_30fps.mp4',
    video: 'https://videos.pexels.com/video-files/7914779/7914779-hd_1920_1080_30fps.mp4',
    poster: 'https://images.pexels.com/videos/7914779/pexels-photo-7914779.jpeg?auto=compress&cs=tinysrgb&w=1280',
  },

  zones: {
    pc: u('photo-1593305841991-05c297ba4575'),
    racing: px(13251232),
    ps5Single: u('photo-1607853202273-797f1c22a38e'),
    ps5Multi: u('photo-1635048424329-a9bfb146d7aa'),
  },

  /** Racing rig photos (PlayStation-compatible wheel + pedals). Replace with photos of YOUR G29 rig. */
  racing: {
    wheel: px(13251232),
    wheelClose: px(9787473),
    pedals: px(9787476),
    pedals2: px(9787475),
    cockpit: px(18966450),
    driver: px(28993110),
  },

  why: {
    pcs: u('photo-1616588589676-62b3bd4ff6d2', 1400),
    wheel: px(9787473, 1200),
    ps5: u('photo-1606144042614-b2417e99c4e3', 1000),
    comfort: u('photo-1542751371-adc38448a05e', 1000),
    crew: u('photo-1558008258-7ff8888b42b0', 1000),
  },

  pageHeroes: {  // shown faded behind page titles, so 1400px is plenty
    zones: u('photo-1633545495735-25df17fb9f31', 1400),
    games: u('photo-1534423861386-85a16f5d13fd', 1400),
    pricing: u('photo-1696710257827-75e2e5954059', 1400),
    gallery: u('photo-1542751371-adc38448a05e', 1400),
    about: u('photo-1558008258-7ff8888b42b0', 1400),
    contact: u('photo-1616588589676-62b3bd4ff6d2', 1400),
    book: px(18966450, 1400),
  },

  banner: u('photo-1633545495735-25df17fb9f31', 1400),

  gallery: [
    { src: u('photo-1542751371-adc38448a05e', 700), alt: 'Gamer locked in on an RGB-lit PC battlestation', cat: 'PC', tall: true },
    { src: px(13251232, 700), alt: 'PlayStation racing wheel under purple light', cat: 'Racing' },
    { src: u('photo-1607853202273-797f1c22a38e', 700), alt: 'PS5 console and controller under blue light', cat: 'PS5' },
    { src: u('photo-1633545495735-25df17fb9f31', 700), alt: 'Rows of gaming stations', cat: 'Arena', tall: true },
    { src: px(9787476, 700), alt: 'Racing pedals glowing blue', cat: 'Racing' },
    { src: u('photo-1548686304-5c3be888a00b', 700), alt: 'Two friends battling it out on PC', cat: 'PC' },
    { src: u('photo-1696710257827-75e2e5954059', 700), alt: 'Gaming PC tower glowing in purple light', cat: 'PC' },
    { src: px(28993110, 700), alt: 'Driver mid-race on a sim rig', cat: 'Racing', tall: true },
    { src: u('photo-1635048424329-a9bfb146d7aa', 700), alt: 'Two controllers ready for a multiplayer match', cat: 'PS5' },
    { src: u('photo-1534423861386-85a16f5d13fd', 700), alt: 'Close-up of an FPS match on a high refresh monitor', cat: 'PC' },
    { src: px(9787473, 700), alt: 'Close-up of the steering wheel buttons', cat: 'Racing' },
    { src: u('photo-1606144042614-b2417e99c4e3', 700), alt: 'PS5 console with controller', cat: 'PS5', tall: true },
    { src: u('photo-1558008258-7ff8888b42b0', 700), alt: 'A group gaming together', cat: 'Arena' },
    { src: px(18966450, 700), alt: 'Racing cockpit setup', cat: 'Racing' },
    { src: u('photo-1616588589676-62b3bd4ff6d2', 700), alt: 'Neon gaming workspace', cat: 'Arena' },
  ],
} as const

export type MediaConfig = typeof media
