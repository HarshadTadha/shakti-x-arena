-- ═══════════════════════════════════════════════════════════════════════
--  SHAKTI X ARENA — Supabase migration
--  Run once in Supabase → SQL Editor → New query → paste → Run.
--  Safe to re-run: tables use IF NOT EXISTS, functions use CREATE OR REPLACE,
--  policies are dropped & recreated, seed data uses ON CONFLICT DO NOTHING.
--  All times are Indian Standard Time (Asia/Kolkata).
-- ═══════════════════════════════════════════════════════════════════════

create schema if not exists extensions;
create extension if not exists btree_gist with schema extensions;  -- for the "no overlapping slots" exclusion constraint

-- ───────────────────────────── Helpers ─────────────────────────────

-- Current wall-clock time in India (timestamp without time zone)
create or replace function public.ist_now()
returns timestamp
language sql stable
set search_path = public
as $$ select (now() at time zone 'Asia/Kolkata') $$;

-- ───────────────────────────── Tables ──────────────────────────────

create table if not exists public.admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.zones (
  id             uuid primary key default gen_random_uuid(),
  slug           text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name           text not null check (char_length(btrim(name)) between 2 and 60),
  description    text,
  price_per_hour numeric(10,2) check (price_per_hour is null or price_per_hour >= 0),  -- optional default for the zone's games
  image_url      text,
  active         boolean not null default true,
  sort_order     integer not null default 0,
  created_at     timestamptz not null default now()
);

create table if not exists public.games (
  id          uuid primary key default gen_random_uuid(),
  zone_id     uuid not null references public.zones(id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 80),
  description text,
  image_url   text,
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  unique (zone_id, name)
);
create index if not exists games_zone_idx on public.games(zone_id);

-- ── Upgrade (v2): per-game pricing ──
-- Zone price is now OPTIONAL. A game may override it; NULL on a game means "use the zone's price".
alter table public.zones alter column price_per_hour drop not null;
alter table public.games add column if not exists price_per_hour numeric(10,2);
do $$
begin
  alter table public.games add constraint games_price_check check (price_per_hour is null or price_per_hour >= 0);
exception when duplicate_object then null;
end $$;

-- ── Popup banners / posters shown when a visitor opens the website ──
create table if not exists public.promotions (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(btrim(title)) between 2 and 80),
  show_title  boolean not null default true,
  content     text check (content is null or char_length(content) <= 600),
  image_url   text,
  link_url    text check (link_url is null or link_url ~* '^(https?://|/|tel:|mailto:)'),
  link_label  text check (link_label is null or char_length(link_label) <= 30),
  starts_at   timestamptz not null default now(),
  expires_at  timestamptz not null,
  frequency   text not null default 'once' check (frequency in ('once','daily','every_visit')),
  active      boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint promotions_dates check (expires_at > starts_at)
);
create index if not exists promotions_expires_idx on public.promotions(expires_at);

create table if not exists public.slots (
  id           uuid primary key default gen_random_uuid(),
  zone_id      uuid not null references public.zones(id) on delete cascade,
  slot_date    date not null,
  start_time   time not null,
  end_time     time not null,                 -- '24:00' is allowed for a slot ending at midnight
  capacity     integer not null check (capacity >= 1),
  booked_seats integer not null default 0,    -- maintained by triggers, never trust client writes
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  constraint slots_time_order check (end_time > start_time),
  -- No two ACTIVE slots of the same zone may overlap on the same date
  constraint slots_no_overlap exclude using gist (
    zone_id with =,
    tsrange(slot_date + start_time, slot_date + end_time, '[)') with &&
  ) where (active)
);
create index if not exists slots_zone_date_idx on public.slots(zone_id, slot_date);

create table if not exists public.bookings (
  id            uuid primary key default gen_random_uuid(),
  booking_code  text not null unique,
  slot_id       uuid not null references public.slots(id) on delete restrict,
  game_id       uuid references public.games(id) on delete set null,
  customer_name text not null check (char_length(btrim(customer_name)) between 2 and 80),
  phone         text not null check (phone ~ '^[6-9][0-9]{9}$'),
  email         text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  seats         integer not null check (seats >= 1),
  total_amount  numeric(10,2) not null check (total_amount >= 0),
  source        text not null default 'online' check (source in ('online','manual')),
  status        text not null default 'confirmed' check (status in ('confirmed','cancelled','completed')),
  created_at    timestamptz not null default now()
);
create index if not exists bookings_slot_idx    on public.bookings(slot_id);
create index if not exists bookings_created_idx on public.bookings(created_at desc);
-- One active (non-cancelled) booking per phone per slot
create unique index if not exists bookings_one_per_phone_per_slot
  on public.bookings(slot_id, phone) where status <> 'cancelled';

