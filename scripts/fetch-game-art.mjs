#!/usr/bin/env node
/**
 * Downloads the official artwork for every game in src/config/gameSources.json,
 * resizes it and saves small WebP files into src/assets/games/<slug>/:
 *
 *   cover.webp  480×720   (cards)
 *   thumb.webp  160×240   (carousel thumbnails, desktop icons)
 *   banner.webp 1280×720  (banners)
 *   hero.webp   1920×820  (full-width sliders, game menu)
 *   logo.webp   ≤520 wide (transparent logo)
 *
 * WHY THIS EXISTS: Steam regularly moves its images to new URLs that contain a hash
 * (…/apps/730/162664aa…/library_600x900.jpg). Hard-coded links then break and the cards
 * stay empty. So for every game with a `steam` app id this script first asks Steam's
 * public store API for the CURRENT image URLs, and only falls back to the URLs written
 * in gameSources.json if that fails.
 *
 * The images are bundled into the site by Vite, so they load from YOUR domain and can never go missing.
 * It does NOT run during build (so a blocked network can never break images). Run it by hand
 * only when you add a new game, then keep the new files in the project.
 *
 *   node scripts/fetch-game-art.mjs            # download what's missing
 *   node scripts/fetch-game-art.mjs --force    # re-download everything
 *
 * It never fails the build: if a download fails, the site falls back to loading
 * that image directly from the publisher.
 */
import { createHash } from 'node:crypto'
import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const arg = (name) => {
  const i = process.argv.indexOf(name)
  return i > -1 ? process.argv[i + 1] : undefined
}
// --sources / --out / --manifest are only used by tests
const SOURCES = arg('--sources') ?? join(root, 'src/config/gameSources.json')
const OUT_DIR = arg('--out') ?? join(root, 'src/assets/games')
const MANIFEST = arg('--manifest') ?? join(root, 'src/config/gameArt.generated.json')
const force = process.argv.includes('--force')
const offline = process.argv.includes('--offline') || process.env.GAME_ART_OFFLINE === '1'
// Never hold up `npm run dev` / `npm run build` for long: stop downloading after this.
const DEADLINE = Date.now() + Number(process.env.GAME_ART_MAX_SECONDS ?? 120) * 1000
const timeLeft = () => DEADLINE - Date.now()

const STEAM_ASSET_BASE = 'https://shared.akamai.steamstatic.com/store_item_assets/'
// Same files, other Steam CDN hosts — used if one host is slow or blocked by an ISP.
const STEAM_HOSTS = ['shared.akamai.steamstatic.com', 'shared.cloudflare.steamstatic.com', 'shared.fastly.steamstatic.com']

const SIZES = {
  cover: { w: 480, h: 720, from: 'cover' },
  thumb: { w: 160, h: 240, from: 'cover' },
  banner: { w: 1280, h: 720, from: 'banner' },
  hero: { w: 1920, h: 820, from: 'banner' },
  logo: { w: 520, from: 'logo' },
}

async function readJson(p, fallback) {
  try {
    return JSON.parse(await readFile(p, 'utf8'))
  } catch {
    return fallback
  }
}

async function exists(p) {
  try {
    return (await stat(p)).size > 0
  } catch {
    return false
  }
}

async function get(url, { json = false, tries = 2, timeout = 15_000 } = {}) {
  let lastErr = new Error('out of time')
  for (let attempt = 1; attempt <= tries; attempt++) {
    if (timeLeft() < 1000) break
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), Math.min(timeout, timeLeft()))
    try {
      const res = await fetch(url, {
        signal: ctrl.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (SHAKTI X ARENA website build)',
          Accept: json ? 'application/json' : 'image/*,*/*',
        },
        redirect: 'follow',
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      if (json) return await res.json()
      const type = res.headers.get('content-type') ?? ''
      if (type.startsWith('text/html')) throw new Error('got a web page, not an image')
      const buf = Buffer.from(await res.arrayBuffer())
      if (buf.length < 500) throw new Error('file too small')
      return buf
    } catch (e) {
      lastErr = e?.name === 'AbortError' ? new Error('timed out') : e
      if (String(lastErr.message).startsWith('HTTP 404')) break // missing — no point retrying
      await new Promise((r) => setTimeout(r, 500 * attempt))
    } finally {
      clearTimeout(t)
    }
  }
  throw lastErr
}

/** Same URL on every Steam CDN host (akamai → cloudflare → fastly). */
function steamMirrors(url) {
  if (!url) return []
  const m = url.match(/^https:\/\/(shared\.(?:akamai|cloudflare|fastly)\.steamstatic\.com)(\/.*)$/)
  if (!m) return [url]
  return [url, ...STEAM_HOSTS.filter((h) => h !== m[1]).map((h) => `https://${h}${m[2]}`)]
}

/**
 * Ask Steam for the current asset URLs of the given app ids.
 * Returns { [appid]: { cover, coverWide, banner, logo } }.
 */
