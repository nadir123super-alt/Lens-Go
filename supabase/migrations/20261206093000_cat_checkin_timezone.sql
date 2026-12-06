drop function if exists public.claim_cat_daily_checkin(date);

create function public.claim_cat_daily_checkin(p_local_date date, p_offset_minutes integer)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare claimed boolean;
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;
  if p_offset_minutes < -720 or p_offset_minutes > 840
    or p_local_date <> ((now() at time zone 'UTC') + make_interval(mins => p_offset_minutes))::date then
    raise exception 'Invalid check-in date';
  end if;
  insert into public.cat_daily_checkins (user_id, checkin_date)
    values (auth.uid(), p_local_date) on conflict do nothing;
  claimed := found;
  return claimed;
end;
$$;

revoke all on function public.claim_cat_daily_checkin(date,integer) from public;
grant execute on function public.claim_cat_daily_checkin(date,integer) to authenticated;