create table if not exists public.settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

-- ─────────────────────── Auth helper (RLS) ────────────────────────

create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

-- Seats currently held on a slot (cancelled bookings do NOT count)
create or replace function public.slot_booked_seats(p_slot_id uuid)
returns integer
language sql stable security definer
set search_path = public
as $$
  select coalesce(sum(seats), 0)::int
  from public.bookings
  where slot_id = p_slot_id and status <> 'cancelled'
$$;

-- ───────────────────────────── Triggers ─────────────────────────────

-- Slots: keep booked_seats truthful & never let capacity drop below what's booked
create or replace function public.trg_slots_guard()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    new.booked_seats := 0;
    return new;
  end if;

  new.booked_seats := public.slot_booked_seats(new.id);
  if new.capacity < new.booked_seats then
    raise exception 'Cannot set capacity to % — % seat(s) are already booked on this slot.',
      new.capacity, new.booked_seats
      using errcode = '23514';
  end if;
  if new.zone_id <> old.zone_id and new.booked_seats > 0 then
    raise exception 'Cannot move a slot that already has bookings to another zone.' using errcode = '23514';
  end if;
  return new;
end $$;

drop trigger if exists slots_guard on public.slots;
create trigger slots_guard
  before insert or update on public.slots
  for each row execute function public.trg_slots_guard();

-- Bookings: generate code, enforce capacity on ANY write path (incl. admin edits)
create or replace function public.trg_bookings_before()
returns trigger
language plpgsql security definer
set search_path = public
as $$
declare
  v_capacity int;
  v_booked   int;
  v_try      int := 0;
begin
  if tg_op = 'INSERT' and (new.booking_code is null or new.booking_code = '') then
    loop
      new.booking_code := 'SXA-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
      exit when not exists (select 1 from public.bookings where booking_code = new.booking_code);
      v_try := v_try + 1;
      if v_try > 20 then raise exception 'Could not generate a booking code, please retry.'; end if;
    end loop;
  end if;

  if tg_op = 'UPDATE' then
    if new.slot_id <> old.slot_id then
      raise exception 'A booking cannot be moved to a different slot. Cancel it and create a new one.' using errcode = '23514';
    end if;
    -- nothing seat-related changed
    if new.status = old.status and new.seats = old.seats then
      return new;
    end if;
  end if;

  if new.status <> 'cancelled' then
    -- lock the slot row so concurrent writers queue up
    select capacity into v_capacity from public.slots where id = new.slot_id for update;
    v_booked := public.slot_booked_seats(new.slot_id);
    if tg_op = 'UPDATE' and old.status <> 'cancelled' then
      v_booked := v_booked - old.seats;
    end if;
    if v_booked + new.seats > v_capacity then
      raise exception 'Not enough seats: only % seat(s) left on this slot.', greatest(v_capacity - v_booked, 0)
        using errcode = '23514';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists bookings_before on public.bookings;
create trigger bookings_before
  before insert or update on public.bookings
  for each row execute function public.trg_bookings_before();

-- Bookings: refresh the denormalised slots.booked_seats (drives Realtime "seats left")
create or replace function public.trg_bookings_after()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  if tg_op in ('INSERT','UPDATE') then
    update public.slots set booked_seats = public.slot_booked_seats(new.slot_id) where id = new.slot_id;
  end if;
  if tg_op = 'DELETE' or (tg_op = 'UPDATE' and old.slot_id <> new.slot_id) then
    update public.slots set booked_seats = public.slot_booked_seats(old.slot_id) where id = old.slot_id;
  end if;
  return null;
end $$;

drop trigger if exists bookings_after on public.bookings;
create trigger bookings_after
  after insert or update or delete on public.bookings
  for each row execute function public.trg_bookings_after();

-- settings.updated_at
create or replace function public.trg_touch_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at := now(); return new; end $$;

drop trigger if exists settings_touch on public.settings;
create trigger settings_touch before update on public.settings
  for each row execute function public.trg_touch_updated_at();

drop trigger if exists promotions_touch on public.promotions;
create trigger promotions_touch before update on public.promotions
  for each row execute function public.trg_touch_updated_at();

