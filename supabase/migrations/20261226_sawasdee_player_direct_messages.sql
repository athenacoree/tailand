create table if not exists public.player_direct_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now(),
  constraint player_direct_messages_no_self check (sender_id <> recipient_id)
);
create index if not exists player_direct_messages_pair_created_idx
  on public.player_direct_messages (sender_id, recipient_id, created_at desc);
create index if not exists player_direct_messages_recipient_created_idx
  on public.player_direct_messages (recipient_id, created_at desc);
alter table public.player_direct_messages enable row level security;
revoke all on public.player_direct_messages from anon;
grant select, insert on public.player_direct_messages to authenticated;
drop policy if exists "Players can read their direct messages" on public.player_direct_messages;
create policy "Players can read their direct messages"
  on public.player_direct_messages for select to authenticated
  using ((select auth.uid()) = sender_id or (select auth.uid()) = recipient_id);
drop policy if exists "Players can send direct messages as themselves" on public.player_direct_messages;
create policy "Players can send direct messages as themselves"
  on public.player_direct_messages for insert to authenticated
  with check ((select auth.uid()) = sender_id and (select auth.uid()) <> recipient_id);
