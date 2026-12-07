-- A completed provider task may be collected after the app reopens.
-- Keep its ID long enough to poll; a provider 404/410 is handled by the Edge Function.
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
    if cached.provider_task_id is not null and cached.task_created_at < now() - interval '48 hours' then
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
  if (select count(*) from public.word_illustration_requests where user_id = p_user and outcome in ('claimed','accepted') and created_at > cutoff) >= 20
    or (select count(*) from public.word_illustration_requests where outcome in ('claimed','accepted') and created_at > cutoff) >= 300
    or (select count(*) from public.word_illustration_requests where cache_key = p_key and outcome in ('claimed','accepted') and created_at > cutoff) >= 3
    or (select count(*) from public.word_illustration_requests where user_id = p_user and outcome = 'failed' and created_at > now() - interval '1 hour') >= 10
    or (select count(*) from public.word_illustration_requests where outcome = 'failed' and created_at > now() - interval '1 hour') >= 60
    or (select count(*) from public.word_illustration_requests where cache_key = p_key and outcome = 'failed' and created_at > now() - interval '1 hour') >= 3 then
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
revoke all on function public.claim_word_illustration(text,text,text,text,uuid) from public,anon,authenticated;
grant execute on function public.claim_word_illustration(text,text,text,text,uuid) to service_role;