-- ─────────────────────── Availability view & function ───────────────────────

create or replace view public.slots_with_availability
with (security_invoker = true) as
select
  s.id as slot_id, s.zone_id, s.slot_date, s.start_time, s.end_time,
  s.capacity, s.booked_seats, greatest(s.capacity - s.booked_seats, 0) as seats_left,
  s.active
from public.slots s;

-- Public: bookable slots of a zone on a date with seats_left (past slots hidden)
create or replace function public.get_slot_availability(p_zone_id uuid, p_date date)
returns table (
  slot_id uuid, zone_id uuid, slot_date date, start_time time, end_time time,
  capacity int, booked_seats int, seats_left int
)
language sql stable security definer
set search_path = public
as $$
  select s.id, s.zone_id, s.slot_date, s.start_time, s.end_time,
         s.capacity, s.booked_seats, greatest(s.capacity - s.booked_seats, 0)
  from public.slots s
  join public.zones z on z.id = s.zone_id
  where s.zone_id = p_zone_id
    and s.slot_date = p_date
    and s.active
    and (z.active or public.is_admin())
    and (
      (s.slot_date + s.start_time) > public.ist_now()
      -- admins (walk-ins) may still book a slot that is running right now
      or (public.is_admin() and (s.slot_date + s.end_time) > public.ist_now())
    )
  order by s.start_time
$$;

-- ─────────────────────────── book_slot ───────────────────────────

create or replace function public.book_slot(
  p_slot_id uuid,
  p_game_id uuid,
  p_name    text,
  p_phone   text,
  p_email   text,
  p_seats   integer,
  p_source  text default 'online'
)
returns jsonb
language plpgsql security definer
set search_path = public
as $$
declare
  v_slot  public.slots%rowtype;
  v_zone  public.zones%rowtype;
  v_game  text;
  v_game_price numeric(10,2);
  v_rate  numeric(10,2);
  v_name  text  := btrim(coalesce(p_name, ''));
  v_phone text  := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_email text  := nullif(lower(btrim(coalesce(p_email, ''))), '');
  v_left  int;
  v_hours numeric;
  v_total numeric(10,2);
  v_code  text;
  v_now   timestamp := public.ist_now();
begin
  -- ── input checks ──
  if p_source is null or p_source not in ('online', 'manual') then
    raise exception 'Invalid booking source.' using errcode = '22023';
  end if;
  if p_source = 'manual' and not public.is_admin() then
    raise exception 'Only admins can create manual bookings.' using errcode = '42501';
  end if;
  if char_length(v_name) < 2 or char_length(v_name) > 80 then
    raise exception 'Please enter your full name (2–80 characters).' using errcode = '22023';
  end if;
  if char_length(v_phone) = 12 and left(v_phone, 2) = '91' then v_phone := right(v_phone, 10); end if;
  if char_length(v_phone) = 11 and left(v_phone, 1) = '0'  then v_phone := right(v_phone, 10); end if;
  if v_phone !~ '^[6-9][0-9]{9}$' then
    raise exception 'Please enter a valid 10-digit Indian mobile number.' using errcode = '22023';
  end if;
  if v_email is not null and v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Please enter a valid email address.' using errcode = '22023';
  end if;
  if p_seats is null or p_seats < 1 then
    raise exception 'Please choose at least 1 seat.' using errcode = '22023';
  end if;

  -- ── lock the slot: concurrent bookings for this slot now run one-by-one ──
  select * into v_slot from public.slots where id = p_slot_id for update;
  if not found then
    raise exception 'This slot no longer exists. Please pick another time.' using errcode = 'P0002';
  end if;
  if not v_slot.active then
    raise exception 'This slot is not open for booking.' using errcode = '22023';
  end if;

  select * into v_zone from public.zones where id = v_slot.zone_id;
  if not v_zone.active and p_source = 'online' then
    raise exception '% is currently closed for online booking.', v_zone.name using errcode = '22023';
  end if;

  if p_source = 'online' and (v_slot.slot_date + v_slot.start_time) <= v_now then
    raise exception 'This slot has already started. Please pick a later time.' using errcode = '22023';
  end if;
  if p_source = 'manual' and (v_slot.slot_date + v_slot.end_time) <= v_now then
    raise exception 'This slot has already ended.' using errcode = '22023';
  end if;

  if p_game_id is not null then
    select name, price_per_hour into v_game, v_game_price from public.games
      where id = p_game_id and zone_id = v_slot.zone_id and (active or p_source = 'manual');
    if not found then
      raise exception 'The selected game is not available in %.', v_zone.name using errcode = '22023';
    end if;
  end if;

  -- game price overrides the zone price; a zone without a price needs a game to be chosen
  v_rate := coalesce(v_game_price, v_zone.price_per_hour);
  if v_rate is null then
    if p_game_id is null then
      raise exception 'Please choose a game — prices in % depend on the game.', v_zone.name using errcode = '22023';
    end if;
    raise exception 'No price is set for % yet. Please contact the arena.', v_game using errcode = '22023';
  end if;

  if exists (
    select 1 from public.bookings
    where slot_id = p_slot_id and phone = v_phone and status <> 'cancelled'
  ) then
    raise exception 'You already booked this slot with this phone number.' using errcode = '23505';
  end if;

  v_left := v_slot.capacity - public.slot_booked_seats(p_slot_id);
  if v_left <= 0 then
    raise exception 'Sorry, this slot is full. Please pick another time.' using errcode = '23514';
  end if;
  if p_seats > v_left then
    raise exception 'Only % seat% left for this slot.', v_left, case when v_left = 1 then '' else 's' end
      using errcode = '23514';
  end if;

  -- ── price is computed here, never trusted from the client ──
  v_hours := extract(epoch from (v_slot.end_time - v_slot.start_time)) / 3600.0;
  v_total := round(v_rate * v_hours * p_seats, 2);

  insert into public.bookings (slot_id, game_id, customer_name, phone, email, seats, total_amount, source, status)
  values (p_slot_id, p_game_id, v_name, v_phone, v_email, p_seats, v_total, p_source, 'confirmed')
  returning booking_code into v_code;

  return jsonb_build_object(
    'booking_code', v_code,
    'total_amount', v_total,
    'seats',        p_seats,
    'zone_name',    v_zone.name,
    'game_name',    v_game,
    'price_per_hour', v_rate,
    'slot_date',    v_slot.slot_date,
    'start_time',   v_slot.start_time,
    'end_time',     v_slot.end_time
  );
