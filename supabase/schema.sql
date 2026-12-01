-- ============================================================================
-- Dear Stranger — Supabase / PostgreSQL schema (optional live mode)
--
-- The site works with no server at all: cards live in localStorage. This file
-- is the server half, for the day the postbox should reach another country.
--
-- Design rules baked into the schema:
--   * Exactly one reply per card — enforced by a unique index, not by the UI.
--   * No photos, no accounts, no email. A device only has an anonymous hash.
--   * A card can be removed by its author (device hash) or by the operator.
--   * Reads are dealt one card at a time through an RPC, never a feed.
--   * Nothing is public by default: RLS on every table, no direct table grants
--     to `anon` except through SECURITY DEFINER functions.
--
-- Run in the Supabase SQL editor. Safe to re-run (idempotent).
-- ============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- enums
-- ---------------------------------------------------------------------------
do $$ begin
  create type ds_mailbox as enum ('unsaid', 'night', 'future', 'faraway');
exception when duplicate_object then null; end $$;

do $$ begin
  create type ds_art as enum ('letters-over-water', 'rain-window', 'dawn-field', 'lighthouse');
exception when duplicate_object then null; end $$;

do $$ begin
  create type ds_status as enum ('visible', 'hidden', 'removed');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- postcards
-- ---------------------------------------------------------------------------
create table if not exists public.ds_postcards (
  id             uuid primary key default gen_random_uuid(),
  mailbox        ds_mailbox not null,
  art            ds_art not null default 'letters-over-water',
  body           text not null check (char_length(body) between 1 and 280),
  lang           text not null default 'en' check (lang in ('en','ko','ja','es')),
  -- optional, display-only; never validated as a real name
  author_alias   text check (author_alias is null or char_length(author_alias) <= 24),
  origin_city    text check (origin_city is null or char_length(origin_city) <= 28),
  origin_country text check (origin_country is null or char_length(origin_country) <= 40),
  stamp_code     text not null,
  -- sha256(device_secret + salt) — no IP, no cookie, no account
  device_hash    text not null check (char_length(device_hash) between 16 and 128),
  status         ds_status not null default 'visible',
  report_count   int not null default 0,
  created_at     timestamptz not null default now(),
  expires_at     timestamptz
);
create index if not exists ds_postcards_draw_idx
  on public.ds_postcards (mailbox, status, created_at desc);
create index if not exists ds_postcards_device_idx
  on public.ds_postcards (device_hash, created_at desc);
comment on table public.ds_postcards is
  'One row per postcard. Body is user text; artwork is chosen from four local originals.';

-- ---------------------------------------------------------------------------
-- replies — one, and only one, per card
-- ---------------------------------------------------------------------------
create table if not exists public.ds_replies (
  id          uuid primary key default gen_random_uuid(),
  postcard_id uuid not null references public.ds_postcards(id) on delete cascade,
  body        text not null check (char_length(body) between 1 and 200),
  stamp_code  text not null,
  device_hash text not null,
  created_at  timestamptz not null default now()
);
create unique index if not exists ds_replies_one_per_card
  on public.ds_replies (postcard_id);
comment on index public.ds_replies_one_per_card is
  'The product rule "one reply per card" lives here, so no client can violate it.';

-- ---------------------------------------------------------------------------
-- stamp passport (optional cross-device collection)
-- ---------------------------------------------------------------------------
create table if not exists public.ds_passport (
  device_hash text not null,
  stamp_code  text not null,
  via         text not null default 'send' check (via in ('send','reply')),
  acquired_at timestamptz not null default now(),
  primary key (device_hash, stamp_code)
);