async function resolveSteam(appids) {
  if (!appids.length || offline) return {}
  const input = {
    ids: appids.map((appid) => ({ appid })),
    context: { language: 'english', country_code: 'US', steam_realm: 1 },
    data_request: { include_assets: true },
  }
  const url = `https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=${encodeURIComponent(JSON.stringify(input))}`
  try {
    const data = await get(url, { json: true })
    const out = {}
    for (const item of data?.response?.store_items ?? []) {
      const a = item.assets
      if (!a?.asset_url_format) continue
      const full = (file) => (file ? STEAM_ASSET_BASE + a.asset_url_format.replace('${FILENAME}', file) : undefined)
      out[item.appid] = {
        cover: full(a.library_capsule_2x) ?? full(a.library_capsule),
        coverWide: full(a.hero_capsule_2x) ?? full(a.hero_capsule) ?? full(a.header) ?? full(a.main_capsule),
        banner: full(a.library_hero_2x) ?? full(a.library_hero) ?? full(a.page_background) ?? full(a.header),
        logo: full(a.library_logo_2x) ?? full(a.library_logo),
      }
    }
    console.log(`[game-art] Steam returned current artwork for ${Object.keys(out).length}/${appids.length} games`)
    return out
  } catch (e) {
    console.warn(`[game-art] Could not ask Steam for current image URLs (${e.message}) — using the URLs in gameSources.json`)
    return {}
  }
}

const { games } = await readJson(SOURCES, { games: [] })
const previous = await readJson(MANIFEST, {})

let sharp
try {
  sharp = (await import('sharp')).default
} catch {
  console.warn('[game-art] "sharp" is not installed — skipping (run `npm install`). The site will load images from the publishers instead.')
  if (!(await exists(MANIFEST))) await writeFile(MANIFEST, '{}\n')
  process.exit(0)
}

async function render(buf, kind, smartCrop) {
  const s = SIZES[kind]
  let img = sharp(buf, { density: 300 }).rotate()
  if (kind === 'logo') {
    img = img.resize({ width: s.w, withoutEnlargement: true })
    return img.webp({ quality: 90, alphaQuality: 100 }).toBuffer()
  }
  img = img.resize({
    width: s.w,
    height: s.h,
    fit: 'cover',
    position: smartCrop || kind === 'hero' || kind === 'banner' ? sharp.strategy.attention : 'centre',
  })
  return img.webp({ quality: kind === 'thumb' ? 72 : 78, effort: 5 }).toBuffer()
}

const steam = await resolveSteam(games.filter((g) => g.steam).map((g) => g.steam))

/** Ordered list of { url, smartCrop } to try for one kind of image. */
function candidatesFor(g, from) {
  const live = g.steam ? steam[g.steam] : undefined
  const list = []
  const add = (url, smartCrop = false) => {
    for (const u of steamMirrors(url)) if (u && !list.some((x) => x.url === u)) list.push({ url: u, smartCrop })
  }
  if (from === 'cover') {
    add(live?.cover)
    add(g.cover, !!g.coverFromBanner)
    add(live?.coverWide, true) // last resort: crop a portrait out of the wide art
    add(live?.banner, true)
    add(g.banner, true)
  } else if (from === 'banner') {
    add(live?.banner)
    add(g.banner)
  } else {
    add(live?.logo)
    add(g.logo)
  }
  return list
}

const manifest = {}
let ok = 0
let skipped = 0
let failed = 0

async function processGame(g) {
  const dir = join(OUT_DIR, g.slug)
  await mkdir(dir, { recursive: true })
  const entry = {}
  const cache = new Map()
  const live = g.steam ? steam[g.steam] : undefined

  for (const [kind, s] of Object.entries(SIZES)) {
    const file = join(dir, `${kind}.webp`)
    if (!force && (await exists(file))) {
      entry[kind] = previous[g.slug]?.[kind] ?? createHash('md5').update(await readFile(file)).digest('hex').slice(0, 8)
      skipped++
      continue
    }
    const tries = candidatesFor(g, s.from)
    if (!tries.length) continue
    let done = false
    const errors = []
    for (const { url, smartCrop } of tries) {
      try {
        if (!cache.has(url)) cache.set(url, get(url))
        const buf = await cache.get(url)
        const out = await render(buf, kind, s.from === 'cover' && smartCrop)
        await writeFile(file, out)
        entry[kind] = createHash('md5').update(out).digest('hex').slice(0, 8)
        ok++
        done = true
        break
      } catch (e) {
        cache.set(url, Promise.reject(e))
        cache.get(url).catch(() => {})
        errors.push(e.message)
      }
    }
    if (!done) {
      failed++
      console.warn(`[game-art] ${g.slug}/${kind}: ${errors.slice(0, 3).join(' · ')} — will load from the publisher instead`)
    }
  }

  // Also remember the live URLs so the browser can use them if a local file is missing.
  if (live) entry.src = Object.fromEntries(Object.entries(live).filter(([, v]) => v))
  if (Object.keys(entry).length) manifest[g.slug] = entry
  if (!Object.keys(entry).some((k) => k !== 'src')) await rm(dir, { recursive: true, force: true })
}

// 4 games at a time
const queue = [...games]
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (queue.length) await processGame(queue.shift())
  }),
)

await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + '\n')
console.log(`[game-art] ${ok} downloaded, ${skipped} already present, ${failed} failed → src/assets/games/`)
