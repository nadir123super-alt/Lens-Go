-- Final cache contains only confirmed terminal results. Work/retry state is separate.
create table if not exists public.word_illustration_jobs (like public.word_illustrations including all);
alter table public.word_illustration_jobs enable row level security;
revoke all on public.word_illustration_jobs from public,anon,authenticated;
grant all on public.word_illustration_jobs to service_role;

-- Validate final payloads even if a service caller bypasses the TypeScript parser.
create or replace function public.valid_word_illustration_sprite(s jsonb) returns boolean
language plpgsql immutable set search_path=public,pg_temp as $$
declare colors integer; color jsonb;
begin
 if jsonb_typeof(s) is distinct from 'object' or s->>'size' is distinct from '48'
  or jsonb_typeof(s->'palette') is distinct from 'array' then return false; end if;
 colors:=jsonb_array_length(s->'palette');
 if colors not between 2 and 32 or s->'palette'->>0 is distinct from 'transparent'
  or jsonb_typeof(s->'pixels') is distinct from 'string' or char_length(s->>'pixels')<>2304
  or char_length(replace(s->>'pixels','0','')) not between 24 and 2200
  or jsonb_typeof(s->'label') is distinct from 'string' or char_length(trim(s->>'label')) not between 1 and 80
  then return false; end if;
 for color in select value from jsonb_array_elements(s->'palette') with ordinality as a(value,n) where n>1 loop
  if jsonb_typeof(color) is distinct from 'string' or (color#>>'{}') !~ '^#[0-9a-fA-F]{6}$' then return false; end if;
 end loop;
 return (s->>'pixels') ~ ('^['||left('0123456789abcdefghijklmnopqrstuv',colors)||']+$');
end; $$;
revoke all on function public.valid_word_illustration_sprite(jsonb) from public,anon,authenticated;
grant execute on function public.valid_word_illustration_sprite(jsonb) to service_role;

-- Preserve unfinished jobs before removing them from the final cache.
insert into public.word_illustration_jobs select * from public.word_illustrations
where status in ('pending','unavailable') on conflict(cache_key) do nothing;
delete from public.word_illustrations where status in ('pending','unavailable');
-- Invalid empty "ready" sprites become retryable jobs, never a final cache hit.
insert into public.word_illustration_jobs(cache_key,style_version,word,translation,status)
select cache_key,style_version,word,translation,'unavailable' from public.word_illustrations
where status='ready' and not public.valid_word_illustration_sprite(sprite)
on conflict(cache_key) do nothing;
delete from public.word_illustrations where status='ready' and
not public.valid_word_illustration_sprite(sprite);
alter table public.word_illustrations add constraint word_illustrations_final_only
check(status in ('ready','skipped'));
alter table public.word_illustrations add constraint word_illustrations_nonempty_sprite
check(status<>'ready' or public.valid_word_illustration_sprite(sprite));
alter table public.word_illustration_jobs add constraint word_illustration_jobs_transient_only check(status in ('pending','unavailable'));

create or replace function public.claim_word_illustration(
  p_key text, p_style text, p_word text, p_translation text, p_user uuid
) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  cached public.word_illustration_jobs%rowtype;
  final_result public.word_illustrations%rowtype;
  token uuid;
  cutoff timestamptz := now() - interval '24 hours';
begin
  if p_key !~ '^[a-f0-9]{64}$' or p_style not in ('mint-object-48-v1', 'natural-object-48-v2') or p_user is null
    or char_length(p_word) not between 1 and 100 or char_length(p_translation) not between 1 and 1200 then
    raise exception 'invalid illustration input';
  end if;

  -- Serialize claims for a sense, including cache misses (which have no row to lock).
  perform pg_advisory_xact_lock(hashtextextended('illustration-key:' || p_key, 0));
  select * into final_result from public.word_illustrations where cache_key = p_key;
  if found then
    if final_result.status = 'ready' then return jsonb_build_object('status','ready','sprite',final_result.sprite); end if;
    if final_result.status = 'skipped' then return jsonb_build_object('status','skipped'); end if;
  end if;
  select * into cached from public.word_illustration_jobs where cache_key = p_key;
  if found then
    if cached.status = 'pending' and cached.lease_until > now() then
      return jsonb_build_object('status', 'pending', 'retryAfterMs', 3000);
    end if;
    if cached.provider_task_id is not null and cached.task_created_at < now() - interval '15 minutes' then
      update public.word_illustration_jobs set status = 'unavailable', provider_task_id = null,
        provider_label = null, task_created_at = null, lease_token = null, lease_until = null,
        retry_at = now() + interval '10 minutes', updated_at = now() where cache_key = p_key;
      return jsonb_build_object('status', 'unavailable', 'retryAfterMs', 600000);
    end if;
    if cached.retry_at > now() then
      if cached.provider_task_id is not null then return jsonb_build_object('status', 'pending', 'retryAfterMs', 5000); end if;
      return jsonb_build_object('status', 'unavailable', 'retryAfterMs', ceil(extract(epoch from (cached.retry_at - now())) * 1000));
    end if;
    if cached.provider_task_id is not null then
      -- Resume the existing ModelScope task, including after the app is closed.
      -- Checking its status consumes no new generation quota.
      token := gen_random_uuid();
      update public.word_illustration_jobs set lease_token = token, lease_until = now() + interval '2 minutes',
        updated_at = now() where cache_key = p_key;
      return jsonb_build_object('status', 'claimed', 'token', token,
        'task', jsonb_build_object('id', cached.provider_task_id, 'label', cached.provider_label));
    end if;
  end if;

  -- A single global lock makes the global limit exact across simultaneous users/words.
  -- Cache hits above take no quota and never enter this short critical section.
  perform pg_advisory_xact_lock(hashtextextended('illustration-quota', 0));
  if (select count(*) from public.word_illustration_requests where user_id = p_user and created_at > cutoff) >= 20
    or (select count(*) from public.word_illustration_requests where created_at > cutoff) >= 300
    or (select count(*) from public.word_illustration_requests where cache_key = p_key and created_at > cutoff) >= 3 then
    return jsonb_build_object('status', 'unavailable', 'retryAfterMs', 3600000);
  end if;
  token := gen_random_uuid();
  insert into public.word_illustration_jobs(cache_key, style_version, word, translation, status, lease_token, lease_until)
  values(p_key, p_style, p_word, p_translation, 'pending', token, now() + interval '2 minutes')
  on conflict (cache_key) do update set status = 'pending', sprite = null, lease_token = token,
    lease_until = now() + interval '2 minutes', retry_at = null, updated_at = now();
  insert into public.word_illustration_requests(user_id, cache_key) values(p_user, p_key);
  -- Keep the small quota ledger bounded. It contains no raw words or images.
  delete from public.word_illustration_requests where created_at < now() - interval '7 days';
  return jsonb_build_object('status', 'claimed', 'token', token);
end;
$$;
revoke all on function public.claim_word_illustration(text, text, text, text, uuid) from public, anon, authenticated;
grant execute on function public.claim_word_illustration(text, text, text, text, uuid) to service_role;

-- Single transaction validates the lease, writes only final results, then removes the job.
create or replace function public.complete_word_illustration(p_key text,p_token uuid,p_result jsonb)
returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
declare job public.word_illustration_jobs%rowtype; state text := p_result->>'status';
begin
 perform pg_advisory_xact_lock(hashtextextended('illustration-key:'||p_key,0));
 select * into job from public.word_illustration_jobs where cache_key=p_key and lease_token=p_token and status='pending' for update;
 if not found then return false; end if;
 if state in ('ready','skipped') then
  if state='ready' and not public.valid_word_illustration_sprite(p_result->'sprite') then
   raise exception 'invalid sprite';
  end if;
  insert into public.word_illustrations(cache_key,style_version,word,translation,status,sprite)
  values(job.cache_key,job.style_version,job.word,job.translation,state,case when state='ready' then p_result->'sprite' else null end)
  on conflict(cache_key) do nothing;
  delete from public.word_illustration_jobs where cache_key=p_key and lease_token=p_token;
  return true;
 end if;
 if state not in ('pending','unavailable') or state is null then raise exception 'invalid completion'; end if;
 if state='pending' and (p_result->'task'->>'id' is null or p_result->'task'->>'label' is null) then raise exception 'invalid task'; end if;
 update public.word_illustration_jobs set status=state,lease_token=null,lease_until=null,
  retry_at=now()+make_interval(secs=>greatest(1,least(coalesce((p_result->>'retryAfterMs')::numeric,60000)/1000,86400))::double precision),
  provider_task_id=case when state='pending' then p_result->'task'->>'id' else null end,
  provider_label=case when state='pending' then p_result->'task'->>'label' else null end,
  task_created_at=case when state='pending' then coalesce(job.task_created_at,now()) else null end,
  updated_at=now() where cache_key=p_key and lease_token=p_token;
 return true;
end; $$;
revoke all on function public.complete_word_illustration(text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.complete_word_illustration(text,uuid,jsonb) to service_role;
