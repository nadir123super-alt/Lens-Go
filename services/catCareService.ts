import { CAT_ASSETS } from '@/shared/catAssets';
import { getCatAssetsWithProgress } from './catAssetService';
import { isCatTestAccount } from './catTestAccountService';
import { supabase } from './supabaseClient';

export const SUPPLY_IDS = CAT_ASSETS.filter(asset => asset.category === 'supply').map(asset => asset.itemId);
export type CatSupplyBalance = { itemId: string; name: string; total: number; remaining: number };
export type FeedingStatus = { fedToday: number; fullUntil: number | null; foodVisibleUntil: number | null; unlimited?: boolean };

async function uid(): Promise<string> {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (!session?.user.id) throw new Error('请先登录');
  return session.user.id;
}

export async function getCatSupplyBalances(): Promise<CatSupplyBalance[]> {
  const userId = await uid();
  const testAccount = await isCatTestAccount();
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Shanghai' });
  const dayStart = new Date(`${today}T00:00:00+08:00`);
  const spentQuery = supabase.from('cat_supply_consumptions').select('item_id,created_at').eq('user_id', userId);
  const [assets, spentResult] = await Promise.all([
    getCatAssetsWithProgress(),
    testAccount ? spentQuery.neq('item_id', 'cat-food').gte('created_at', dayStart.toISOString())
      .lt('created_at', new Date(dayStart.getTime() + 86400000).toISOString()) : spentQuery,
  ]);
  if (spentResult.error) throw spentResult.error;
  const spent = new Map<string, number>();
  const todaySpent = new Map<string, number>();
  for (const row of spentResult.data || []) {
    spent.set(row.item_id, (spent.get(row.item_id) || 0) + 1);
    if (new Date(row.created_at).toLocaleDateString('en-CA', { timeZone: 'Asia/Shanghai' }) === today)
      todaySpent.set(row.item_id, (todaySpent.get(row.item_id) || 0) + 1);
  }
  return assets.filter(asset => asset.asset.category === 'supply').map(asset => ({
    itemId: asset.asset.itemId, name: asset.asset.name, total: asset.quantity || 0,
    remaining: testAccount ? Math.max(0, 30 - (asset.asset.itemId === 'cat-food' ? 0 : todaySpent.get(asset.asset.itemId) || 0))
      : Math.max(0, (asset.quantity || 0) - (spent.get(asset.asset.itemId) || 0)),
  }));
}

export async function getFeedingStatus(): Promise<FeedingStatus> {
  const userId = await uid();
  const testAccount = await isCatTestAccount();
  const { data, error } = await supabase.from('cat_supply_consumptions')
    .select('created_at').eq('user_id', userId).eq('item_id', 'cat-food').order('created_at', { ascending: false }).limit(3);
  if (error) throw error;
  const now = Date.now();
  const today = new Date(now).toLocaleDateString('en-CA', { timeZone: 'Asia/Shanghai' });
  const dates = (data || []).map(row => Date.parse(row.created_at));
  return {
    fedToday: dates.filter(time => new Date(time).toLocaleDateString('en-CA', { timeZone: 'Asia/Shanghai' }) === today).length,
    fullUntil: testAccount ? null : dates[0] && dates[0] + 10 * 60 * 1000 > now ? dates[0] + 10 * 60 * 1000 : null,
    foodVisibleUntil: dates[0] && dates[0] + 10 * 60 * 1000 > now ? dates[0] + 10 * 60 * 1000 : null,
    unlimited: testAccount,
  };
}

export async function feedCatFood(): Promise<void> {
  await uid();
  const { error } = await supabase.rpc('feed_cat_food');
  if (error) throw error;
}

export async function consumeCatSupply(itemId: string): Promise<void> {
  if (!SUPPLY_IDS.includes(itemId) || itemId === 'cat-food') throw new Error('无效的补给物品');
  await uid();
  const { error } = await supabase.rpc('consume_cat_supply', { p_item_id: itemId });
  if (error) throw error;
}
