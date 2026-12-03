alter table public.zones alter column price_per_hour drop not null;
alter table public.games add column if not exists price_per_hour numeric(10,2);
do $$
begin
  alter table public.games add constraint games_price_check check (price_per_hour is null or price_per_hour >= 0);
exception when duplicate_object then null;
end $$;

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

create or replace function public.trg_touch_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at := now(); return new; end $$;

drop trigger if exists promotions_touch on public.promotions;
create trigger promotions_touch before update on public.promotions
  for each row execute function public.trg_touch_updated_at();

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

alter table public.promotions enable row level security;
drop policy if exists promotions_public_read on public.promotions;
create policy promotions_public_read on public.promotions
  for select to anon, authenticated using (
    public.is_admin()
    or (active and starts_at <= now() and expires_at > now())
  );
drop policy if exists promotions_admin_all on public.promotions;
create policy promotions_admin_all on public.promotions
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
revoke insert, update, delete on public.promotions from anon;

revoke execute on function public.book_slot(uuid, uuid, text, text, text, integer, text) from public;
grant  execute on function public.book_slot(uuid, uuid, text, text, text, integer, text) to anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 1048576, array['image/webp','image/jpeg','image/png','image/avif'])
on conflict (id) do update set
  public = true,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
