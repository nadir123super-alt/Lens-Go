-- Mobile trial is separate from the explicitly bounded local browser trial.
create table if not exists public.mobile_voice_budget (
 id boolean primary key default true check (id), enabled boolean not null default true,
 seconds_limit integer not null default 600 check (seconds_limit between 0 and 600),
 used_seconds integer not null default 0 check (used_seconds >= 0)
);
insert into public.mobile_voice_budget(id) values(true) on conflict do nothing;
create table if not exists public.mobile_voice_sessions (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 channel text not null unique, agent_id text, state text not null default 'prepared'
 check (state in ('prepared','starting','running','stopping','ended')),
 stop_requested boolean not null default false,
 created_at timestamptz not null default now(), expires_at timestamptz not null default now()+interval '120 seconds',
 heartbeat_at timestamptz not null default now()
);
create unique index if not exists mobile_voice_one_active_user on public.mobile_voice_sessions(user_id) where state <> 'ended';
create index if not exists mobile_voice_expiry on public.mobile_voice_sessions(expires_at) where state <> 'ended';
alter table public.mobile_voice_budget enable row level security;
alter table public.mobile_voice_sessions enable row level security;
revoke all on public.mobile_voice_budget, public.mobile_voice_sessions from anon, authenticated;
grant all on public.mobile_voice_budget, public.mobile_voice_sessions to service_role;
create or replace function public.reserve_mobile_voice(p_user uuid)
returns setof public.mobile_voice_sessions language plpgsql security definer set search_path='' as $$
declare sid uuid := gen_random_uuid();
begin
 if p_user is null then return; end if;
 perform 1 from public.mobile_voice_budget where id and enabled and used_seconds+120<=seconds_limit for update;
 if not found then return; end if;
 if exists(select 1 from public.mobile_voice_sessions where user_id=p_user and state<>'ended') then return; end if;
 update public.mobile_voice_budget set used_seconds=used_seconds+120 where id;
 return query insert into public.mobile_voice_sessions(id,user_id,channel) values(sid,p_user,'lensgo_mobile_'||replace(sid::text,'-','')) returning *;
end; $$;
revoke all on function public.reserve_mobile_voice(uuid) from public,anon,authenticated;
grant execute on function public.reserve_mobile_voice(uuid) to service_role;
