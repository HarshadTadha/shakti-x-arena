/**
 * ─────────────────────────────────────────────────────────────
 *  OFFICIAL GAME ARTWORK & TRAILERS
 *
 *  The artwork for every game is saved in src/assets/games/<slug>/ and
 *  bundled into the site — so game art is served from YOUR OWN domain
 *  (fast, and it can't disappear or be blocked).
 *  To add a new game: add it to gameSources.json and run `npm run fetch:art`.
 *
 *  Load order for each image:
 *    1. the bundled copy in src/assets/games/<slug>/
 *    2. only if there's no bundled copy: the official image, then a wsrv.nl resized copy
 *  Each URL gets a few seconds; if it hangs the next one is tried.
 *  An image uploaded in Admin → Games always wins.
 *
 *  Game names, logos and artwork are trademarks / copyright of their
 *  respective owners and are shown only to tell customers which games are
 *  available at SHAKTI X ARENA.
 * ─────────────────────────────────────────────────────────────
 */
import sources from './gameSources.json'
import generated from './gameArt.generated.json'

interface Source {
  slug: string
  match: string
  steam?: number
  cover: string
  coverFromBanner?: boolean
  banner: string
  logo?: string
  youtube?: string
  mp4?: string
  genre: string
  developer: string
  color: string
}

export type GameMedia = Source

type Kind = 'cover' | 'thumb' | 'banner' | 'hero' | 'logo'
interface Generated extends Partial<Record<Kind, string>> {
  /** Current image URLs Steam returned at build time (Steam moves its files now and then). */
  src?: { cover?: string; coverWide?: string; banner?: string; logo?: string }
}
const local = generated as Record<string, Generated>
const LIST = (sources as { games: Source[] }).games.map((g) => ({ ...g, re: new RegExp(g.match, 'i') }))

export function gameMedia(name: string): GameMedia | null {
  return LIST.find((g) => g.re.test(name)) ?? null
}

/* ───────── Image candidates ───────── */

const DIMS: Record<Kind, string> = {
  thumb: 'w=160&h=240&fit=cover',
  cover: 'w=480&h=720&fit=cover',
  banner: 'w=1280&h=720&fit=cover',
  hero: 'w=1920&h=820&fit=cover',
  logo: 'w=520',
}

const STEAM_ALT = /^https:\/\/shared\.akamai\.steamstatic\.com\//

/**
 * Artwork bundled with the site: src/assets/games/<slug>/<kind>.webp.
 * Vite copies these into the build with a content hash, so they are served from your own
 * domain, cached properly, and can't go missing — no network needed at build or run time.
 */
const BUNDLED = import.meta.glob('../assets/games/*/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
const OWN: Record<string, Partial<Record<Kind, string>>> = {}
for (const [path, url] of Object.entries(BUNDLED)) {
  const m = path.match(/games\/([^/]+)\/(cover|thumb|banner|hero|logo)\.webp$/)
  if (m) (OWN[m[1]] ??= {})[m[2] as Kind] = url
}
function bundled(slug: string, kind: Kind): string | undefined {
  const own = OWN[slug]
  if (!own) return undefined
  // Thumb missing → use the cover; hero missing → use the banner (and vice versa).
  if (kind === 'thumb') return own.thumb ?? own.cover
  if (kind === 'cover') return own.cover ?? own.thumb
  if (kind === 'hero') return own.hero ?? own.banner
  if (kind === 'banner') return own.banner ?? own.hero
  return own.logo
}

function candidates(g: Source, kind: Kind): string[] {
  const isCover = kind === 'cover' || kind === 'thumb'
  const live = local[g.slug]?.src
  // [url, needs smart crop to portrait]
  const srcs: [string, boolean][] = []
  const add = (u: string | undefined, smart = false) => {
    if (u && !srcs.some(([x]) => x === u)) srcs.push([u, smart])
  }
  if (kind === 'logo') {
    add(live?.logo)
    add(g.logo)
  } else if (isCover) {
    add(live?.cover)
    add(g.cover, !!g.coverFromBanner)
    add(live?.coverWide, true)
    add(g.banner, true)
  } else {
    add(live?.banner)
    add(g.banner)
  }

  const out: string[] = []
  // 1. The copy bundled into the site (src/assets/games). Always there, served from your own domain.
  const own = bundled(g.slug, kind)
  if (own) {
    out.push(own)
    // Bundled file exists → only keep the plain original as a last resort. No third-party resizer,
    // so a blocked network can never leave a card stuck on a spinner.
    if (srcs[0]) out.push(srcs[0][0])
    return out
  }
  // 2. No bundled copy (e.g. a game added later): try the originals, then a resized copy.
  for (const [src, smart] of srcs) {
    const crop = isCover && smart ? '&a=attention' : ''
    out.push(src)
    out.push(`https://wsrv.nl/?url=${encodeURIComponent(src)}&${DIMS[kind]}${crop}&output=webp${kind === 'logo' ? '' : '&q=78'}`)
    // Same file on Steam's Cloudflare CDN, in case the Akamai one is slow or blocked.
    if (STEAM_ALT.test(src)) out.push(src.replace(STEAM_ALT, 'https://shared.cloudflare.steamstatic.com/'))
  }
  return out
}

/** Exported for the few places that need a raw URL (e.g. wallpapers). */
export function cdn(url: string, size: Kind, smartCrop = false): string[] {
  if (!/^https?:/.test(url)) return [url]
  return [`https://wsrv.nl/?url=${encodeURIComponent(url)}&${DIMS[size]}${smartCrop ? '&a=attention' : ''}&output=webp`, url]
}

export const ytThumb = (id: string) => `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`
export const ytThumbHq = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`

/**
 * Image candidate lists for a game. Admin uploads take priority.
 * Uploads can be huge camera photos (8000px+), which freeze weaker GPUs when drawn into small
 * cards — so a resized copy is used, and the full-size original only as the very last resort.
 */
export function gameImages(name: string, uploaded?: string | null, coverSize: 'thumb' | 'card' = 'card', bannerSize: 'banner' | 'hero' = 'banner') {
  const m = gameMedia(name)
  const coverKind = coverSize === 'thumb' ? 'thumb' : 'cover'
  const resized = (kind: Kind) => (uploaded ? cdn(uploaded, kind, kind === 'thumb' || kind === 'cover').slice(0, 1) : [])
  const original = uploaded && /^https?:/.test(uploaded) ? [uploaded] : []
  return {
    media: m,
    cover: [...resized(coverKind), ...(m ? candidates(m, coverKind) : []), ...original],
    banner: [...(m ? candidates(m, bannerSize) : []), ...resized(bannerSize), ...original],
    logo: m ? candidates(m, 'logo') : [],
  }
}
