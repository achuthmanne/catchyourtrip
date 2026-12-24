-- Run this in Supabase Dashboard -> SQL Editor (project: oktkdhrnvzkwezrnuags)
-- Tracks automated host reminder emails (3-day check-in & 1-2 day pre-expiry) so no host is emailed twice for the same milestone.

alter table public.tickets
  add column if not exists checkin_reminder_sent_at timestamptz,
  add column if not exists expiry_reminder_sent_at timestamptz;

create index if not exists idx_tickets_active_reminders
  on public.tickets (journey_date, availability, is_hidden)
  where availability in ('available', 'on hold') and is_hidden = false;
