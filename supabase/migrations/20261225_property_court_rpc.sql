-- Joint property registration and divorce case filing through authenticated RPCs.
create or replace function public.register_prenuptial_property(
  property_title text, property_region text, prenup_id uuid, creator_share numeric
)
returns uuid language plpgsql security definer set search_path = public
as $$
declare agreement public.prenuptial_contracts; new_property_id uuid; other_id uuid; ownership_data jsonb; expected_share numeric;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if length(trim(property_title)) < 3 or length(property_title) > 100 then raise exception 'Property title must contain 3 to 100 characters'; end if;
  if creator_share < 0 or creator_share > 100 then raise exception 'Share must be between 0 and 100'; end if;
  select * into agreement from public.prenuptial_contracts
  where id = prenup_id and status = 'active' and auth.uid() in (party_a, party_b);
  if agreement.id is null then raise exception 'An active contract between the player and partner is required'; end if;
  other_id := case when agreement.party_a = auth.uid() then agreement.party_b else agreement.party_a end;
  expected_share := case when agreement.party_a = auth.uid() then coalesce((agreement.terms->>'property_share_party_a')::numeric, 50) else coalesce((agreement.terms->>'property_share_party_b')::numeric, 50) end;
  if creator_share <> expected_share then raise exception 'The registered ownership must match the signed prenup terms'; end if;
  ownership_data := jsonb_build_array(
    jsonb_build_object('ownerId', auth.uid()::text, 'sharePercent', creator_share),
    jsonb_build_object('ownerId', other_id::text, 'sharePercent', 100 - creator_share)
  );
  insert into public.player_properties(property_key,title,region_id,created_by,contract_id,ownership)
  values ('home_' || gen_random_uuid()::text, trim(property_title), trim(property_region), auth.uid(), prenup_id, ownership_data)
  returning id into new_property_id;
  return new_property_id;
end;
$$;
revoke all on function public.register_prenuptial_property(text,text,uuid,numeric) from public;
grant execute on function public.register_prenuptial_property(text,text,uuid,numeric) to authenticated;

drop function if exists public.file_divorce_case(uuid, uuid);
create function public.file_divorce_case(other_party_id uuid, prenup_id uuid default null, property_ids uuid[] default '{}')
returns uuid language plpgsql security definer set search_path = public
as $$
declare new_case_id uuid; property_id uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if other_party_id is null or other_party_id = auth.uid() then raise exception 'A different second party is required'; end if;
  if prenup_id is null and not exists (
    select 1 from public.social_relationships r
    where r.status = 'accepted' and r.relationship_type in ('partner','married')
      and ((r.requester_id = auth.uid() and r.target_id = other_party_id)
        or (r.target_id = auth.uid() and r.requester_id = other_party_id))
  ) then raise exception 'An accepted partner relationship or a shared prenup is required'; end if;
  if prenup_id is not null and not exists (
    select 1 from public.prenuptial_contracts c where c.id = prenup_id and c.status in ('active','disputed')
    and ((c.party_a = auth.uid() and c.party_b = other_party_id) or (c.party_b = auth.uid() and c.party_a = other_party_id))
  ) then raise exception 'The contract does not belong to these parties or is not active'; end if;
  foreach property_id in array coalesce(property_ids, '{}') loop
    if not exists (
      select 1 from public.player_properties p where p.id = property_id
      and (p.created_by = auth.uid() or exists (select 1 from jsonb_array_elements(p.ownership) s where s->>'ownerId' = auth.uid()::text))
      and (p.created_by = other_party_id or exists (select 1 from jsonb_array_elements(p.ownership) s where s->>'ownerId' = other_party_id::text))
    ) then raise exception 'A disputed property must be co-owned by both parties'; end if;
  end loop;
  insert into public.divorce_cases(party_a,party_b,contract_id,disputed_property_ids,claims,ruling,status)
  values (auth.uid(),other_party_id,prenup_id,coalesce(property_ids,'{}'),'{}'::jsonb,null,'filed')
  returning id into new_case_id;
  insert into public.divorce_case_events(case_id,actor_id,event_type,details)
  values (new_case_id,auth.uid(),'case_filed',jsonb_build_object('source','player_portal','properties',coalesce(property_ids,'{}')));
  return new_case_id;
end;
$$;
revoke all on function public.file_divorce_case(uuid, uuid, uuid[]) from public;
grant execute on function public.file_divorce_case(uuid, uuid, uuid[]) to authenticated;
-- SECURITY DEFINER RPCs are authenticated-only; explicitly remove the anon grant.
revoke execute on function public.register_prenuptial_property(text,text,uuid,numeric) from anon;
revoke execute on function public.file_divorce_case(uuid,uuid,uuid[]) from anon;
revoke execute on function public.sign_prenuptial_contract(uuid) from anon;
revoke execute on function public.submit_divorce_claim(uuid,text) from anon;
revoke execute on function public.accept_relationship_request(uuid) from anon;


create or replace function public.request_divorce_review(case_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare case_row public.divorce_cases;
declare claimant_count integer;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select * into case_row from public.divorce_cases
  where id = case_id and auth.uid() in (party_a, party_b);
  if case_row.id is null then raise exception 'Case not found or player is not a party'; end if;
  if case_row.status not in ('filed','negotiation') then raise exception 'Case is not awaiting review'; end if;
  select count(distinct actor_id) into claimant_count
  from public.divorce_case_events
  where case_id = $1
    and event_type = 'claim_submitted'
    and actor_id in (case_row.party_a, case_row.party_b);
  if claimant_count < 2 then raise exception 'Both parties must submit a claim before review'; end if;
  update public.divorce_cases set status = 'court_review' where id = case_id;
  insert into public.divorce_case_events(case_id,actor_id,event_type,details)
  values (case_id,auth.uid(),'review_requested',jsonb_build_object('claimants',claimant_count));
end;
$$;
revoke all on function public.request_divorce_review(uuid) from public;
revoke execute on function public.request_divorce_review(uuid) from anon;
grant execute on function public.request_divorce_review(uuid) to authenticated;
