-- Sawasdee Life online layer. Local browser saves remain the offline source of truth.
create table if not exists public.game_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  display_name text not null default 'Player',
  created_at timestamptz not null default now()
);
create table if not exists public.game_saves (
  player_id uuid primary key references auth.users(id) on delete cascade,
  save_data jsonb not null,
  updated_at timestamptz not null default now()
);
create table if not exists public.social_relationships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users(id) on delete cascade,
  target_id uuid not null references auth.users(id) on delete cascade,
  relationship_type text not null check (relationship_type in ('friend','partner','married')),
  status text not null default 'pending' check (status in ('pending','accepted','rejected','ended')),
  created_at timestamptz not null default now(),
  unique(requester_id,target_id,relationship_type),
  check (requester_id <> target_id)
);
create table if not exists public.prenuptial_contracts (
  id uuid primary key default gen_random_uuid(),
  party_a uuid not null references auth.users(id),
  party_b uuid not null references auth.users(id),
  terms jsonb not null default '{}'::jsonb,
  signatures uuid[] not null default '{}',
  status text not null default 'draft' check (status in ('draft','pending','active','disputed','void')),
  created_at timestamptz not null default now(),
  check (party_a <> party_b)
);
create table if not exists public.player_properties (
  id uuid primary key default gen_random_uuid(),
  property_key text not null,
  title text not null,
  region_id text not null,
  created_by uuid not null references auth.users(id),
  contract_id uuid references public.prenuptial_contracts(id),
  ownership jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create table if not exists public.divorce_cases (
  id uuid primary key default gen_random_uuid(),
  party_a uuid not null references auth.users(id),
  party_b uuid not null references auth.users(id),
  contract_id uuid references public.prenuptial_contracts(id),
  disputed_property_ids uuid[] not null default '{}',
  claims jsonb not null default '{}'::jsonb,
  ruling jsonb,
  status text not null default 'filed' check (status in ('filed','negotiation','court_review','resolved','withdrawn')),
  filed_at timestamptz not null default now(),
  resolved_at timestamptz,
  check (party_a <> party_b)
);
create table if not exists public.divorce_case_events (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.divorce_cases(id) on delete cascade,
  actor_id uuid references auth.users(id),
  event_type text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.game_profiles enable row level security;
alter table public.game_saves enable row level security;
alter table public.social_relationships enable row level security;
alter table public.prenuptial_contracts enable row level security;
alter table public.player_properties enable row level security;
alter table public.divorce_cases enable row level security;
alter table public.divorce_case_events enable row level security;
create policy "Profiles are readable by authenticated players" on public.game_profiles for select to authenticated using (true);
create policy "Players manage their own profile" on public.game_profiles for all to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create policy "Players read their own saves" on public.game_saves for select to authenticated using (auth.uid() = player_id);
create policy "Players write their own saves" on public.game_saves for all to authenticated using (auth.uid() = player_id) with check (auth.uid() = player_id);
create policy "Relationship participants can read" on public.social_relationships for select to authenticated using (auth.uid() in (requester_id,target_id));
create policy "Players create relationship requests" on public.social_relationships for insert to authenticated with check (auth.uid() = requester_id);
create policy "Participants update relationships" on public.social_relationships for update to authenticated using (auth.uid() in (requester_id,target_id)) with check (auth.uid() in (requester_id,target_id));
create policy "Contract parties can read" on public.prenuptial_contracts for select to authenticated using (auth.uid() in (party_a,party_b));
create policy "Party A creates contract" on public.prenuptial_contracts for insert to authenticated with check (auth.uid() = party_a);
create policy "Contract parties update" on public.prenuptial_contracts for update to authenticated using (auth.uid() in (party_a,party_b)) with check (auth.uid() in (party_a,party_b));
create policy "Property owners can read" on public.player_properties for select to authenticated using (
  created_by = auth.uid() or exists (
    select 1 from jsonb_array_elements(ownership) share
    where share->>'ownerId' = auth.uid()::text
  )
);
create policy "Creator registers property" on public.player_properties for insert to authenticated with check (created_by = auth.uid());
create policy "Creator and owners update property" on public.player_properties for update to authenticated using (
  created_by = auth.uid() or exists (
    select 1 from jsonb_array_elements(ownership) share
    where share->>'ownerId' = auth.uid()::text
  )
) with check (created_by = auth.uid() or exists (
  select 1 from jsonb_array_elements(ownership) share
  where share->>'ownerId' = auth.uid()::text
));
create policy "Divorce parties can read" on public.divorce_cases for select to authenticated using (auth.uid() in (party_a,party_b));
create policy "A party may file divorce" on public.divorce_cases for insert to authenticated with check (auth.uid() in (party_a,party_b));
create policy "Divorce parties may submit claims" on public.divorce_cases for update to authenticated using (auth.uid() in (party_a,party_b)) with check (auth.uid() in (party_a,party_b));
create policy "Case parties read events" on public.divorce_case_events for select to authenticated using (
  exists (select 1 from public.divorce_cases c where c.id = case_id and auth.uid() in (c.party_a,c.party_b))
);
create policy "Case parties add events" on public.divorce_case_events for insert to authenticated with check (
  actor_id = auth.uid() and exists (select 1 from public.divorce_cases c where c.id = case_id and auth.uid() in (c.party_a,c.party_b))
);
