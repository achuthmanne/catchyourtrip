-- Run this in Supabase Dashboard -> SQL Editor (project: oktkdhrnvzkwezrnuags)
-- Adds 1-vote-per-account Like/Dislike tracking with official dislike reasons and atomic counts.

alter table public.tickets
  add column if not exists likes_count integer not null default 0,
  add column if not exists dislikes_count integer not null default 0,
  add column if not exists dislike_alert_sent boolean not null default false,
  add column if not exists is_hidden boolean not null default false,
  add column if not exists hidden_reason text;

create table if not exists public.ticket_votes (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets(id) on delete cascade,
  auth_user_id uuid not null references auth.users(id) on delete cascade,
  vote_type text not null check (vote_type in ('like', 'dislike')),
  reason text,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (ticket_id, auth_user_id)
);

create index if not exists idx_ticket_votes_ticket_id
  on public.ticket_votes (ticket_id, vote_type);

alter table public.ticket_votes enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'ticket_votes' and policyname = 'ticket_votes_own_select'
  ) then
    create policy ticket_votes_own_select on public.ticket_votes
      for select
      to authenticated
      using (auth_user_id = (select auth.uid()));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'ticket_votes' and policyname = 'ticket_votes_own_insert'
  ) then
    create policy ticket_votes_own_insert on public.ticket_votes
      for insert
      to authenticated
      with check (auth_user_id = (select auth.uid()));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'ticket_votes' and policyname = 'ticket_votes_own_update'
  ) then
    create policy ticket_votes_own_update on public.ticket_votes
      for update
      to authenticated
      using (auth_user_id = (select auth.uid()))
      with check (auth_user_id = (select auth.uid()));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'ticket_votes' and policyname = 'ticket_votes_own_delete'
  ) then
    create policy ticket_votes_own_delete on public.ticket_votes
      for delete
      to authenticated
      using (auth_user_id = (select auth.uid()));
  end if;
end $$;

grant select, insert, update, delete on public.ticket_votes to authenticated;

-- Sync tickets.likes_count & tickets.dislikes_count on every vote change
create or replace function public.sync_ticket_vote_counts()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ticket_id uuid;
  v_likes integer := 0;
  v_dislikes integer := 0;
begin
  v_ticket_id := coalesce(new.ticket_id, old.ticket_id);

  select
    count(*) filter (where vote_type = 'like'),
    count(*) filter (where vote_type = 'dislike')
  into v_likes, v_dislikes
  from public.ticket_votes
  where ticket_id = v_ticket_id;

  update public.tickets
  set
    likes_count = coalesce(v_likes, 0),
    dislikes_count = coalesce(v_dislikes, 0)
  where id = v_ticket_id;

  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_sync_ticket_vote_counts on public.ticket_votes;

create trigger trg_sync_ticket_vote_counts
  after insert or update or delete on public.ticket_votes
  for each row
  execute function public.sync_ticket_vote_counts();

-- Recreate active_tickets to expose likes_count and dislikes_count
drop view if exists public.active_tickets;

create view public.active_tickets
with (security_invoker = true) as
select
  id,
  host_id,
  mode,
  train_number,
  route_stops,
  boarding_point,
  dropping_point,
  seat_preference,
  service_name,
  origin,
  destination,
  journey_date,
  arrival_date,
  departure_time,
  arrival_time,
  seat_class,
  ticket_status,
  price,
  original_price,
  ticket_count,
  is_negotiable,
  original_price_only,
  whatsapp_phone,
  whatsapp_verified,
  likes_count,
  dislikes_count,
  host_name,
  notes,
  availability,
  created_at
from public.tickets
where availability in ('available', 'on hold')
  and journey_date >= current_date
  and is_hidden = false;

grant select on public.active_tickets to anon, authenticated;
