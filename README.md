# SHAKTI X ARENA — Website + Booking + Admin

**First time in Narol — PC Gaming & Steering Wheel Racing Gaming.**

One React project with two parts:

- **Public website (multi-page)** — `/` Home · `/zones` · `/zones/:slug` (one page per zone, with today's live slots) · `/games` · `/pricing` (with calculator & FAQ) · `/gallery` · `/about` · `/contact` · `/book` (6-step live booking).
- **Admin panel** (`/admin`) — dashboard, zones, games, slots, bookings, manual booking and settings.

Backend is **Supabase only** (Postgres + Auth + Row Level Security + Realtime + Storage). There is no separate server.
Every important rule (seat limits, double-booking, past slots, prices) is enforced **inside the database**, so it can't be bypassed from the browser.

**Virtual gaming PC** (`/virtual-pc`) — "SHAKTI OS" runs in the browser: BIOS/boot screen, lock screen (click or swipe up), sign-in, desktop with your game icons, rubber-band selection and right-click menu, Windows-style taskbar with Start menu + search, quick settings (Wi-Fi, volume, brightness, night light), calendar & notifications, and windows that drag, resize from any edge, snap to the top/left/right, minimise, maximise and close. Apps: **SHAKTIX Launcher** (hero slider, game rows, library, zone pages, game pages), **game player** (loading screen → official intro trailer → main menu with "Book a seat"), File Explorer, Photos, Browser (opens the real site pages, e.g. booking), Settings (wallpapers, accent, display, sound), Notepad (saves files), Calculator, Task Manager (real FPS) and Recycle Bin. Settings and notes are remembered in the visitor's browser.

**Official game artwork & trailers** — `src/config/gameMedia.ts` maps each game to its official cover (600×900), wide key art and logo — every URL was checked to exist (Steam store CDN, Epic Games Store for Valorant, minecraft.net) — plus its official YouTube trailer. Images go through the free wsrv.nl image CDN, which resizes them and converts them to WebP (≈40 KB per card instead of ≈500 KB); if that CDN is down the original URL is used.

**Speed** — no smooth-scroll library, no backdrop blur on cards, 3D only on desktop and only after the page has loaded, below-the-fold home sections render when you scroll near them, the Supabase SDK loads in the background, fonts don't block the first paint, and pages are pre-loaded when you hover a menu link. Lighthouse (local build): desktop 99, mobile 79. Upload a picture in Admin → Games to override any cover. Game names, logos and artwork belong to their publishers and are used only to show which games you offer — remove any you don't have permission to use.

Branding uses your logo (`public/brand/`): emblem in the navbar, full lockup in the footer/About page, emblem on the 3D wheel hub, favicon and social preview image.

3D: an interactive Logitech G29-style racing wheel in the hero (follows the mouse), a scroll-driven wheel + pedals showcase on Home and the Racing zone page, and the brand crystal on every page header. All 3D is built in code (no model downloads), loads only when scrolled into view, pauses off-screen, runs lighter on phones, and falls back to the logo for reduced-motion users.

Stack: React 19 · Vite · TypeScript · Tailwind CSS v4 · Framer Motion · GSAP ScrollTrigger · Lenis · React Three Fiber + Drei · Lucide · Recharts · Supabase.

---

## 1. Project structure

```
supabase/migration.sql       ← run once in Supabase (tables, rules, functions, RLS, storage, seed data)
public/CNAME                 ← your custom domain (edit!)
public/404.html              ← GitHub Pages SPA fallback (deep links like /book, /admin work)
.github/workflows/deploy.yml ← auto-deploy to GitHub Pages on every push to main
src/
  config/media.ts            ← ALL image & video URLs (replace with your own cafe photos)
  config/site.ts             ← default contact info, seat count shown in hero
  config/testimonials.ts     ← customer reviews (samples are hidden on the live site)
  components/sections/       ← Hero, FirstInNarol, Zones, Games, Pricing, WhyUs, Gallery, Testimonials, Contact
  components/three/Wheel3D   ← interactive 3D steering wheel (original model, PBR materials)
  components/booking/        ← zone / game / date / slot / seat pickers (shared with admin)
  pages/Book.tsx             ← customer booking flow
  admin/                     ← admin panel (login, layout, pages)
  lib/                       ← Supabase client, formatting, site data provider
```

---

## 2. Create the Supabase project

1. Go to <https://supabase.com> → **New project**. Pick the **Mumbai (ap-south-1)** region for the fastest speed in Ahmedabad. Save the database password somewhere safe.
2. Open **SQL Editor → New query**, paste the whole of `supabase/migration.sql`, click **Run**.
   This creates everything and seeds:
   - 4 zones with prices (₹100 / ₹200 / ₹150 / ₹300 per hour) and all 15 games,
   - contact details, opening hours and social links,
   - hourly starter slots 10 AM – 10 PM for the next 14 days
     (PC 8 seats · Racing 1 rig · PS5 Single 2 · PS5 Multiplayer 1 — change these in Admin → Slots).
   The script is safe to run again.
3. **Authentication → Sign In / Providers → Email**: turn **off** "Allow new users to sign up". (Only you create admin accounts.)
4. **Authentication → URL Configuration**: set **Site URL** to your domain, e.g. `https://www.shaktixarena.com`.

### Create the first admin

1. **Authentication → Users → Add user → Create new user**. Enter your email + a strong password and tick **Auto Confirm User**.
2. In **SQL Editor**, run (with your email):

   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'shaktixarena@gmail.com'
   on conflict do nothing;
   ```

That account can now sign in at `/admin/login`. Any other account — even if it can log in — is rejected.

### Get your keys

**Project Settings → API**:

- **Project URL** → `VITE_SUPABASE_URL`
- **anon / public key** → `VITE_SUPABASE_ANON_KEY`

> ⚠️ Never use the **service_role** key in this project. The anon key is designed to be public; Row Level Security protects your data.

---

## 3. Run locally

Requires Node.js 20+.

```bash
npm install
cp .env.example .env      # then paste your Supabase URL and anon key
npm run dev               # http://localhost:5173
```

Without a `.env` the site still runs in **demo mode** (simulated slots, nothing saved) so you can preview the design.

```bash
npm run build             # production build into dist/
npm run preview           # serve the build locally
```

---

## 4. Deploy to GitHub Pages

1. Create a GitHub repository (e.g. `shakti-x-arena`) and push this project to the `main` branch.
2. Repo → **Settings → Secrets and variables → Actions → New repository secret**, add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. Repo → **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. Push to `main` (or run the workflow from the **Actions** tab). The site is built and published automatically.

### Custom domain from Hostinger

1. Edit `public/CNAME` so it contains your real domain, e.g. `www.shaktixarena.com`, commit and push.
2. In **Hostinger → Domains → your domain → DNS / Nameservers → DNS records**:
   - Delete any existing **A** record for `@` and any existing **CNAME** for `www` (Hostinger adds defaults pointing to its parking page).
   - Add four **A** records for the root:

     | Type | Name | Points to        | TTL  |
     |------|------|------------------|------|
     | A    | @    | 185.199.108.153  | 3600 |
     | A    | @    | 185.199.109.153  | 3600 |
     | A    | @    | 185.199.110.153  | 3600 |
     | A    | @    | 185.199.111.153  | 3600 |

   - Add a **CNAME** for `www`:

     | Type  | Name | Points to                    | TTL  |
     |-------|------|------------------------------|------|
     | CNAME | www  | `YOUR-GITHUB-USERNAME.github.io` | 3600 |

   - (Optional, IPv6) **AAAA** records for `@`: `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`.
3. GitHub repo → **Settings → Pages → Custom domain**: enter `www.shaktixarena.com` → **Save**. Wait for the DNS check to pass (minutes to a few hours), then tick **Enforce HTTPS**.
4. Update **Supabase → Authentication → URL Configuration → Site URL** to the final domain.

### Option B — host the files on Hostinger instead

If you'd rather use Hostinger web hosting than GitHub Pages:

1. Locally: create `.env` with your Supabase keys, then run `npm ci && npm run build`.
2. Hostinger → **Files → File Manager → public_html**: delete the default files and upload **everything inside `dist/`** (including the hidden `.htaccess`, which handles page refreshes, HTTPS and caching).
3. Remove the GitHub A/CNAME DNS records if you added them (Hostinger points the domain to its own hosting automatically).
4. Re-upload `dist/` whenever you change the code. Admin changes (games, slots, prices) are live instantly — no re-upload needed.

### No custom domain yet?

The site can also live at `https://USERNAME.github.io/REPO/`:

- in `.github/workflows/deploy.yml` set `VITE_BASE_PATH: /REPO/`
- in `public/404.html` set `pathSegmentsToKeep = 1`
- delete `public/CNAME`

---

## 5. Using the admin panel

| Page | What it does |
|------|--------------|
| **Dashboard** | Today's bookings, seats booked, occupancy %, revenue today & this week, bookings/revenue per day, most popular zones & games, upcoming bookings. Updates live. |
| **Bookings** | Search by name / phone / email / code; filter by date range, zone, status, source; paginate; confirm / cancel / mark completed; **Export CSV**. |
| **Manual Booking** | For walk-ins & phone calls. Uses the same `book_slot` function as the website, so online + counter bookings share one seat limit. Admins can also book a slot that is already running. |
| **Slots** | Day view per zone with booked/available seats. Create, edit, activate/deactivate, delete (only if no bookings). **Bulk create** e.g. hourly 10 AM – 10 PM across a date range. |
| **Zones** | Create/edit/delete/activate zones, **optional** default price per hour, sort order, image upload (Supabase Storage). |
| **Games** | Add/edit/delete games and assign them to zones. The price is auto-filled from the zone; change it to give a game its own price (a "Custom price" badge shows on it). If a zone has no price, every game in it needs one. Optional artwork upload — use your own images, not official cover art. |
| **Popups** | Posters/banners shown as a popup when someone opens the website: image, title, message, button link, start & **expiry date**, how often (once per visitor / once a day / every visit). Preview before saving. On the expiry date the popup disappears from the site, and its image is deleted from Storage the next time an admin opens the panel. |
| **Settings** | Phone, WhatsApp, email, address, map search text, opening hours, Instagram/YouTube/Facebook links — shown on the website instantly. |

---

## 6. How the booking rules are enforced (database)

- `end_time > start_time`, `capacity ≥ 1`, `seats ≥ 1`, `price_per_hour ≥ 0` — check constraints.
- **No overlapping active slots** for the same zone & date — exclusion constraint.
- **Capacity can't go below seats already booked** — trigger on `slots`.
- **`book_slot(...)`** (security definer):
  locks the slot row (`SELECT … FOR UPDATE`) so two people can't grab the last seat together;
  rejects inactive/started slots; rejects the same phone booking the same slot twice;
  rejects if seats exceed what's left ("Only 1 seat left for this slot.");
  checks the game belongs to the slot's zone; only admins may use `source = 'manual'`;
  computes `total_amount = price × hours × seats` on the server (price = the game's own price, else the zone's; if the zone has no price a game must be chosen) and returns the booking code (e.g. `SXA-7F3K9Q`).
- **Cancelled bookings free their seats**; re-confirming a cancelled booking re-checks capacity.
- **RLS**: the public can read active zones/games, upcoming active slots and settings — never bookings — and can only create bookings through `book_slot`. Admins have full access. Storage bucket `media`: public read, admin-only write, images only, max 1 MB per file (the admin panel compresses uploads to ≤ 350 KB, posters ≤ 300 KB). Popups are only readable while they're active and not expired.
- **Realtime**: every booking/cancellation updates `slots.booked_seats`, which is broadcast to every open booking page, so "seats left" changes live.

Note: bookings don't take online payment (customers pay at the arena), so someone could reserve with a fake number. Watch for that in **Bookings** and cancel anything suspicious; adding OTP or payment later is the long-term fix.

---

### Updating an existing database

After pulling new code, re-run the whole `supabase/migration.sql` in **SQL Editor**. It is safe to re-run: it adds new columns/tables (per-game prices, popups, storage limits) without touching your data.

---

## 7. Make it yours

- **Photos & video** — `src/config/media.ts`. Drop your own files into `public/media/` and use paths like `/media/racing-rig.webp`. Export as **WebP** (~1600px wide, under 300 KB) for speed. Zone images can also be uploaded from Admin → Zones.
- **Reviews** — `src/config/testimonials.ts`. The included reviews are samples and are **hidden on the live site** until you replace them with real customer reviews and set `testimonialsAreSamples = false`.
- **Hero stats** — `totalSeats` in `src/config/site.ts`.
- **Colours & fonts** — `@theme` block at the top of `src/index.css`.
- **3D models** — `src/components/three/parts.tsx` (wheel, pedals, crystal) and `scenes.tsx` (hero, rig, crystal scenes).
- **Logo** — replace the files in `public/brand/` (emblem, wordmark, full logo, icons) to update the brand everywhere.
- **Racing photos** — `media.racing` in `src/config/media.ts`. Swap in photos of your own G29 rig for the most authentic look.
- **Game artwork** — saved in `src/assets/games/<game>/` (cover, thumb, banner, hero, logo as small WebP files) and **bundled into the site**, so it loads from your own domain and never depends on Steam, wsrv.nl or any other outside server. The build does **not** download anything. To add a new game: add an entry to `src/config/gameSources.json` (unique `slug`, a `match` that fits the name in Admin, and its `steam` app id), run `npm run fetch:art` once, and keep the new files in `src/assets/games/`. An image uploaded in Admin → Games always takes priority for the cover.

Stock media credits: photos from Unsplash and video from Pexels (both free licences). Game names, logos and artwork are trademarks/copyright of their respective owners and are shown only to tell customers which games are available at the arena.

---

## 8. Go-live checklist

- [ ] `supabase/migration.sql` run in Supabase SQL editor, first admin created
- [ ] GitHub secrets `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` added (anon key only — **never** the service_role key)
- [ ] `public/CNAME` contains your real domain; Hostinger DNS records set; **Enforce HTTPS** ticked
- [ ] Supabase → Authentication → URL Configuration → Site URL = your domain
- [ ] Open the site once and check every game card shows its poster (the artwork is bundled — no download step needed)
- [ ] Admin → Slots: create slots for the coming weeks (bulk create)
- [ ] Make a test booking on your phone, then cancel it in Admin → Bookings
- [ ] Replace sample reviews (`src/config/testimonials.ts`) and racing photos with your own when ready

If a visitor ever has an old version cached after a deploy, the site reloads itself once automatically to fetch the new files.
