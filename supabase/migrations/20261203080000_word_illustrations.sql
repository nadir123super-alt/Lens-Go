-- Independent of user_notebook and both example banks. Images contain no user photos.
create table if not exists public.word_illustrations (
  cache_key text primary key check (cache_key ~ '^[a-f0-9]{64}$'),
  style_version text not null,
  word text not null check (char_length(word) between 1 and 100),
  translation text not null check (char_length(translation) between 1 and 1200),
  status text not null check (status in ('pending', 'ready', 'skipped', 'unavailable')),
  sprite jsonb,
  lease_token uuid,
  lease_until timestamptz,
  retry_at timestamptz,
  provider_task_id text,
  provider_label text,
  task_created_at timestamptz,
  updated_at timestamptz not null default now(),
  check ((status = 'ready' and sprite is not null) or (status <> 'ready' and sprite is null))
);

create table if not exists public.word_illustration_requests (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  cache_key text not null,
  created_at timestamptz not null default now()
);
create index if not exists word_illustration_requests_user_time on public.word_illustration_requests(user_id, created_at desc);
create index if not exists word_illustration_requests_key_time on public.word_illustration_requests(cache_key, created_at desc);
create index if not exists word_illustration_requests_time on public.word_illustration_requests(created_at desc);

alter table public.word_illustrations enable row level security;
alter table public.word_illustration_requests enable row level security;
-- Edge Function only: clients cannot claim jobs, change artwork, or override quotas.
revoke all on public.word_illustrations, public.word_illustration_requests from public, anon, authenticated;
revoke all on sequence public.word_illustration_requests_id_seq from public, anon, authenticated;
grant all on public.word_illustrations, public.word_illustration_requests to service_role;
grant usage, select on sequence public.word_illustration_requests_id_seq to service_role;

create or replace function public.claim_word_illustration(
  p_key text, p_style text, p_word text, p_translation text, p_user uuid
) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  cached public.word_illustrations%rowtype;
  token uuid;
  cutoff timestamptz := now() - interval '24 hours';
begin
  if p_key !~ '^[a-f0-9]{64}$' or p_style <> 'mint-object-48-v1' or p_user is null
    or char_length(p_word) not between 1 and 100 or char_length(p_translation) not between 1 and 1200 then
    raise exception 'invalid illustration input';
  end if;

  -- Serialize claims for a sense, including cache misses (which have no row to lock).
  perform pg_advisory_xact_lock(hashtextextended('illustration-key:' || p_key, 0));
  select * into cached from public.word_illustrations where cache_key = p_key;
  if found then
    if cached.status = 'ready' then return jsonb_build_object('status', 'ready', 'sprite', cached.sprite); end if;
    if cached.status = 'skipped' then return jsonb_build_object('status', 'skipped'); end if;
    if cached.status = 'pending' and cached.lease_until > now() then
      return jsonb_build_object('status', 'pending', 'retryAfterMs', 3000);
    end if;
    if cached.provider_task_id is not null and cached.task_created_at < now() - interval '15 minutes' then
      update public.word_illustrations set status = 'unavailable', provider_task_id = null,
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
      update public.word_illustrations set lease_token = token, lease_until = now() + interval '2 minutes',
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
  insert into public.word_illustrations(cache_key, style_version, word, translation, status, lease_token, lease_until)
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
