-- ============================================================================
-- Task 8 — Event website schema (Supabase / PostgreSQL)
--
-- HOW TO RUN: Supabase dashboard → SQL Editor → New query → paste this whole
-- file → Run. It is safe to run again (IF NOT EXISTS / OR REPLACE).
--
-- THE DEFENDABLE CORE — why the seat limit cannot be beaten:
-- Application code that counts seats and then inserts has a race: two
-- people registering for the last seat at the same moment can both count
-- "1 seat left" and both insert. So the decision lives HERE, in one
-- database function, register_for_event():
--   1. It locks the event row (SELECT ... FOR UPDATE). Every registration
--      for that event queues behind that lock — they are serialised.
--   2. Inside the lock it counts confirmed registrations. That count
--      cannot change underneath it, because no other registration for
--      this event can be mid-insert at the same time.
--   3. It inserts 'confirmed' if a seat is free, else 'waitlist'.
-- Two simultaneous registrations for the last seat therefore produce
-- exactly one confirmed and one waitlisted. Guaranteed by the database,
-- not by careful timing in JavaScript.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Tables
-- ----------------------------------------------------------------------------

create table if not exists public.events (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique,
  title        text not null,
  description  text not null default '',
  venue        text not null default '',
  starts_at    timestamptz not null,
  capacity     integer not null check (capacity > 0),
  is_published boolean not null default true,
  created_at   timestamptz not null default now()
);

create table if not exists public.registrations (
  id         uuid primary key default gen_random_uuid(),
  event_id   uuid not null references public.events (id) on delete cascade,
  name       text not null check (char_length(btrim(name)) between 2 and 80),
  email      text not null,
  phone      text,
  status     text not null check (status in ('confirmed', 'waitlist', 'cancelled')),
  created_at timestamptz not null default now()
);

-- One active registration per email per event (case-insensitive).
-- Partial index: a cancelled registration does not block re-registering.
create unique index if not exists registrations_one_active_per_email
  on public.registrations (event_id, lower(email))
  where status <> 'cancelled';

create index if not exists registrations_event_status_idx
  on public.registrations (event_id, status, created_at);