end $$;

-- ─────────────────── Admin: bulk create slots ───────────────────
-- e.g. select bulk_create_slots('<zone-id>', '2026-10-06', '2026-10-31', '10:00', '22:00', 60, 4);
-- Overlapping slots are skipped, so it is safe to run twice.
create or replace function public.bulk_create_slots(
  p_zone_id        uuid,
  p_from           date,
  p_to             date,
  p_day_start      time,
  p_day_end        time,
  p_duration_min   integer,
  p_capacity       integer
)
returns integer
language plpgsql security definer
set search_path = public
as $$
declare
  v_day     date;
  v_start   time;
  v_end_ts  timestamp;
  v_count   int := 0;
  v_rows    int;
begin
  if not public.is_admin() and auth.uid() is not null then
    raise exception 'Only admins can create slots.' using errcode = '42501';
  end if;
  if p_to < p_from then raise exception 'End date must be on or after start date.' using errcode = '22023'; end if;
  if p_to - p_from > 92 then raise exception 'Please create at most 93 days at a time.' using errcode = '22023'; end if;
  if p_duration_min < 15 or p_duration_min > 600 then raise exception 'Slot length must be 15–600 minutes.' using errcode = '22023'; end if;
  if p_capacity < 1 then raise exception 'Seats must be at least 1.' using errcode = '22023'; end if;
  if p_day_end <= p_day_start then raise exception 'Day end must be after day start.' using errcode = '22023'; end if;

  v_day := p_from;
  while v_day <= p_to loop
    v_start := p_day_start;
    loop
      v_end_ts := (v_day + v_start) + make_interval(mins => p_duration_min);
      exit when v_end_ts > (v_day + p_day_end);
      insert into public.slots (zone_id, slot_date, start_time, end_time, capacity)
      values (
        p_zone_id, v_day, v_start,
        case when v_end_ts::date > v_day then time '24:00' else v_end_ts::time end,
        p_capacity
      )
      on conflict do nothing;
      get diagnostics v_rows = row_count;
      v_count := v_count + v_rows;
      exit when v_end_ts::date > v_day;
      v_start := v_end_ts::time;
    end loop;
    v_day := v_day + 1;
  end loop;
  return v_count;
end $$;

-- ───────────────────────── Row Level Security ─────────────────────────

