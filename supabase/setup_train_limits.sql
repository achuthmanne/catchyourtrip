-- Run this in Supabase Dashboard -> SQL Editor (project: oktkdhrnvzkwezrnuags)
-- Enforces max 3 active train tickets per host account and prevents duplicate active train listings.

create or replace function public.enforce_train_ticket_limits()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_active_count integer := 0;
  v_dup_exists boolean := false;
  v_train_key text;
begin
  if new.mode <> 'train' then
    return new;
  end if;

  if new.ticket_count is null or new.ticket_count < 1 or new.ticket_count > 3 then
    raise exception 'TRAIN_LIMIT_COUNT: max 3 train tickets allowed per account';
  end if;

  -- Only enforce active quota & duplicate checks when listing is active (not sold) and future/today
  if new.availability not in ('available', 'on hold') or new.journey_date < current_date then
    return new;
  end if;

  -- Prevent concurrent inserts/updates for the same host from racing past 3
  perform pg_advisory_xact_lock(hashtext(coalesce(new.host_id::text, '')));

  select coalesce(sum(t.ticket_count), 0)
  into v_active_count
  from public.tickets t
  where t.host_id = new.host_id
    and t.id is distinct from new.id
    and t.mode = 'train'
    and t.availability in ('available', 'on hold')
    and t.journey_date >= current_date;

  if v_active_count + new.ticket_count > 3 then
    raise exception 'TRAIN_LIMIT_EXCEEDED: max 3 active train tickets allowed per account (% already active)', v_active_count;
  end if;

  v_train_key := coalesce(
    nullif(trim(coalesce(new.train_number, '')), ''),
    lower(trim(coalesce(new.service_name, '')))
  );

  select exists (
    select 1
    from public.tickets t
    where t.host_id = new.host_id
      and t.id is distinct from new.id
      and t.mode = 'train'
      and t.availability in ('available', 'on hold')
      and t.journey_date = new.journey_date
      and coalesce(
        nullif(trim(coalesce(t.train_number, '')), ''),
        lower(trim(coalesce(t.service_name, '')))
      ) = v_train_key
      and lower(trim(t.origin)) = lower(trim(new.origin))
      and lower(trim(t.destination)) = lower(trim(new.destination))
      and lower(trim(coalesce(t.seat_class, 'Standard'))) = lower(trim(coalesce(new.seat_class, 'Standard')))
  )
  into v_dup_exists;

  if v_dup_exists then
    raise exception 'TRAIN_DUPLICATE_LISTING: duplicate active train listing for this train, date, route, and class';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_train_ticket_limits on public.tickets;

create trigger trg_enforce_train_ticket_limits
  before insert or update on public.tickets
  for each row
  execute function public.enforce_train_ticket_limits();