-- Organiser allowlist. Logging in is not enough — the account's email must
-- be listed here before any RLS policy lets it see registrations.
-- Manage rows from the SQL editor only (no write policies below).
create table if not exists public.organisers (
  email      text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Helper: is the signed-in user an organiser?
-- SECURITY DEFINER so it can read the allowlist without tripping RLS, and
-- a fixed search_path so it cannot be hijacked by a caller's schema.
-- ----------------------------------------------------------------------------

create or replace function public.is_organiser()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.organisers
    where email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- ----------------------------------------------------------------------------
-- Row Level Security
-- ----------------------------------------------------------------------------

alter table public.events        enable row level security;
alter table public.registrations enable row level security;
alter table public.organisers    enable row level security;

-- Data API grants. Newer Supabase projects do NOT grant table access to
-- the anon/authenticated roles automatically — RLS policies alone are not
-- enough, the roles also need GRANTs or PostgREST cannot see the tables.
-- RLS above still decides which ROWS each role may touch.
grant usage on schema public to anon, authenticated;
grant select on public.events to anon, authenticated;
grant insert, update, delete on public.events to authenticated;
grant select, update, delete on public.registrations to authenticated;
grant select on public.organisers to authenticated;
-- Deliberately NO grant on registrations to anon and NO insert grant to
-- anyone: register_for_event() (SECURITY DEFINER) is the only way in.

-- Events: anyone may read published events; only organisers write.
drop policy if exists "events are publicly readable when published" on public.events;
create policy "events are publicly readable when published"
  on public.events for select
  using (is_published or public.is_organiser());

drop policy if exists "organisers manage events" on public.events;
create policy "organisers manage events"
  on public.events for all
  using (public.is_organiser())
  with check (public.is_organiser());

-- Registrations: organisers can read/update/delete. There is deliberately
-- NO insert policy for anyone — the only way in is register_for_event()
-- below (SECURITY DEFINER), so nobody can insert a 'confirmed' row
-- directly with the anon key and jump the seat limit.
drop policy if exists "organisers read registrations" on public.registrations;
create policy "organisers read registrations"
  on public.registrations for select
  using (public.is_organiser());

drop policy if exists "organisers update registrations" on public.registrations;
create policy "organisers update registrations"
  on public.registrations for update
  using (public.is_organiser())
  with check (public.is_organiser());

drop policy if exists "organisers delete registrations" on public.registrations;
create policy "organisers delete registrations"
  on public.registrations for delete
  using (public.is_organiser());

-- Organisers table: a signed-in organiser may confirm their own row.
-- No insert/update/delete policies — allowlist changes happen in the
-- SQL editor by the project owner, never from the app.
drop policy if exists "organisers see the allowlist" on public.organisers;
create policy "organisers see the allowlist"
  on public.organisers for select
  using (public.is_organiser());

-- ----------------------------------------------------------------------------
-- register_for_event — the atomic seat-limit function.
-- Returns one row: status is 'confirmed', 'waitlist' (with position),
-- 'already_registered', 'closed' (unpublished or already started) or
-- 'not_found'. Invalid name/email raise an exception instead, because
-- the server already validated with checkRegistration() — reaching here
-- with bad data means someone is calling the RPC directly.
-- ----------------------------------------------------------------------------

create or replace function public.register_for_event(
  p_event_id uuid,
  p_name     text,
  p_email    text,
  p_phone    text default null
)
returns table (status text, registration_id uuid, waitlist_position integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_capacity    integer;
  v_starts_at   timestamptz;
  v_published   boolean;
  v_email       text := lower(btrim(coalesce(p_email, '')));
  v_name        text := btrim(coalesce(p_name, ''));
  v_existing    public.registrations%rowtype;
  v_confirmed   integer;
  v_status      text;
  v_id          uuid;
  v_position    integer := null;
begin
  -- Repeat the server's validation (defence in depth).
  if char_length(v_name) < 2 or char_length(v_name) > 80 then
    raise exception 'invalid_name' using errcode = '22023';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' then
    raise exception 'invalid_email' using errcode = '22023';
  end if;

  -- THE LOCK. Every registration for this event waits here, one at a time.
  select e.capacity, e.starts_at, e.is_published
    into v_capacity, v_starts_at, v_published
    from public.events e
   where e.id = p_event_id
     for update;

  if not found then
    return query select 'not_found'::text, null::uuid, null::integer;
    return;
  end if;

  if not v_published or v_starts_at <= now() then
    return query select 'closed'::text, null::uuid, null::integer;
    return;
  end if;

  -- Same email already holding an active place? Tell them, don't duplicate.
  select r.* into v_existing
    from public.registrations r
   where r.event_id = p_event_id
     and lower(r.email) = v_email
     and r.status <> 'cancelled';

  if found then
    if v_existing.status = 'waitlist' then
      select count(*)::integer into v_position
        from public.registrations r
       where r.event_id = p_event_id
         and r.status = 'waitlist'
         and (r.created_at, r.id) <= (v_existing.created_at, v_existing.id);
    end if;
    return query select 'already_registered'::text, v_existing.id, v_position;
    return;
  end if;

  -- Count inside the lock: this number is stable until we commit.
  select count(*)::integer into v_confirmed
    from public.registrations r
   where r.event_id = p_event_id
     and r.status = 'confirmed';

  v_status := case when v_confirmed < v_capacity then 'confirmed' else 'waitlist' end;

  insert into public.registrations (event_id, name, email, phone, status)
  values (p_event_id, v_name, v_email, nullif(btrim(coalesce(p_phone, '')), ''), v_status)
  returning id into v_id;

  if v_status = 'waitlist' then
    -- Still holding the event lock, so the waitlist count right now IS
    -- this person's position — nobody can slip in ahead of them.
    select count(*)::integer into v_position
      from public.registrations r
     where r.event_id = p_event_id
       and r.status = 'waitlist';
  end if;

  return query select v_status, v_id, v_position;
end;
$$;

-- Public registration: visitors (anon) and signed-in users may call it.
-- It is the ONLY write path into registrations.
revoke all on function public.register_for_event(uuid, text, text, text) from public;
grant execute on function public.register_for_event(uuid, text, text, text)
  to anon, authenticated;

-- ----------------------------------------------------------------------------
-- event_availability — public seat counts WITHOUT exposing who registered.
-- Registrations themselves stay organiser-only under RLS; this function
-- returns numbers only.
-- ----------------------------------------------------------------------------

create or replace function public.event_availability(p_event_id uuid)
returns table (
  capacity       integer,
  confirmed_count integer,
  waitlist_count  integer,
  seats_left      integer
)
language sql
stable
security definer
set search_path = public
as $$
  select
    e.capacity,
    count(r.id) filter (where r.status = 'confirmed')::integer,
    count(r.id) filter (where r.status = 'waitlist')::integer,
    greatest(
      e.capacity - count(r.id) filter (where r.status = 'confirmed'),
      0
    )::integer
  from public.events e
  left join public.registrations r on r.event_id = e.id
  where e.id = p_event_id
    and (e.is_published or public.is_organiser())
  group by e.id, e.capacity;
$$;

revoke all on function public.event_availability(uuid) from public;
grant execute on function public.event_availability(uuid) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- promote_waitlist — organiser frees a seat (cancellation) and the earliest
-- waitlisted person moves up, under the same event-row lock so a fresh
-- registration cannot snatch the seat mid-promotion.
-- Returns how many people were promoted.
-- ----------------------------------------------------------------------------

create or replace function public.promote_waitlist(p_event_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_capacity  integer;
  v_confirmed integer;
  v_promoted  integer := 0;
  v_next_id   uuid;
begin
  if not public.is_organiser() then
    raise exception 'not_an_organiser' using errcode = '42501';
  end if;

  select e.capacity into v_capacity
    from public.events e
   where e.id = p_event_id
     for update;

  if not found then
    return 0;
  end if;

  loop
    select count(*)::integer into v_confirmed
      from public.registrations r
     where r.event_id = p_event_id and r.status = 'confirmed';

    exit when v_confirmed >= v_capacity;

    select r.id into v_next_id
      from public.registrations r
     where r.event_id = p_event_id and r.status = 'waitlist'
     order by r.created_at asc, r.id asc
     limit 1;

    exit when v_next_id is null;

    update public.registrations set status = 'confirmed' where id = v_next_id;
    v_promoted := v_promoted + 1;
  end loop;

  return v_promoted;
end;
$$;

revoke all on function public.promote_waitlist(uuid) from public;
grant execute on function public.promote_waitlist(uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- Seed: one published event so the public page has something real to show.
-- Fixed real event data: Saturday 30 January 2027, 10:00 AM WAT,
-- Molyko, Buea. Edit title/capacity/venue in the dashboard or
-- organiser page later; re-running this file will not overwrite your edits.
-- ----------------------------------------------------------------------------

insert into public.events (slug, title, description, venue, starts_at, capacity)
values (
  'buea-builders-meetup',
  'Buea Builders Meetup',
  'A Saturday morning of live demos and honest talk about building software from Buea. Limited seats — register early, or join the waiting list.',
  'Molyko, Buea, Cameroon',
  timestamptz '2027-01-30 10:00:00+01',
  30
)
on conflict (slug) do nothing;

-- ----------------------------------------------------------------------------
-- AFTER RUNNING THIS FILE, make yourself the organiser (edit the email):
--
--   insert into public.organisers (email) values ('you@example.com')
--   on conflict (email) do nothing;
--
-- Use the SAME email you will sign in with (Authentication → Users →
-- Add user, or sign up through the app once the login page exists).
-- ----------------------------------------------------------------------------
