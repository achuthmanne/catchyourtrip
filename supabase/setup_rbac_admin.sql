-- Run this in Supabase Dashboard -> SQL Editor (project: oktkdhrnvzkwezrnuags)
-- Sets up strict Role-Based Access Control (RBAC) for /admin using public.hosts.role

-- 1. Add immutable-to-clients `role` column on public.hosts (default: 'user')
alter table public.hosts
  add column if not exists role text not null default 'user';

alter table public.hosts
  drop constraint if exists hosts_role_check;

alter table public.hosts
  add constraint hosts_role_check check (role in ('user', 'admin'));

create index if not exists idx_hosts_role
  on public.hosts (role);

-- 2. Prevent authenticated/anon browser clients from escalating their own role via Supabase REST
create or replace function public.protect_hosts_role_column()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  jwt_role text := coalesce(current_setting('request.jwt.claim.role', true), '');
begin
  -- Allow SQL Editor (postgres / supabase_admin) and server-side service_role calls
  if current_user in ('postgres', 'supabase_admin') or jwt_role = 'service_role' then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.role := 'user';
    return new;
  end if;

  if tg_op = 'UPDATE' and new.role is distinct from old.role then
    raise exception 'RBAC_ROLE_PROTECTED: only database admin can assign roles'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_hosts_role on public.hosts;

create trigger trg_protect_hosts_role
  before insert or update on public.hosts
  for each row
  execute function public.protect_hosts_role_column();

-- 3. Convenience SQL helper for future admin-scoped RLS policies or RPCs
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.hosts
    where auth_user_id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- 4. Promote ONLY YOUR Google sign-in email to 'admin':
-- Replace 'your-email@gmail.com' with your exact login email and run this query!
-- update public.hosts
-- set role = 'admin'
-- where lower(email) = lower('your-email@gmail.com');
