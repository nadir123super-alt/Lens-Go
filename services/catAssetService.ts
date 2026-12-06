import { CAT_ASSETS, type CatAssetBadge } from '@/shared/catAssets';
import { ALL_BADGES } from './achievementService';
import { localDay } from './catCheckinService';
import { isCatTestAccount } from './catTestAccountService';
import { supabase } from './supabaseClient';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type CatActivityKind = 'photo' | 'practice' | 'call' | 'audio';
type Activity = { kind: CatActivityKind; word: string | null; score: number | null; duration_seconds: number | null; activity_date: string };
type PendingActivity = Activity & { user_id: string; event_id: string };
const PENDING_KEY = 'lensgo:pending-cat-activities:v1';
let queueTail: Promise<unknown> = Promise.resolve();
function withQueueLock<T>(run: () => Promise<T>): Promise<T> {
  const result = queueTail.then(run, run);
  queueTail = result.catch(() => undefined);
  return result;
}

export function newCatEventId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, letter => {
    const value = Math.floor(Math.random() * 16);
    return (letter === 'x' ? value : (value & 3) | 8).toString(16);
  });
}

async function userId(): Promise<string> {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (!session?.user.id) throw new Error('请先登录');
  return session.user.id;
}

export async function recordCatActivity(kind: CatActivityKind, eventId: string, options: { word?: string; words?: string[]; score?: number; durationSeconds?: number } = {}): Promise<void> {
  const uid = await userId();
  const row: PendingActivity = {
    user_id: uid, kind, event_id: eventId,
    word: options.words?.map(word => word.toLowerCase().trim()).filter(Boolean).join(',') || options.word?.toLowerCase().trim() || null,
    score: options.score ?? null,
    duration_seconds: options.durationSeconds ?? null,
    activity_date: localDay(),
  };
  await withQueueLock(async () => {
    const raw = await AsyncStorage.getItem(PENDING_KEY);
    const pending: PendingActivity[] = raw ? JSON.parse(raw) : [];
    if (!pending.some(item => item.user_id === uid && item.kind === kind && item.event_id === eventId)) pending.push(row);
    await AsyncStorage.setItem(PENDING_KEY, JSON.stringify(pending));
  });
  await flushPendingCatActivities();
}

export async function flushPendingCatActivities(): Promise<void> {
  return withQueueLock(async () => {
    const raw = await AsyncStorage.getItem(PENDING_KEY);
    const pending: PendingActivity[] = raw ? JSON.parse(raw) : [];
    if (!pending.length) return;
    const uid = await userId();
    const remaining: PendingActivity[] = [];
    let failure: unknown;
    for (const item of pending) {
      if (item.user_id !== uid || failure) { remaining.push(item); continue; }
      const { error } = await supabase.from('cat_activity_events').upsert(item, { onConflict: 'user_id,kind,event_id', ignoreDuplicates: true });
      if (error) { failure = error; remaining.push(item); }
    }
    await AsyncStorage.setItem(PENDING_KEY, JSON.stringify(remaining));
    if (failure) throw failure;
  });
}

async function allRows<T>(table: string, columns: string, uid: string, orderColumn = 'created_at'): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from(table).select(columns).eq('user_id', uid).order(orderColumn, { ascending: true }).range(from, from + 999);
    if (error) throw error;
    rows.push(...((data || []) as T[]));
    if (!data || data.length < 1000) return rows;
  }
}

const assetLoads = new Map<string, Promise<CatAssetBadge[]>>();

export async function getCatAssetsWithProgress(): Promise<CatAssetBadge[]> {
  const uid = await userId();
  const existing = assetLoads.get(uid);
  if (existing) return existing;
  const pending = loadCatAssetsWithProgress(uid);
  assetLoads.set(uid, pending);
  try { return await pending; }
  finally { if (assetLoads.get(uid) === pending) assetLoads.delete(uid); }
}

