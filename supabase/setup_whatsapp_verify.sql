-- Run this in Supabase Dashboard -> SQL Editor (project: oktkdhrnvzkwezrnuags)
-- Sets up 0-cost Tap-to-Verify WhatsApp number verification per phone number.

alter table public.hosts
  add column if not exists verified_phones text[] not null default '{}';

alter table public.tickets
  add column if not exists whatsapp_verified boolean not null default false;

-- Backfill any existing verified host phone numbers
update public.hosts
set verified_phones = array[phone]
where whatsapp_verified = true
  and phone is not null
  and length(trim(phone)) = 10
  and not (phone = any(verified_phones));

update public.tickets t
set whatsapp_verified = true
from public.hosts h
where t.host_id = h.id
  and t.whatsapp_phone = any(h.verified_phones)
  and t.whatsapp_verified = false;

create table if not exists public.whatsapp_verifications (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.hosts(id) on delete cascade,
  phone text not null,
  code text not null unique,
  status text not null default 'pending' check (status in ('pending', 'verified', 'expired')),
  verified_sender_wa text,
  expires_at timestamptz not null,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_whatsapp_verifications_host_phone
  on public.whatsapp_verifications (host_id, phone, status);

create index if not exists idx_whatsapp_verifications_code
  on public.whatsapp_verifications (code);

alter table public.whatsapp_verifications enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'whatsapp_verifications'
      and policyname = 'wa_verifications_own_select'
  ) then
    create policy wa_verifications_own_select on public.whatsapp_verifications
      for select
      to authenticated
      using (
        exists (
          select 1 from public.hosts h
          where h.id = whatsapp_verifications.host_id
            and h.auth_user_id = (select auth.uid())
        )
      );
  end if;
end $$;

-- Recreate active_tickets with security_invoker = true, whatsapp_verified, and vote moderation columns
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
  and journey_date >= (now() at time zone 'Asia/Kolkata')::date
  and coalesce(is_hidden, false) = false;

grant select on public.active_tickets to anon, authenticated;
