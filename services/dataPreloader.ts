/**
 * dataPreloader — 缓存预加载模块
 *
 * 设计目标：
 *   在用户点击底部导航栏图标的一瞬间就开始发起网络请求，
 *   而不是等页面组件 useEffect 挂载后再请求。
 *
 * 使用方式：
 *   - Tab Layout 的 onPress 中调用 preloadXXX() 触发预加载
 *   - 页面组件中调用 consumePreloadedXXX() 消费缓存数据
 *   - 如果缓存命中，直接使用缓存数据，不再发起网络请求
 *   - 缓存数据使用后即销毁（一次性消费）
 */

// ====== 生词本预加载 ======

import { getVocabulary, VocabEntry } from './vocabularyService';
import { supabase } from './supabaseClient';

type PreloadedVocabulary = { userId: string; data: VocabEntry[]; loadedAt: number };
let vocabCache: PreloadedVocabulary | null = null;
let vocabPromise: Promise<PreloadedVocabulary | null> | null = null;
let vocabGeneration = 0;

/**
 * 在用户点击"生词本"Tab 时调用，提前发起网络请求
 */
export function preloadVocabulary(): void {
  if (vocabCache && Date.now() - vocabCache.loadedAt > 10000) vocabCache = null;
  if (vocabCache !== null || vocabPromise !== null) return;
  const generation = ++vocabGeneration;
  vocabPromise = supabase.auth.getSession().then(async ({data:{session}}) => {
    if (!session?.user.id) return null;
    const data = await getVocabulary();
    const result = { userId: session.user.id, data, loadedAt: Date.now() };
    if (generation === vocabGeneration) vocabCache = result;
    return result;
  }).catch((err) => {
    console.warn('[dataPreloader] 生词本预加载失败:', err);
    return null;
  }).finally(() => {
    if (generation === vocabGeneration) vocabPromise = null;
  });
}

/**
 * 在 VocabularyScreen 组件挂载时调用，消费预加载的缓存
 * 返回 null 表示没有缓存数据，需要自行发起请求
 */
export function consumePreloadedVocabulary(userId?: string): VocabEntry[] | null {
  const data = vocabCache && (!userId || vocabCache.userId === userId) && Date.now() - vocabCache.loadedAt <= 10000
    ? vocabCache.data : null;
  vocabCache = null; // 一次性消费
  vocabPromise = null;
  return data;
}

/** 等待已发起的请求，避免页面挂载时重复向数据库请求。 */
export async function takePreloadedVocabulary(): Promise<VocabEntry[] | null> {
  const { data: { session } } = await supabase.auth.getSession();
  const userId = session?.user.id;
  if (!userId) return null;
  if (vocabCache !== null) return consumePreloadedVocabulary(userId);
  const pending = vocabPromise;
  if (!pending) return null;
  const result = await pending;
  if (result?.userId !== userId || Date.now() - result.loadedAt > 10000) return null;
  return consumePreloadedVocabulary(userId) ?? result.data;
}

/**
 * 清除生词本缓存（用于强制刷新）
 */
export function clearVocabularyCache(): void {
  vocabGeneration++;
  vocabCache = null;
  vocabPromise = null;
}

// ====== 口语练习预加载 ======

import { fetchNextPracticeSet, PracticeSession } from './practiceService';

type PreloadedPractice = { userId: string; data: PracticeSession; loadedAt: number };
let practiceCache: PreloadedPractice | null = null;
let practicePromise: Promise<PreloadedPractice | null> | null = null;
let practiceGeneration = 0;

/**
 * 在用户点击"口语练习"Tab 时调用，提前发起网络请求
 */
export function preloadPractice(): void {
  if (practiceCache && Date.now() - practiceCache.loadedAt > 10000) practiceCache = null;
  if (practiceCache !== null || practicePromise !== null) {
    return;
  }
  const generation = ++practiceGeneration;
  practicePromise = supabase.auth.getSession().then(async ({data:{session}}) => {
    if (!session?.user.id) return null;
    const data = await fetchNextPracticeSet();
    const result = { userId: session.user.id, data, loadedAt: Date.now() };
    if (generation === practiceGeneration) practiceCache = result;
    return result;
  }).catch((err) => {
    console.warn('[dataPreloader] preloadPractice -- error:', err?.message);
    return null;
  }).finally(() => {
    if (generation === practiceGeneration) practicePromise = null;
  });
}

/**
 * 在 PracticeScreen 组件挂载时调用，消费预加载的缓存
 */
export function consumePreloadedPractice(userId?: string): PracticeSession | null {
  const data = practiceCache && (!userId || practiceCache.userId === userId) && Date.now() - practiceCache.loadedAt <= 10000
    ? practiceCache.data : null;
  practiceCache = null;
  practicePromise = null;
  return data;
}

export async function takePreloadedPractice(): Promise<PracticeSession | null> {
  const { data: { session } } = await supabase.auth.getSession();
  const userId = session?.user.id;
  if (!userId) return null;
  if (practiceCache !== null) return consumePreloadedPractice(userId);
  const pending = practicePromise;
  if (!pending) return null;
  const result = await pending;
  if (result?.userId !== userId || Date.now() - result.loadedAt > 10000) return null;
  return consumePreloadedPractice(userId) ?? result.data;
}

/**
 * 清除口语练习缓存
 */
export function clearPracticeCache(): void {
  practiceGeneration++;
  practiceCache = null;
  practicePromise = null;
}