-- ---------------------------------------------------------------------------
-- reports (copyright, abuse) — reviewed by the operator only
-- ---------------------------------------------------------------------------
create table if not exists public.ds_reports (
  id          uuid primary key default gen_random_uuid(),
  postcard_id uuid references public.ds_postcards(id) on delete set null,
  reply_id    uuid references public.ds_replies(id) on delete set null,
  reason      text not null check (reason in ('copyright','abuse','privacy','spam','other')),
  detail      text check (detail is null or char_length(detail) <= 1000),
  contact     text check (contact is null or char_length(contact) <= 200),
  status      text not null default 'open' check (status in ('open','actioned','rejected')),
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- light rate limiting (per device hash, per hour, per action)
-- ---------------------------------------------------------------------------
create table if not exists public.ds_events (
  id          bigserial primary key,
  device_hash text not null,
  kind        text not null,
  created_at  timestamptz not null default now()
);
create index if not exists ds_events_throttle_idx
  on public.ds_events (device_hash, kind, created_at desc);

-- ---------------------------------------------------------------------------
-- RLS: nothing readable directly by the anon key
-- ---------------------------------------------------------------------------
alter table public.ds_postcards enable row level security;
alter table public.ds_replies   enable row level security;
alter table public.ds_passport  enable row level security;
alter table public.ds_reports   enable row level security;
alter table public.ds_events    enable row level security;

-- Operator (service_role) bypasses RLS. Anonymous clients get no direct table
-- access at all; they call the functions below.

-- ---------------------------------------------------------------------------
-- helper: hashed device identity
-- ---------------------------------------------------------------------------
create or replace function public.ds_device_hash(p_secret text)
returns text
language sql
immutable
as $$
  select encode(digest(coalesce(p_secret, '') || 'dear-stranger-v1', 'sha256'), 'hex');
$$;

-- ---------------------------------------------------------------------------
-- send_postcard
-- ---------------------------------------------------------------------------
create or replace function public.send_postcard(
  p_secret   text,
  p_mailbox  ds_mailbox,
  p_art      ds_art,
  p_body     text,
  p_lang     text,
  p_alias    text,
  p_city     text,
  p_country  text,
  p_stamp    text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_device text := ds_device_hash(p_secret);
  v_recent int;
  v_id     uuid;
begin
  if p_secret is null or char_length(p_secret) < 16 then
    raise exception 'device secret too short' using errcode = '22023';
  end if;

  select count(*) into v_recent
    from ds_events
   where device_hash = v_device and kind = 'send'
     and created_at > now() - interval '1 day';
  if v_recent >= 20 then
    raise exception 'daily limit reached' using errcode = '22023';
  end if;

  insert into ds_postcards
    (mailbox, art, body, lang, author_alias, origin_city, origin_country, stamp_code, device_hash, expires_at)
  values
    (p_mailbox, coalesce(p_art, 'letters-over-water'), left(p_body, 280), coalesce(p_lang, 'en'),
     nullif(left(p_alias, 24), ''), nullif(left(p_city, 28), ''), nullif(left(p_country, 40), ''),
     p_stamp, v_device, now() + interval '365 days')
  returning id into v_id;

  insert into ds_events (device_hash, kind) values (v_device, 'send');
  insert into ds_passport (device_hash, stamp_code, via)
  values (v_device, p_stamp, 'send')
  on conflict (device_hash, stamp_code) do nothing;

  return v_id;
end $$;

-- ---------------------------------------------------------------------------
-- draw_postcard — one card, at random, never your own, never answered twice
-- ---------------------------------------------------------------------------
create or replace function public.draw_postcard(
  p_secret  text,
  p_mailbox ds_mailbox default null
)
returns table (
  id uuid, mailbox ds_mailbox, art ds_art, body text, lang text,
  author_alias text, origin_city text, origin_country text, stamp_code text,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_device text := ds_device_hash(p_secret);
begin
  return query
  select p.id, p.mailbox, p.art, p.body, p.lang,
         p.author_alias, p.origin_city, p.origin_country, p.stamp_code, p.created_at
    from ds_postcards p
   where p.status = 'visible'
     and (p.expires_at is null or p.expires_at > now())
     and p.device_hash <> v_device
     and not exists (select 1 from ds_replies r where r.postcard_id = p.id)
     and (p_mailbox is null or p.mailbox = p_mailbox)
   order by random()
   limit 1;

  insert into ds_events (device_hash, kind) values (v_device, 'draw');
end $$;

-- ---------------------------------------------------------------------------
-- reply_to_postcard — the single reply, with the stamp that pays for it
-- ---------------------------------------------------------------------------
create or replace function public.reply_to_postcard(
  p_secret    text,
  p_postcard  uuid,
  p_body      text,
  p_stamp     text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_device text := ds_device_hash(p_secret);
  v_id     uuid;
begin
  if not exists (
    select 1 from ds_postcards
     where id = p_postcard and status = 'visible'
  ) then
    raise exception 'card not available' using errcode = '22023';
  end if;

  insert into ds_replies (postcard_id, body, stamp_code, device_hash)
  values (p_postcard, left(p_body, 200), p_stamp, v_device)
  returning id into v_id;   -- unique index raises 23505 on a second reply

  insert into ds_events (device_hash, kind) values (v_device, 'reply');
  insert into ds_passport (device_hash, stamp_code, via)
  values (v_device, p_stamp, 'reply')
  on conflict (device_hash, stamp_code) do nothing;

  return v_id;
exception
  when unique_violation then
    raise exception 'this card already has a reply' using errcode = '23505';
end $$;

-- ---------------------------------------------------------------------------
-- passport / removal / report
-- ---------------------------------------------------------------------------
create or replace function public.get_passport(p_secret text)
returns table (stamp_code text, via text, acquired_at timestamptz)
language sql
security definer
set search_path = public
as $$
  select s.stamp_code, s.via, s.acquired_at
    from ds_passport s
   where s.device_hash = ds_device_hash(p_secret)
   order by s.acquired_at asc;
$$;

create or replace function public.remove_my_postcard(p_secret text, p_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_device text := ds_device_hash(p_secret);
begin
  update ds_postcards
     set status = 'removed'
   where id = p_id and device_hash = v_device;
  return found;
end $$;

create or replace function public.report_content(
  p_postcard uuid,
  p_reply    uuid,
  p_reason   text,
  p_detail   text,
  p_contact  text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare v_id uuid;
begin
  insert into ds_reports (postcard_id, reply_id, reason, detail, contact)
  values (p_postcard, p_reply, p_reason, left(p_detail, 1000), left(p_contact, 200))
  returning id into v_id;

  if p_postcard is not null then
    update ds_postcards set report_count = report_count + 1 where id = p_postcard;
  end if;
  return v_id;
end $$;

-- ---------------------------------------------------------------------------
-- grants: anonymous clients may only call these functions
-- ---------------------------------------------------------------------------
revoke all on public.ds_postcards, public.ds_replies, public.ds_passport,
              public.ds_reports, public.ds_events from anon, authenticated;

grant execute on function public.send_postcard(text, ds_mailbox, ds_art, text, text, text, text, text, text) to anon;
grant execute on function public.draw_postcard(text, ds_mailbox) to anon;
grant execute on function public.reply_to_postcard(text, uuid, text, text) to anon;
grant execute on function public.get_passport(text) to anon;
grant execute on function public.remove_my_postcard(text, uuid) to anon;
grant execute on function public.report_content(uuid, uuid, text, text, text) to anon;

-- ---------------------------------------------------------------------------
-- operator view for moderation (service_role only)
-- ---------------------------------------------------------------------------
create or replace view public.ds_recent_reports as
  select r.id, r.reason, r.detail, r.status, r.created_at,
         p.body as postcard_body, p.lang as postcard_lang, p.status as postcard_status,
         rep.body as reply_body
    from ds_reports r
    left join ds_postcards p on p.id = r.postcard_id
    left join ds_replies rep on rep.id = r.reply_id
   order by r.created_at desc;

revoke all on public.ds_recent_reports from anon, authenticated;
