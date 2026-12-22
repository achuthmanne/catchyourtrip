-- Run this in Supabase Dashboard -> SQL Editor (project: oktkdhrnvzkwezrnuags)
-- Upgrades public.hosts for Google OAuth + Email Auth, welcome tracking, and authenticated RLS.

alter table public.hosts
  add column if not exists auth_user_id uuid unique references auth.users(id) on delete set null,
  add column if not exists email text,
  add column if not exists avatar_url text,
  add column if not exists whatsapp_verified boolean not null default false,
  add column if not exists welcome_email_sent boolean not null default false;

alter table public.hosts
  alter column phone drop not null;

create unique index if not exists hosts_email_unique_idx
  on public.hosts (lower(email))
  where email is not null;

-- Ensure authenticated users can read/create/update their own hosts row
grant select, insert, update on public.hosts to authenticated;
grant select, insert, update, delete on public.tickets to authenticated;
grant select on public.active_tickets to anon, authenticated;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'hosts' and policyname = 'hosts_authenticated_own_all'
  ) then
    create policy hosts_authenticated_own_all on public.hosts
      for all
      to authenticated
      using (auth_user_id = (select auth.uid()))
      with check (auth_user_id = (select auth.uid()));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'tickets' and policyname = 'tickets_public_read_active'
  ) then
    create policy tickets_public_read_active on public.tickets
      for select
      to anon, authenticated
      using (
        availability in ('available', 'on hold')
        and journey_date >= current_date
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'tickets' and policyname = 'tickets_authenticated_own_all'
  ) then
    create policy tickets_authenticated_own_all on public.tickets
      for all
      to authenticated
      using (
        exists (
          select 1 from public.hosts h
          where h.id = tickets.host_id
            and h.auth_user_id = (select auth.uid())
        )
      )
      with check (
        exists (
          select 1 from public.hosts h
          where h.id = tickets.host_id
            and h.auth_user_id = (select auth.uid())
        )
      );
  end if;
end $$;
