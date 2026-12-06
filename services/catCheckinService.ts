import { supabase } from './supabaseClient';

export function localDay(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

async function currentUserId(): Promise<string> {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (!session?.user?.id) throw new Error('请先登录');
  return session.user.id;
}

export async function listCatCheckins(year: number, month: number): Promise<Set<string>> {
  const userId = await currentUserId();
  const start = `${year}-${String(month + 1).padStart(2, '0')}-01`;
  const end = localDay(new Date(year, month + 1, 1));
  const { data, error } = await supabase.from('cat_daily_checkins')
    .select('checkin_date').eq('user_id', userId).gte('checkin_date', start).lt('checkin_date', end);
  if (error) throw error;
  return new Set((data || []).map(row => row.checkin_date));
}

export async function hasCheckedInToday(): Promise<boolean> {
  const userId = await currentUserId();
  const { data, error } = await supabase.from('cat_daily_checkins')
    .select('checkin_date').eq('user_id', userId).eq('checkin_date', localDay()).maybeSingle();
  if (error) throw error;
  return !!data;
}

export async function claimDailyCheckin(): Promise<boolean> {
  await currentUserId();
  const { data, error } = await supabase.rpc('claim_cat_daily_checkin', { p_local_date: localDay(), p_offset_minutes: -new Date().getTimezoneOffset() });
  if (error) throw error;
  return !!data;
}
