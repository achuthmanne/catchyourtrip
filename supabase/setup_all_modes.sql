-- Run this in Supabase Dashboard -> SQL Editor (project: oktkdhrnvzkwezrnuags)
-- Updates mode constraints on tickets (and urgent_requests) to allow cab, movie, event, and hotel listings.

do $$
declare
  r record;
begin
  for r in
    select conname
    from pg_constraint
    where conrelid = 'public.tickets'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%mode%'
  loop
    execute format('alter table public.tickets drop constraint if exists %I', r.conname);
  end loop;

  alter table public.tickets
    add constraint tickets_mode_check
    check (mode in ('train', 'bus', 'cab', 'movie', 'event', 'hotel', 'voucher'));

  if to_regclass('public.urgent_requests') is not null then
    for r in
      select conname
      from pg_constraint
      where conrelid = 'public.urgent_requests'::regclass
        and contype = 'c'
        and pg_get_constraintdef(oid) ilike '%mode%'
    loop
      execute format('alter table public.urgent_requests drop constraint if exists %I', r.conname);
    end loop;

    alter table public.urgent_requests
      add constraint urgent_requests_mode_check
      check (mode in ('train', 'bus', 'cab', 'movie', 'event', 'hotel', 'voucher'));
  end if;
end $$;
