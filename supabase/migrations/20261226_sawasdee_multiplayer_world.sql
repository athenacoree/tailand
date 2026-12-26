create table if not exists public.world_messages (
  id uuid primary key default gen_random_uuid(),
  world_key text not null check (world_key ~ '^(city|region):[a-z0-9_-]{1,48}$'),
  user_id uuid not null references auth.users(id) on delete cascade,
  player_name text not null check (char_length(player_name) between 1 and 32),
  body text not null check (char_length(body) between 1 and 300),
  created_at timestamptz not null default now()
);
create index if not exists world_messages_world_created_idx on public.world_messages (world_key, created_at desc);
alter table public.world_messages enable row level security;
revoke all on public.world_messages from anon;
grant select, insert on public.world_messages to authenticated;
drop policy if exists "Players can read world chat" on public.world_messages;
create policy "Players can read world chat" on public.world_messages for select to authenticated using (true);
drop policy if exists "Players can send as themselves" on public.world_messages;
create policy "Players can send as themselves" on public.world_messages for insert to authenticated with check (
  user_id = (select auth.uid())
  and char_length(trim(player_name)) between 1 and 32
  and char_length(trim(body)) between 1 and 300
);
drop policy if exists "Players can delete own world messages" on public.world_messages;
create policy "Players can delete own world messages" on public.world_messages for delete to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Sawasdee world channels readable by signed-in players" on realtime.messages;
create policy "Sawasdee world channels readable by signed-in players" on realtime.messages for select to authenticated using (
  (select auth.uid()) is not null and (select realtime.topic()) like 'world:%' and extension in ('presence', 'broadcast')
);
drop policy if exists "Sawasdee world channels writable by signed-in players" on realtime.messages;
create policy "Sawasdee world channels writable by signed-in players" on realtime.messages for insert to authenticated with check (
  (select auth.uid()) is not null and (select realtime.topic()) like 'world:%' and extension in ('presence', 'broadcast')
);
