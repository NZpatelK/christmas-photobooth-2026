-- Christmas Photobooth — Supabase schema
-- Run this once in the Supabase SQL editor (Dashboard → SQL → New query).
--
-- Security model
-- --------------
-- * Every table has Row Level Security enabled with NO policies for the
--   anon/authenticated roles, so the public anon key can't read or write
--   anything directly.
-- * All reads/writes go through the Next.js route handlers in src/app/api,
--   which use the service-role key on the server only.
-- * A session id is a long random, unguessable capability. Each participant
--   also gets a secret token (only its SHA-256 hash is stored) which is
--   required for uploading photos, completing a half and editing the design.
-- * Photos live in a PRIVATE storage bucket and are served via short-lived
--   signed URLs.
-- * Realtime uses Broadcast messages on channel "booth:<sessionId>" that carry
--   no data — just a "something changed" ping — so clients refetch through
--   the API.
-- * Live sessions also use Broadcast on "live:<sessionId>" for WebRTC
--   signalling (connection offers) and the shared countdown. Video flows
--   peer-to-peer between the two browsers and is never stored.

create extension if not exists pgcrypto;

create table if not exists public.sessions (
  id          text primary key,
  title       text not null,
  host_note   text,
  -- 'turns': A shoots, then invites B · 'live': both shoot together in real time
  -- 'together': a couple or group in the same room on one device
  mode        text not null default 'turns',
  pose_pack   text not null default 'sweethearts',
  completed_at timestamptz,
  status      text not null default 'waiting_host'
              check (status in ('waiting_host', 'waiting_guest', 'guest_shooting', 'ready')),
  design      jsonb,
  created_at  timestamptz not null default now(),
  -- 7 days for unfinished photoshoots; the app sets it to completed_at + 24 hours
  -- on completion, and never later than the 31 December closing
  expires_at  timestamptz not null default now() + interval '7 days'
);

create table if not exists public.participants (
  id            uuid primary key default gen_random_uuid(),
  session_id    text not null references public.sessions(id) on delete cascade,
  role          text not null check (role in ('host', 'guest')),
  name          text not null check (char_length(name) between 1 and 40),
  token_hash    text not null,
  completed_at  timestamptz,
  created_at    timestamptz not null default now(),
  -- one host and one guest per session: prevents duplicate participants,
  -- even if two people open the invitation at the same moment
  unique (session_id, role)
);

create table if not exists public.photos (
  id              uuid primary key default gen_random_uuid(),
  session_id      text not null references public.sessions(id) on delete cascade,
  participant_id  uuid not null references public.participants(id) on delete cascade,
  slot            smallint not null check (slot between 0 and 3),
  storage_path    text not null,
  updated_at      timestamptz not null default now(),
  unique (participant_id, slot)
);

-- columns added after the first release (no-ops on a fresh install)
alter table public.sessions add column if not exists mode text not null default 'turns';
alter table public.sessions add column if not exists pose_pack text not null default 'sweethearts';
alter table public.sessions add column if not exists completed_at timestamptz;
alter table public.sessions alter column expires_at set default now() + interval '7 days';
alter table public.sessions drop constraint if exists sessions_mode_check;
alter table public.sessions add constraint sessions_mode_check check (mode in ('turns', 'live', 'together'));
alter table public.sessions drop constraint if exists sessions_pose_pack_check;
alter table public.sessions add constraint sessions_pose_pack_check
  check (pose_pack in ('sweethearts', 'besties', 'family', 'festive', 'free'));

create index if not exists participants_session_idx on public.participants (session_id);
create index if not exists photos_session_idx on public.photos (session_id);

alter table public.sessions     enable row level security;
alter table public.participants enable row level security;
alter table public.photos       enable row level security;
-- (intentionally no policies: only the service role may access these tables)

-- Private bucket for photos (5 MB per file, images only)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('booth-photos', 'booth-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Deleting expired photoshoots (24 h after completion, 7 days if unfinished,
-- everything at the 31 December closing) is done by the app's
-- GET /api/cron/purge, which removes the photo FILES as well as the rows.
-- Don't delete rows here directly: that would orphan the photos in storage.
--
-- Run it hourly. On Vercel, vercel.json already schedules it (set CRON_SECRET).
-- Anywhere else, you can let Supabase call it (enable pg_cron + pg_net first):
--
-- select cron.schedule('booth-purge', '0 * * * *', $$
--   select net.http_get(
--     url := 'https://YOUR-SITE/api/cron/purge',
--     headers := jsonb_build_object('Authorization', 'Bearer YOUR-CRON-SECRET'));
-- $$);
