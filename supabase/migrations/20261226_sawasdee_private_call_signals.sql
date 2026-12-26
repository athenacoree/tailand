create table if not exists public.player_call_signals (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  sender_name text not null check (char_length(sender_name) between 1 and 32),
  kind text not null check (kind in ('offer','answer','ice','hangup','reject')),
  payload jsonb,
  created_at timestamptz not null default now(),
  constraint player_call_signals_no_self check (sender_id <> recipient_id)
);
create index if not exists player_call_signals_recipient_created_idx
  on public.player_call_signals (recipient_id, created_at desc);
alter table public.player_call_signals enable row level security;
revoke all on public.player_call_signals from anon;
grant select, insert on public.player_call_signals to authenticated;
drop policy if exists "Players can read their call signals" on public.player_call_signals;
create policy "Players can read their call signals"
  on public.player_call_signals for select to authenticated
  using ((select auth.uid()) = sender_id or (select auth.uid()) = recipient_id);
drop policy if exists "Players can create their call signals" on public.player_call_signals;
create policy "Players can create their call signals"
  on public.player_call_signals for insert to authenticated
  with check ((select auth.uid()) = sender_id and (select auth.uid()) <> recipient_id);
