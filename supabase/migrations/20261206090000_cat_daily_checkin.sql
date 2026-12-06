create table if not exists public.cat_daily_checkins (
  user_id uuid not null references auth.users(id) on delete cascade,
  checkin_date date not null,
  created_at timestamptz not null default now(),
  primary key (user_id, checkin_date)
);

create table if not exists public.cat_activity_events (
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('photo', 'practice', 'call', 'audio')),
  event_id uuid not null,
  word text,
  score integer check (score between 0 and 100),
  duration_seconds integer check (duration_seconds >= 0),
  activity_date date not null,
  created_at timestamptz not null default now(),
  primary key (user_id, kind, event_id)
);

create table if not exists public.cat_owned_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null,
  obtained_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

create index if not exists cat_activity_events_user_kind
  on public.cat_activity_events (user_id, kind);

alter table public.cat_daily_checkins enable row level security;
alter table public.cat_activity_events enable row level security;
alter table public.cat_owned_items enable row level security;

drop policy if exists "read own cat checkins" on public.cat_daily_checkins;
drop policy if exists "read own cat activity" on public.cat_activity_events;
drop policy if exists "insert own cat activity" on public.cat_activity_events;
drop policy if exists "read own cat items" on public.cat_owned_items;
drop policy if exists "insert own cat items" on public.cat_owned_items;

create policy "read own cat checkins" on public.cat_daily_checkins
  for select to authenticated using (user_id = (select auth.uid()));
create policy "read own cat activity" on public.cat_activity_events
  for select to authenticated using (user_id = (select auth.uid()));
create policy "insert own cat activity" on public.cat_activity_events
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "read own cat items" on public.cat_owned_items
  for select to authenticated using (user_id = (select auth.uid()));
create policy "insert own cat items" on public.cat_owned_items
  for insert to authenticated with check (user_id = (select auth.uid()));

create or replace function public.claim_cat_daily_checkin(p_local_date date)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  claimed boolean;
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;
  if p_local_date < (now() at time zone 'UTC')::date - 1
    or p_local_date > (now() at time zone 'UTC')::date + 1 then
    raise exception 'Invalid check-in date';
  end if;
  insert into public.cat_daily_checkins (user_id, checkin_date)
    values (auth.uid(), p_local_date) on conflict do nothing;
  claimed := found;
  return claimed;
end;
$$;

revoke all on function public.claim_cat_daily_checkin(date) from public;
grant execute on function public.claim_cat_daily_checkin(date) to authenticated;

-- Keep already owned one-time goods when moving away from badge-based storage.
insert into public.cat_owned_items (user_id, item_id, obtained_at)
select a.user_id::uuid, mapping.item_id, coalesce(min(a.unlocked_at), now())
from public.user_achievements a
join (values
  ('first_word','food-bowl'), ('voice_on','water-bowl'),
  ('vocab_master_50','cat-brush'), ('persistent_learner','bib'),
  ('vocab_master_10','litter-box'), ('light_catcher','cat-bed'),
  ('unforgettable','cat-carrier'), ('quick_scanner','laser-pointer'),
  ('eloquent_speaker','fur-ball'), ('chatterbox','teaser-wand'),
  ('vocab_master_100','cardboard-box'), ('midnight_learner','scratch-board'),
  ('afternoon_translator','cat-tree'), ('street_reporter','cat-wheel')
) as mapping(badge_id,item_id) on mapping.badge_id = a.badge_id
where a.user_id::text ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
group by a.user_id, mapping.item_id
on conflict do nothing;
