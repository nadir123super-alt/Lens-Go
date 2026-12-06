-- Manage test accounts in this table with the Supabase dashboard (user IDs from Authentication > Users).
create table if not exists public.cat_test_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.cat_test_accounts enable row level security;
revoke all on public.cat_test_accounts from anon, authenticated;

create or replace function public.is_cat_test_account()
returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and exists (
    select 1 from public.cat_test_accounts where user_id = auth.uid()
  );
$$;
revoke all on function public.is_cat_test_account() from public;
grant execute on function public.is_cat_test_account() to authenticated;

create or replace function public.cat_supply_earned(p_item_id text)
returns integer language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); result integer := 0; legacy_badge text;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if p_item_id not in ('cat-food','goat-milk','cat-puree','cat-can','chew-stick','freeze-dried','dried-fish','cat-grass') then
    raise exception 'invalid_supply';
  end if;
  if public.is_cat_test_account() then return 30; end if;
  case p_item_id
    when 'cat-food' then
      select (select count(*) from public.cat_daily_checkins where user_id=uid)
           + (select count(*) from public.cat_activity_events where user_id=uid and kind='photo') into result;
      legacy_badge := 'first_practice';
    when 'goat-milk' then
      select count(distinct activity_date) / 3 into result from public.cat_activity_events where user_id=uid and kind='photo';
      legacy_badge := 'word_collector';
    when 'cat-puree' then
      select count(*) / 3 into result from public.cat_activity_events where user_id=uid and kind='practice' and score>=80;
      legacy_badge := 'perfect_score';
    when 'cat-can' then
      select count(*) / 5 into result from public.cat_activity_events where user_id=uid and kind='practice' and score>=90;
      legacy_badge := 'golden_tongue';
    when 'chew-stick' then
      select count(*) / 30 into result from public.cat_activity_events where user_id=uid and kind='audio';
      legacy_badge := 'repeater';
    when 'freeze-dried' then
      select count(distinct lower(word)) / 15 into result from public.user_word_scores where user_id=uid and score>=80;
      legacy_badge := 'vocab_master_500';
    when 'dried-fish' then
      select count(*) / 5 into result from public.oral_sessions where user_id=uid and duration_seconds>=180;
      legacy_badge := 'deep_talk';
    when 'cat-grass' then
      select count(distinct study_date) / 14 into result from public.study_logs where user_id=uid;
      legacy_badge := 'study_enthusiast';
  end case;
  if exists(select 1 from public.user_achievements where user_id=uid and badge_id=legacy_badge) then result := result+1; end if;
  return result;
end;
$$;

create or replace function public.consume_cat_supply(p_item_id text)
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); earned integer; spent integer;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if p_item_id='cat-food' then raise exception 'use_feed_cat_food'; end if;
  perform pg_advisory_xact_lock(hashtextextended(uid::text,0));
  earned := public.cat_supply_earned(p_item_id);
  if public.is_cat_test_account() then
    select count(*) into spent from public.cat_supply_consumptions
      where user_id=uid and item_id=p_item_id
        and (created_at at time zone 'Asia/Shanghai')::date=(now() at time zone 'Asia/Shanghai')::date;
  else
    select count(*) into spent from public.cat_supply_consumptions where user_id=uid and item_id=p_item_id;
  end if;
  if earned <= spent then raise exception 'supply_empty'; end if;
  insert into public.cat_supply_consumptions(user_id,item_id) values(uid,p_item_id);
end;
$$;

create or replace function public.feed_cat_food()
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); earned integer; spent integer; fed_today integer; last_feed timestamptz;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  perform pg_advisory_xact_lock(hashtextextended(uid::text,0));
  if public.is_cat_test_account() then
    insert into public.cat_supply_consumptions(user_id,item_id) values(uid,'cat-food');
    return;
  end if;
  select count(*),max(created_at) into spent,last_feed from public.cat_supply_consumptions where user_id=uid and item_id='cat-food';
  select count(*) into fed_today from public.cat_supply_consumptions
    where user_id=uid and item_id='cat-food' and (created_at at time zone 'Asia/Shanghai')::date=(now() at time zone 'Asia/Shanghai')::date;
  if fed_today>=3 then raise exception 'daily_limit'; end if;
  if last_feed is not null and last_feed+interval '10 minutes'>now() then raise exception 'bowl_full'; end if;
  earned := public.cat_supply_earned('cat-food');
  if earned <= spent then raise exception 'supply_empty'; end if;
  insert into public.cat_supply_consumptions(user_id,item_id) values(uid,'cat-food');
end;
$$;

revoke all on function public.cat_supply_earned(text) from public;
revoke all on function public.consume_cat_supply(text) from public;
revoke all on function public.feed_cat_food() from public;
grant execute on function public.cat_supply_earned(text) to authenticated;
grant execute on function public.consume_cat_supply(text) to authenticated;
grant execute on function public.feed_cat_food() to authenticated;
