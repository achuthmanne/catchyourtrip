-- Run this in Supabase Dashboard -> SQL Editor (project: oktkdhrnvzkwezrnuags)
-- Upgrades public.hosts so Google OAuth accounts can link cleanly & store Verified Seller status.

alter table public.hosts
  add column if not exists auth_user_id uuid unique references auth.users(id) on delete set null,
  add column if not exists email text,
  add column if not exists avatar_url text,
  add column if not exists whatsapp_verified boolean not null default false;

alter table public.hosts
  alter column phone drop not null;

create unique index if not exists hosts_email_unique_idx
  on public.hosts (lower(email))
  where email is not null;
