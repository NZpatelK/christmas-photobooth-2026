-- Upgrade for: same-room mode, pose packs, 24-hour deletion after completion.
-- Safe to run more than once. (New projects: just run ../schema.sql instead.)

-- 'together' = couple/group in the same room on one device
alter table public.sessions drop constraint if exists sessions_mode_check;
alter table public.sessions
  add constraint sessions_mode_check check (mode in ('turns', 'live', 'together'));

-- which set of pose prompts to show ('free' = no guides)
alter table public.sessions
  add column if not exists pose_pack text not null default 'sweethearts';
alter table public.sessions drop constraint if exists sessions_pose_pack_check;
alter table public.sessions
  add constraint sessions_pose_pack_check
  check (pose_pack in ('sweethearts', 'besties', 'family', 'festive', 'free'));

-- when the photoshoot was completed; the app then sets expires_at to +24 hours
alter table public.sessions add column if not exists completed_at timestamptz;

-- unfinished photoshoots are kept for 7 days (the app also caps every
-- session at the 31 December closing)
alter table public.sessions alter column expires_at set default now() + interval '7 days';
