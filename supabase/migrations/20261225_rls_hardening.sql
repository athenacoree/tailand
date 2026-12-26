-- Tighten collaborative ownership: participants cannot self-award signatures or rewrite court rulings.
drop policy if exists "Contract parties update" on public.prenuptial_contracts;
drop policy if exists "Creator and owners update property" on public.player_properties;
drop policy if exists "Divorce parties may submit claims" on public.divorce_cases;

create policy "Only creator may update property metadata" on public.player_properties
for update to authenticated using (created_by = auth.uid()) with check (created_by = auth.uid());

-- A property starts as 100% owned by its creator. Ownership and contract links
-- are immutable to client roles; only trusted server-side court/contract flows may change them.
revoke update on public.player_properties from authenticated;
grant update (title, region_id) on public.player_properties to authenticated;
drop policy if exists "Creator registers property" on public.player_properties;
create policy "Creator registers solely owned property" on public.player_properties
for insert to authenticated with check (
  created_by = auth.uid()
  and jsonb_typeof(ownership) = 'array'
  and jsonb_array_length(ownership) = 1
  and ownership->0->>'ownerId' = auth.uid()::text
  and (ownership->0->>'sharePercent')::numeric = 100
  and (contract_id is null or exists (
    select 1 from public.prenuptial_contracts c
    where c.id = contract_id and c.status = 'active'
      and auth.uid() in (c.party_a, c.party_b)
  ))
);

create or replace function public.sign_prenuptial_contract(contract_id uuid)
returns public.prenuptial_contracts
language plpgsql
security definer
set search_path = public
as $
declare
  result public.prenuptial_contracts;
  next_signatures uuid[];
  share_a numeric;
  share_b numeric;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select * into result from public.prenuptial_contracts
  where id = contract_id and auth.uid() in (party_a, party_b)
    and status in ('draft','pending')
  for update;
  if result.id is null then raise exception 'Contract not found or player is not a party'; end if;
  share_a := coalesce((result.terms->>'property_share_party_a')::numeric, 50);
  share_b := coalesce((result.terms->>'property_share_party_b')::numeric, 50);
  if share_a < 0 or share_a > 100 or share_b < 0 or share_b > 100
    or abs(share_a + share_b - 100) > 0.001 then
    raise exception 'Prenup property shares must be valid and total 100 percent';
  end if;
  next_signatures := case when auth.uid() = any(result.signatures)
    then result.signatures else array_append(result.signatures, auth.uid()) end;
  update public.prenuptial_contracts
  set signatures = next_signatures,
      status = case when result.party_a = any(next_signatures)
        and result.party_b = any(next_signatures) then 'active' else 'pending' end
  where id = contract_id
  returning * into result;
  return result;
end;
$;
revoke all on function public.sign_prenuptial_contract(uuid) from public;
grant execute on function public.sign_prenuptial_contract(uuid) to authenticated;

create or replace function public.submit_divorce_claim(case_id uuid, claim_text text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare event_id uuid;
begin
  if length(trim(claim_text)) < 3 or length(claim_text) > 2000 then
    raise exception 'Claim text must contain 3 to 2000 characters';
  end if;
  insert into public.divorce_case_events(case_id, actor_id, event_type, details)
  select c.id, auth.uid(), 'claim_submitted', jsonb_build_object('text', trim(claim_text))
  from public.divorce_cases c
  where c.id = case_id and auth.uid() in (c.party_a, c.party_b)
  returning id into event_id;
  if event_id is null then raise exception 'Case not found or player is not a party'; end if;
  return event_id;
end;
$$;
revoke all on function public.submit_divorce_claim(uuid, text) from public;
grant execute on function public.submit_divorce_claim(uuid, text) to authenticated;


-- Prevent forged relationship acceptance and forged court outcomes.
drop policy if exists "Participants update relationships" on public.social_relationships;
drop policy if exists "Players create relationship requests" on public.social_relationships;
create policy "Players create pending relationship requests" on public.social_relationships
for insert to authenticated
with check (auth.uid() = requester_id and status = 'pending' and relationship_type in ('friend','partner'));

create or replace function public.accept_relationship_request(relationship_id uuid)
returns public.social_relationships
language plpgsql
security definer
set search_path = public
as $$
declare result public.social_relationships;
begin
  update public.social_relationships
  set status = 'accepted'
  where id = relationship_id
    and target_id = auth.uid()
    and status = 'pending'
  returning * into result;
  if result.id is null then
    raise exception 'Request not found or player is not the recipient';
  end if;
  return result;
end;
$$;
revoke all on function public.accept_relationship_request(uuid) from public;
grant execute on function public.accept_relationship_request(uuid) to authenticated;

drop policy if exists "A party may file divorce" on public.divorce_cases;
create policy "A party may file divorce" on public.divorce_cases
for insert to authenticated
with check (
  auth.uid() = party_a and status = 'filed'
  and ruling is null and resolved_at is null and claims = '{}'::jsonb
);


-- Only a trusted backend may issue or apply a court ruling.
revoke insert, update, delete on public.divorce_cases from authenticated;
revoke insert, update, delete on public.divorce_case_events from authenticated;
grant insert on public.divorce_case_events to authenticated;


-- Prevent clients from forging court records or inserting divorce cases directly.
drop policy if exists "A party may file divorce" on public.divorce_cases;
drop policy if exists "Case parties add events" on public.divorce_case_events;
revoke all on public.divorce_cases from public, anon, authenticated;
grant select on public.divorce_cases to authenticated;
revoke all on public.divorce_case_events from public, anon, authenticated;
grant select on public.divorce_case_events to authenticated;
-- Prenup changes are performed only through the validated signing RPC.
revoke update, delete on public.prenuptial_contracts from public, anon, authenticated;
grant select, insert on public.prenuptial_contracts to authenticated;

-- Minimize Data API grants: only authenticated players get the operations covered by RLS.
revoke all on public.game_profiles, public.game_saves, public.social_relationships,
  public.prenuptial_contracts, public.player_properties, public.divorce_cases,
  public.divorce_case_events from public, anon, authenticated;
grant select, insert, update on public.game_profiles to authenticated;
grant select, insert, update on public.game_saves to authenticated;
grant select, insert on public.social_relationships to authenticated;
grant select, insert on public.prenuptial_contracts to authenticated;
grant select, insert on public.player_properties to authenticated;
grant update (title, region_id) on public.player_properties to authenticated;
grant select on public.divorce_cases, public.divorce_case_events to authenticated;
