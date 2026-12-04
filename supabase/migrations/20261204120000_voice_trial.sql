-- Cumulative trial guard. No daily reset, no automatic conversion to a paid plan.
create table if not exists public.voice_trial_budget (
  id boolean primary key default true check (id),
  enabled boolean not null default false,
  expires_at timestamptz not null default now(),
  character_limit integer not null default 10000 check (character_limit between 0 and 10000),
  used_characters integer not null default 0 check (used_characters >= 0)
);
insert into public.voice_trial_budget (id) values (true) on conflict do nothing;
create table if not exists public.voice_trial_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  used_characters integer not null default 0 check (used_characters >= 0)
);
alter table public.voice_trial_budget enable row level security;
alter table public.voice_trial_users enable row level security;
revoke all on public.voice_trial_budget, public.voice_trial_users from anon, authenticated;
grant all on public.voice_trial_budget, public.voice_trial_users to service_role;

create or replace function public.reserve_voice_trial(p_user uuid, p_characters integer)
returns boolean language plpgsql security definer set search_path = '' as $$
declare user_used integer;
begin
  if p_user is null or p_characters is null or p_characters < 1 or p_characters > 600 then return false; end if;
  -- One shared row serializes concurrent reservations before contacting the provider.
  perform 1 from public.voice_trial_budget
    where id and enabled and expires_at > now() and used_characters + p_characters <= character_limit for update;
  if not found then return false; end if;
  insert into public.voice_trial_users (user_id) values (p_user) on conflict do nothing;
  select used_characters into user_used from public.voice_trial_users where user_id = p_user for update;
  if user_used + p_characters > 3000 then return false; end if;
  update public.voice_trial_budget set used_characters = used_characters + p_characters where id;
  update public.voice_trial_users set used_characters = used_characters + p_characters where user_id = p_user;
  return true;
end;
$$;
revoke all on function public.reserve_voice_trial(uuid, integer) from public, anon, authenticated;
grant execute on function public.reserve_voice_trial(uuid, integer) to service_role;
