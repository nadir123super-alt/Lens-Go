-- Remove application trial budget. Expiry is now a renewable disconnect lease.
create or replace function public.reserve_mobile_voice(p_user uuid)
returns setof public.mobile_voice_sessions language plpgsql security definer set search_path='' as $$
declare sid uuid := gen_random_uuid();
begin
 if p_user is null then return; end if;
 -- Serialize same-account prepares without imposing any usage quota.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_user::text,0));
 if exists(select 1 from public.mobile_voice_sessions where user_id=p_user and state<>'ended') then return; end if;
 return query insert into public.mobile_voice_sessions(id,user_id,channel)
 values(sid,p_user,'lensgo_mobile_'||replace(sid::text,'-','')) returning *;
end; $$;
revoke all on function public.reserve_mobile_voice(uuid) from public,anon,authenticated;
grant execute on function public.reserve_mobile_voice(uuid) to service_role;