alter table public.admins   enable row level security;
alter table public.zones    enable row level security;
alter table public.games    enable row level security;
alter table public.slots    enable row level security;
alter table public.bookings enable row level security;
alter table public.settings enable row level security;
alter table public.promotions enable row level security;

-- admins: a signed-in user may see only their own row; rows are added via SQL editor only
drop policy if exists admins_self_read on public.admins;
create policy admins_self_read on public.admins
  for select to authenticated using (user_id = auth.uid());

-- zones
drop policy if exists zones_public_read on public.zones;
create policy zones_public_read on public.zones
  for select to anon, authenticated using (active or public.is_admin());
drop policy if exists zones_admin_all on public.zones;
create policy zones_admin_all on public.zones
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- games
drop policy if exists games_public_read on public.games;
create policy games_public_read on public.games
  for select to anon, authenticated using (
    public.is_admin()
    or (active and exists (select 1 from public.zones z where z.id = zone_id and z.active))
  );
drop policy if exists games_admin_all on public.games;
create policy games_admin_all on public.games
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- slots: public sees active, not-yet-started slots (with booked_seats so seats-left can be shown)
drop policy if exists slots_public_read on public.slots;
create policy slots_public_read on public.slots
  for select to anon, authenticated using (
    public.is_admin()
    or (active and (slot_date + start_time) > public.ist_now())
  );
drop policy if exists slots_admin_all on public.slots;
create policy slots_admin_all on public.slots
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- bookings: ADMINS ONLY. The public creates bookings exclusively through book_slot().
drop policy if exists bookings_admin_all on public.bookings;
create policy bookings_admin_all on public.bookings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- settings: public read (contact & hours are shown on the site), admin write
drop policy if exists settings_public_read on public.settings;
create policy settings_public_read on public.settings
  for select to anon, authenticated using (true);
drop policy if exists settings_admin_all on public.settings;
create policy settings_admin_all on public.settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- promotions: the public sees only live popups (active, started, not expired); admins see everything
drop policy if exists promotions_public_read on public.promotions;
create policy promotions_public_read on public.promotions
  for select to anon, authenticated using (
    public.is_admin()
    or (active and starts_at <= now() and expires_at > now())
  );
drop policy if exists promotions_admin_all on public.promotions;
create policy promotions_admin_all on public.promotions
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Defence in depth on top of RLS
revoke all on public.bookings from anon;
revoke insert, update, delete on public.zones, public.games, public.slots, public.settings, public.admins, public.promotions from anon;

-- Function privileges
revoke execute on function public.book_slot(uuid, uuid, text, text, text, integer, text) from public;
grant  execute on function public.book_slot(uuid, uuid, text, text, text, integer, text) to anon, authenticated;
revoke execute on function public.bulk_create_slots(uuid, date, date, time, time, integer, integer) from public, anon;
grant  execute on function public.bulk_create_slots(uuid, date, date, time, time, integer, integer) to authenticated;
revoke execute on function public.slot_booked_seats(uuid) from public;
grant  execute on function public.slot_booked_seats(uuid) to anon, authenticated;
grant  execute on function public.get_slot_availability(uuid, date) to anon, authenticated;
grant  execute on function public.is_admin() to anon, authenticated;
grant  select on public.slots_with_availability to anon, authenticated;

-- ───────────────────────────── Realtime ─────────────────────────────
-- slots.booked_seats changes whenever a booking is made/cancelled → clients update "seats left" live.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.slots;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.bookings;  -- admins only (RLS applies)
    exception when duplicate_object then null;
    end;
  end if;
end $$;

-- ───────────────────────────── Storage ─────────────────────────────
-- Free plan = 1 GB of file storage. The admin panel compresses every image to a few hundred KB
-- before upload; this server-side cap (1 MB per file, images only) is the safety net.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 1048576, array['image/webp','image/jpeg','image/png','image/avif'])
on conflict (id) do update set
  public = true,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "media public read"   on storage.objects;
create policy "media public read" on storage.objects
  for select to anon, authenticated using (bucket_id = 'media');
drop policy if exists "media admin insert"  on storage.objects;
create policy "media admin insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'media' and public.is_admin());
drop policy if exists "media admin update"  on storage.objects;
create policy "media admin update" on storage.objects
  for update to authenticated using (bucket_id = 'media' and public.is_admin()) with check (bucket_id = 'media' and public.is_admin());