async function loadCatAssetsWithProgress(uid: string): Promise<CatAssetBadge[]> {
  const testAccount = await isCatTestAccount();
  try { await flushPendingCatActivities(); } catch (error) { console.warn('[CatAssets] 待同步活动稍后重试:', error); }
  const [events, checkins, scores, studyLogs, oralSessions, ownedRows, legacyBadges] = await Promise.all([
    allRows<Activity>('cat_activity_events', 'kind,word,score,duration_seconds,activity_date', uid),
    allRows<{ checkin_date: string }>('cat_daily_checkins', 'checkin_date', uid),
    allRows<{ word: string; score: number }>('user_word_scores', 'word,score', uid),
    allRows<{ study_date: string }>('study_logs', 'study_date', uid),
    allRows<{ duration_seconds: number }>('oral_sessions', 'duration_seconds', uid),
    allRows<{ item_id: string; obtained_at: string }>('cat_owned_items', 'item_id,obtained_at', uid, 'obtained_at'),
    allRows<{ badge_id: string }>('user_achievements', 'badge_id', uid),
  ]);
  const photos = events.filter(event => event.kind === 'photo');
  const practices = events.filter(event => event.kind === 'practice');
  const calls = oralSessions;
  const audio = events.filter(event => event.kind === 'audio');
  const mastered = new Set(scores.filter(row => row.score >= 80).map(row => row.word.toLowerCase())).size;
  const studyDays = new Set(studyLogs.map(row => row.study_date)).size;
  const longCalls = calls.filter(row => (row.duration_seconds || 0) >= 180).length;
  const highPractices = practices.filter(row => (row.score || 0) >= 90).length;
  const metrics: Record<string, number> = {
    'cat-food': photos.length + checkins.length,
    'goat-milk': Math.floor(new Set(photos.map(row => row.activity_date)).size / 3),
    'cat-puree': Math.floor(practices.filter(row => (row.score || 0) >= 80).length / 3),
    'cat-can': Math.floor(highPractices / 5),
    'chew-stick': Math.floor(audio.length / 30),
    'freeze-dried': Math.floor(mastered / 15),
    'dried-fish': Math.floor(longCalls / 5),
    'cat-grass': Math.floor(studyDays / 14),
    'food-bowl': photos.length,
    'water-bowl': practices.length,
    'cat-brush': mastered,
    'bib': studyDays,
    'litter-box': practices.length,
    'cat-bed': longCalls,
    'cat-carrier': Math.min(mastered / 100, studyDays / 30),
    'laser-pointer': new Set(photos.flatMap(row => (row.word || '').split(',')).filter(Boolean)).size,
    'fur-ball': practices.length,
    'teaser-wand': calls.length,
    'cardboard-box': mastered,
    'scratch-board': studyDays,
    'cat-tree': Math.min(practices.length / 20, highPractices / 5),
    'cat-wheel': Math.min(calls.length / 15, longCalls / 5),
  };
  const targets: Record<string, number> = {
    'food-bowl': 1, 'water-bowl': 1, 'cat-brush': 10, 'bib': 7,
    'litter-box': 20, 'cat-bed': 10, 'cat-carrier': 1,
    'laser-pointer': 10, 'fur-ball': 10, 'teaser-wand': 5,
    'cardboard-box': 20, 'scratch-board': 14, 'cat-tree': 1, 'cat-wheel': 1,
  };
  const owned = new Map(ownedRows.map(row => [row.item_id, row.obtained_at]));
  const legacy = new Set(legacyBadges.map(row => row.badge_id));
  const newlyOwned = CAT_ASSETS.filter(asset => !testAccount && asset.category !== 'supply' && !owned.has(asset.itemId) && (metrics[asset.itemId] || 0) >= targets[asset.itemId]);
  if (newlyOwned.length) {
    const { error } = await supabase.from('cat_owned_items').upsert(
      newlyOwned.map(asset => ({ user_id: uid, item_id: asset.itemId })),
      { onConflict: 'user_id,item_id', ignoreDuplicates: true },
    );
    if (error) throw error;
    newlyOwned.forEach(asset => owned.set(asset.itemId, new Date().toISOString()));
  }
  const badges = new Map(ALL_BADGES.map(badge => [badge.id, badge]));
  return CAT_ASSETS.flatMap(asset => {
    const badge = badges.get(asset.badgeId);
    if (!badge) return [];
    const quantity = testAccount ? (asset.category === 'supply' ? 30 : 1)
      : asset.category === 'supply' ? (metrics[asset.itemId] || 0) + Number(legacy.has(asset.badgeId)) : owned.has(asset.itemId) ? 1 : 0;
    const target = targets[asset.itemId] || 1;
    const current = Math.min(target, metrics[asset.itemId] || 0);
    return [{ ...badge, unlockHint: asset.obtainHint,
      unlocked: quantity > 0, unlockedAt: owned.get(asset.itemId) || null,
      progress: asset.category === 'supply' ? undefined : { current: testAccount ? target : current, target }, asset, quantity } as CatAssetBadge];
  });
}

export async function countOwnedCatGoods(): Promise<number> {
  const uid = await userId();
  if (await isCatTestAccount()) return CAT_ASSETS.filter(asset => asset.category !== 'supply').length;
  const { count, error } = await supabase.from('cat_owned_items').select('*', { count: 'exact', head: true }).eq('user_id', uid);
  if (error) throw error;
  return count ?? 0;
}
