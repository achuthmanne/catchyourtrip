-- Run this in Supabase Dashboard -> SQL Editor (project: oktkdhrnvzkwezrnuags)
-- Records one-time Terms & Conditions acceptance proof per host account for legal audit.

alter table public.hosts
  add column if not exists terms_accepted_at timestamptz,
  add column if not exists terms_version text;

create table if not exists public.host_terms_acceptances (
  id uuid primary key default gen_random_uuid(),
  host_id uuid references public.hosts(id) on delete set null,
  auth_user_id uuid not null unique references auth.users(id) on delete cascade,
  host_name text,
  host_email text,
  terms_version text not null default '2026-12-24',
  user_agent text,
  accepted_at timestamptz not null default now()
);

create index if not exists idx_host_terms_acceptances_host_id
  on public.host_terms_acceptances (host_id);

alter table public.host_terms_acceptances enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'host_terms_acceptances'
      and policyname = 'host_terms_own_select'
  ) then
    create policy host_terms_own_select on public.host_terms_acceptances
      for select
      to authenticated
      using (auth_user_id = (select auth.uid()));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'host_terms_acceptances'
      and policyname = 'host_terms_own_insert'
  ) then
    create policy host_terms_own_insert on public.host_terms_acceptances
      for insert
      to authenticated
      with check (auth_user_id = (select auth.uid()));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'host_terms_acceptances'
      and policyname = 'host_terms_own_update'
  ) then
    create policy host_terms_own_update on public.host_terms_acceptances
      for update
      to authenticated
      using (auth_user_id = (select auth.uid()))
      with check (auth_user_id = (select auth.uid()));
  end if;
end $$;

grant select, insert, update on public.host_terms_acceptances to authenticated;