drop policy if exists "media admin delete"  on storage.objects;
create policy "media admin delete" on storage.objects
  for delete to authenticated using (bucket_id = 'media' and public.is_admin());

-- ───────────────────────────── Seed data ─────────────────────────────

insert into public.zones (slug, name, description, price_per_hour, sort_order) values
  ('pc',         'PC Gaming Zone',
   'High-refresh monitors, mechanical keyboards and RGB rigs tuned for competitive FPS, open worlds and everything in between.',
   100, 1),
  ('racing',     'Steering Wheel Racing Zone',
   'Logitech G29 (PlayStation edition) force-feedback wheel with a three-pedal set — feel every corner, every kerb, every gear change.',
   200, 2),
  ('ps5-single', 'PS5 Single Player',
   'Big screen, DualSense haptics and blockbuster solo adventures. Your story, your pace.',
   150, 3),
  ('ps5-multi',  'PS5 Multiplayer',
   'Grab your squad — fighting, wrestling and football on PS5. Bragging rights not included, you have to earn them.',
   300, 4)
on conflict (slug) do nothing;

insert into public.games (zone_id, name, description)
select z.id, g.name, g.description
from (values
  ('pc',         'Minecraft',               'Build, explore and survive — solo or with friends.'),
  ('pc',         'GTA V',                   'Open-world crime epic across Los Santos.'),
  ('pc',         'Forza Horizon 5',         'Open-world racing across vibrant landscapes.'),
  ('pc',         'Counter-Strike 2',        'The definitive tactical 5v5 shooter.'),
  ('pc',         'Valorant',                'Agent-based tactical shooter with abilities.'),
  ('pc',         'PUBG',                    'Drop in, loot up, be the last one standing.'),
  ('racing',     'Forza Horizon 6',         'The newest Horizon festival — on a real wheel.'),
  ('racing',     'Euro Truck Simulator 2',  'Haul cargo across Europe from the driver''s seat.'),
  ('ps5-single', 'GTA V',                   'Los Santos on the big screen with DualSense.'),
  ('ps5-single', 'Marvel''s Spider-Man',    'Swing through New York in a cinematic adventure.'),
  ('ps5-single', 'God of War',              'An epic, story-driven action adventure.'),
  ('ps5-multi',  'WWE 2K25',                'Step into the ring with your friends.'),
  ('ps5-multi',  'Tekken 8',                'Head-to-head 3D fighting at its finest.'),
  ('ps5-multi',  'Mortal Kombat',           'Brutal one-on-one fighting showdowns.'),
  ('ps5-multi',  'EA Sports FC (FIFA)',     'Football with your crew — settle it on the pitch.')
) as g(slug, name, description)
join public.zones z on z.slug = g.slug
on conflict (zone_id, name) do nothing;

insert into public.settings (key, value) values
  ('contact', jsonb_build_object(
    'phone',     '+91 96019 43023',
    'whatsapp',  '919601943023',
    'email',     'shaktixarena@gmail.com',
    'address',   'Rashmi South Park, 54, Opp. Karnavati 3, Narolgam, Ahmedabad, Gujarat 382405',
    'map_query', 'SHAKTI X ARENA, Narolgam, Ahmedabad'
  )),
  ('opening_hours', jsonb_build_array(
    jsonb_build_object('day', 'Monday – Friday',   'hours', '10:00 AM – 10:00 PM'),
    jsonb_build_object('day', 'Saturday – Sunday', 'hours', '9:00 AM – 11:00 PM')
  )),
  ('socials', jsonb_build_object(
    'instagram', 'https://instagram.com/shaktixarena',
    'youtube',   '',
    'facebook',  ''
  ))
on conflict (key) do nothing;

-- Starter slots: hourly 10 AM – 10 PM for the next 14 days (edit/extend from Admin → Slots)
--   PC 8 seats · Racing 1 rig · PS5 Single 2 consoles · PS5 Multiplayer 1 lounge
select public.bulk_create_slots(z.id, (public.ist_now())::date, (public.ist_now())::date + 13, '10:00', '22:00', 60,
  case z.slug when 'pc' then 8 when 'racing' then 1 when 'ps5-single' then 2 else 1 end)
from public.zones z
where not exists (select 1 from public.slots s where s.zone_id = z.id);

-- ───────────────── Make yourself an admin (run after creating the user) ─────────────────
-- insert into public.admins (user_id)
-- select id from auth.users where email = 'shaktixarena@gmail.com'
-- on conflict do nothing;
