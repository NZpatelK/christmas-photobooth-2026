-- Santa Photobooth — automatic wipe when the booth closes.
--
-- Runs inside Supabase at midnight New Zealand time on 31 December
-- (11:00 UTC on 31 Dec; pg_cron schedules are in UTC). It is a backstop
-- for the app's own closing wipe (/api/cron/purge), so the data is deleted
-- even if the website is down at midnight.
--
-- If you change NEXT_PUBLIC_BOOTH_CLOSES_AT, change the schedule below too.
-- Run this once in Supabase → SQL Editor. Safe to run again.

create extension if not exists pg_cron;

create or replace function public.booth_closing_wipe()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.participants where true;
  delete from public.sessions where true;
  -- Photo files: newer Supabase projects only allow deleting files through
  -- the Storage API. If that blocks this step, the app's wipe removes them
  -- (and without their rows they can no longer be opened anyway).
  begin
    delete from storage.objects where bucket_id = 'booth-photos';
  exception when others then
    raise notice 'photo files left for the app wipe: %', sqlerrm;
  end;
end;
$$;

-- only the database itself may run it
revoke all on function public.booth_closing_wipe() from public, anon, authenticated;

select cron.unschedule(jobid) from cron.job where jobname = 'booth-closing-wipe';
select cron.schedule('booth-closing-wipe', '0 11 31 12 *', $$ select public.booth_closing_wipe(); $$);

-- Check it is scheduled:
--   select jobname, schedule, active from cron.job where jobname = 'booth-closing-wipe';
