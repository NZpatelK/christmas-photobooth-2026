-- Santa Photobooth — hourly clean-up inside Supabase.
--
-- The Vercel Hobby plan only allows daily cron jobs, so this job keeps the
-- "deleted 24 hours after the photoshoot is complete" promise on time:
-- every hour it deletes expired photoshoots (their people and photo records
-- go with them). The photo files are removed by the website's daily job
-- (/api/cron/purge), and without their photoshoot they can't be opened.
--
-- Run this once in Supabase → SQL Editor. Safe to run again.

create extension if not exists pg_cron;

create or replace function public.booth_delete_expired()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.sessions where expires_at < now();
$$;

revoke all on function public.booth_delete_expired() from public, anon, authenticated;

select cron.unschedule(jobid) from cron.job where jobname = 'booth-hourly-expiry';
select cron.schedule('booth-hourly-expiry', '0 * * * *', $$ select public.booth_delete_expired(); $$);

-- Check it is scheduled:
--   select jobname, schedule, active from cron.job where jobname like 'booth-%';
