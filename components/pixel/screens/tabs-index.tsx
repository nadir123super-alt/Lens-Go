import {CatAssetDetails} from '@/components/pixel/CatAssetDetails';
import {CatAssetSprite} from '@/components/pixel/CatAssetSprite';
import {CatCheckinModal} from '@/components/pixel/CatCheckinModal';
import { Cottage } from '@/components/pixel/CottageArtwork';
import { PIXEL } from '@/components/pixel/CottageTheme';
// V7 baseline: ed25e75052bab7b129644239611fe1e434e24b18:app/(tabs)/index.tsx. Generated only by pixel-baseline.cjs.
import { Animated, ScrollView, PixelStyleSheet as StyleSheet, Text, TouchableOpacity, View, Feather } from '@/components/pixel/CottagePrimitives';
/**
 * HomeScreen - 用户仪表盘（首页）
 *
 * 视觉风格：
 *   - 背景：#F7F7F7（浅灰）
 *   - 卡片：#FFFFFF（纯白）+ 圆角 18 + 微阴影
 *
 * 布局结构：
 *   1. 顶部个人资料（圆形头像、昵称、签名）
 *   2. 统计卡片（词汇量、学习天数、勋章）
 *   3. 工具列表（小咪资产、语音偏好设置）
 *   4. 底部设置
 *
 * 数据来源：
 *   - 词汇量：Supabase user_word_scores 表，score >= 80 的单词数
 *   - 学习天数：Supabase study_logs 表，不重复日期数
 *   - 勋章：Supabase user_achievements 表
 */

import { useFocusEffect } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import UserAvatar from '@/components/UserAvatar';
import { type CatAssetBadge } from '@/shared/catAssets';
import { countMasteredWords, countStudyDays } from '@/services/studyStatsService';
import { supabase } from '@/services/supabaseClient';
import { getCatAssetsWithProgress } from '@/services/catAssetService';
import { hasCheckedInToday, localDay } from '@/services/catCheckinService';

const ANCHOR_COLOR = '#FF6B6B';

/* ─── 统计卡片 ─── */
function StatCard({ value, label, icon, color, onPress }: {
  value: string; label: string; icon: keyof typeof Feather.glyphMap; color: string; onPress: () => void;
}) {
  return (
    <TouchableOpacity onPress={onPress} accessibilityRole="button" accessibilityLabel={`查看${label}`} testID={`home-stat-${icon}`} style={[statStyles.card, { backgroundColor: icon === 'book' ? PIXEL.leaf : icon === 'calendar' ? PIXEL.sky : PIXEL.gold }] }>
      <View style={[statStyles.iconBg, { backgroundColor: 'transparent' }]}>
        {icon==='package'?<CatAssetSprite itemId="cardboard-box" size={24} decorative/>:<Feather name={icon} size={24} color={color} />}
      </View>
      <Text style={statStyles.value} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.75}>{value}</Text>
      <Text style={statStyles.label} numberOfLines={1}>{label}</Text>
    </TouchableOpacity>
  );
}
const statStyles = StyleSheet.forPage('app/(tabs)/index.tsx').create({
  card: {
    flex: 1, alignItems: 'center', backgroundColor: '#2a2a2a', borderRadius: 18,
    paddingVertical: 10, paddingHorizontal: 10,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12, shadowRadius: 8, elevation: 3,
  },
  iconBg: {
    width: 32, height: 32, borderRadius: 0,
    alignItems: 'center', justifyContent: 'center', marginBottom: 4,
  },
  value: { fontSize: 22, fontWeight: '800', color: '#FFFFFF' },
  label: { fontSize: 14, color: '#BBBBBB', marginTop: 2 },
});

/* ─── 菜单项 ─── */
function MenuRow({ icon, title, onPress, color = '#888888' }: {
  icon: keyof typeof Feather.glyphMap; title: string;
  onPress: () => void; color?: string;
}) {
  return (
    <TouchableOpacity style={menuStyles.item} onPress={onPress} activeOpacity={0.6} accessibilityRole="button" accessibilityLabel={title}>
      <View style={menuStyles.left}>
        <View style={[menuStyles.iconWrap, { backgroundColor: color + '14' }]}>
          {icon==='package'?<CatAssetSprite itemId="cardboard-box" size={32} decorative/>:<Feather name={icon} size={20} color={color} />}
        </View>
        <View style={menuStyles.textGroup}>
          <Text style={menuStyles.title}>{title}</Text>
        </View>
      </View>
      <Feather name="chevron-right" size={18} color="#ccc" />
    </TouchableOpacity>
  );
}
const menuStyles = StyleSheet.forPage('app/(tabs)/index.tsx').create({
  item: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 8, paddingHorizontal: 16,
  },
  left: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  iconWrap: {
    width: 40, height: 40, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
  },
  textGroup: { marginLeft: 14, flex: 1, justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
});

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [vocabCount, setVocabCount] = useState(0);
  const [studyDays, setStudyDays] = useState(0);
  const [badgeCount, setBadgeCount] = useState(0);
  const [userId, setUserId] = useState<string>('');
  const [avatarType, setAvatarType] = useState<number>(0);
  const [nickname, setNickname] = useState('英语学习者');
  const [checkinMode, setCheckinMode] = useState<'prompt'|'calendar'|null>(null);
  const dismissedToday = useRef('');
  const currentUserId = useRef('');
  useEffect(() => { dismissedToday.current = ''; setCheckinMode(null); }, [userId]);

  // ── 勋章解锁弹窗（队列支持） ──
  const [showUnlockModal, setShowUnlockModal] = useState(false);
  const [unlockBadge, setUnlockBadge] = useState<CatAssetBadge | null>(null);
  const unlockAnim = useRef(new Animated.Value(0)).current;
  const unlockQueueRef = useRef<string[]>([]);

  useEffect(() => {
    if (showUnlockModal) {
      unlockAnim.setValue(0);
      Animated.spring(unlockAnim, {
        toValue: 1,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }).start();
    }
  }, [showUnlockModal, unlockAnim]);

  // 从队列中弹出下一个勋章
  const showNextFromQueue = useCallback(() => {
    const nextId = unlockQueueRef.current.shift();
    if (!nextId) return;
    void getCatAssetsWithProgress().then(items => {
      const item = items.find(asset => asset.id === nextId && asset.unlocked);
      if (item) { setUnlockBadge(item); setShowUnlockModal(true); }
      else showNextFromQueue();
    }).catch(error => console.warn('[Home] 用品获得状态检查失败:', error));
  }, []);

  // 检查全局队列中是否有新解锁的勋章
  useEffect(() => {
    const checkInterval = setInterval(() => {
      const pendingList = (global as any).__pendingUnlockBadges;
      if (pendingList && Array.isArray(pendingList) && pendingList.length > 0) {
        (global as any).__pendingUnlockBadges = [];
        // 将新勋章加入队列
        for (const id of pendingList) {
          if (!unlockQueueRef.current.includes(id)) {
            unlockQueueRef.current.push(id);
          }
        }
        // 如果当前没有弹窗，开始展示
        if (!showUnlockModal) {
          showNextFromQueue();
        }
      }
    }, 500);
    return () => clearInterval(checkInterval);
  }, [showUnlockModal, showNextFromQueue]);

  // 关闭弹窗时，检查队列中是否还有下一个
  const handleCloseUnlock = useCallback(() => {
    setShowUnlockModal(false);
    setUnlockBadge(null);
    // 延迟一下再展示下一个，让关闭动画完成
    setTimeout(() => {
      showNextFromQueue();
    }, 300);
  }, [showNextFromQueue]);

  // 加载统计数据（词汇量 + 学习天数 + 勋章数）- 后台静默刷新
  const loadStats = useCallback(async (uid: string) => {
    try {
      const [vocabResult, daysResult, badgeResult] = await Promise.all([
        countMasteredWords(uid, true),
        countStudyDays(uid, true),
        getCatAssetsWithProgress().then(items => items.filter(item => item.asset.category !== 'supply' && item.unlocked).length),
      ]);
      if (currentUserId.current !== uid) return;
      // 直接更新状态，不显示加载提示
      setVocabCount(vocabResult);
      setStudyDays(daysResult);
      setBadgeCount(badgeResult);
      void AsyncStorage.setItem(`lensgo:home-stats:${uid}`, JSON.stringify({vocabCount:vocabResult,studyDays:daysResult,badgeCount:badgeResult})).catch(() => {});
    } catch (err) {
      console.warn('[HomeScreen] 加载统计数据失败:', err);
    }
  }, []);

  // 加载用户资料（头像 + 昵称）
  const loadUserProfile = useCallback(async () => {
    try {
      // ★ 性能优化：优先读本地 session（无网络往返），避免每次聚焦都调用 getUser()
      const { data: { session } } = await supabase.auth.getSession();
      const uid = session?.user?.id;
      if (!uid) {
        currentUserId.current = '';
        setUserId('');
        return;
      }

      if (currentUserId.current !== uid) {
        setVocabCount(0);setStudyDays(0);setBadgeCount(0);
        setNickname('英语学习者');setAvatarType(0);
      }
      currentUserId.current = uid;
      setUserId(uid);

      const [cachedStats,cachedProfile] = await Promise.all([
        AsyncStorage.getItem(`lensgo:home-stats:${uid}`).catch(() => null),
        AsyncStorage.getItem(`lensgo:home-profile:${uid}`).catch(() => null),
      ]);
      if (currentUserId.current !== uid) return;
      if (cachedStats) {
        try {
          const stats = JSON.parse(cachedStats);
          if (Number.isFinite(stats.vocabCount)) setVocabCount(stats.vocabCount);
          if (Number.isFinite(stats.studyDays)) setStudyDays(stats.studyDays);
          if (Number.isFinite(stats.badgeCount)) setBadgeCount(stats.badgeCount);
        } catch { /* stale cache is ignored */ }
      }
      if (cachedProfile) {
        try {
          const profile = JSON.parse(cachedProfile);
          if (typeof profile.nickname === 'string') setNickname(profile.nickname);
          if (Number.isFinite(profile.avatarType)) setAvatarType(profile.avatarType);
        } catch { /* stale cache is ignored */ }
      }

      // 统计与资料互不依赖，同时请求，避免首页等资料接口返回后才开始加载统计。
      void loadStats(uid);

      const { data: profile } = await supabase
        .from('profiles')
        .select('avatar_type, nickname')
        .eq('id', uid)
        .single();

      if (profile && currentUserId.current === uid) {
        setAvatarType(profile.avatar_type || 0);
        setNickname(profile.nickname || '英语学习者');
        void AsyncStorage.setItem(`lensgo:home-profile:${uid}`, JSON.stringify({avatarType:profile.avatar_type || 0,nickname:profile.nickname || '英语学习者'})).catch(() => {});
      }

    } catch (err) {
      console.warn('[HomeScreen] 加载用户资料失败:', err);
    }
  }, [loadStats]);

  // 每次页面获得焦点时自动刷新
  useFocusEffect(
    useCallback(() => {
      loadUserProfile();
    }, [loadUserProfile]),
  );

  useEffect(() => {
    if (!userId) return;
    let current = true;
    const check = async () => {
      const today = localDay();
      if (dismissedToday.current === today) return;
      try { if (current && !await hasCheckedInToday()) setCheckinMode(previous => previous || 'prompt'); }
      catch (error) { console.warn('[Home] 签到状态读取失败:', error); }
    };
    void check();
    const listener = AppState.addEventListener('change', state => {
      if (state !== 'active') { dismissedToday.current = ''; setCheckinMode(null); }
      else void check();
    });
    return () => { current = false; listener.remove(); };
  }, [userId]);

  return (
    <View style={s.container}>
      <StatusBar style="dark" />
      <ScrollView
        style={s.scroll}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        showsVerticalScrollIndicator={false}
      >
        {/* ===== 顶部个人资料 ===== */}
        <View style={[s.profileSection, { paddingTop: insets.top + 12 }]}>
          <TouchableOpacity style={s.avatarWrap} onPress={()=>router.push('/settings-detail')} accessibilityRole="button" accessibilityLabel="点击头像进入设置" testID="home-avatar-settings">
            {userId ? (
              <UserAvatar userId={userId} avatarType={avatarType} size={48} />
            ) : (
              <View style={s.avatar}>
                <Feather name="user" size={40} color="#fff" />
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity style={{ flex: 1, minWidth: 0, minHeight:48, justifyContent:'center', alignItems: 'flex-start' }} onPress={()=>router.push('/settings-detail')} accessibilityRole="button" accessibilityLabel="点击用户名进入设置" testID="home-name-settings">
            <Text style={s.userName} numberOfLines={1} ellipsizeMode="tail">{nickname}</Text>
          </TouchableOpacity>
        </View>

        <Cottage userId={userId} onCamera={() => router.push('/(tabs)/camera')} />
        {/* ===== 统计卡片 ===== */}
        <View style={s.statsRow}>
          <StatCard value={String(vocabCount)} label="跟读高分词" icon="book" color={ANCHOR_COLOR} onPress={() => router.push('/(tabs)/vocabulary')} />
          <StatCard value={String(studyDays)} label="学习天数" icon="calendar" color="#4A90D9" onPress={() => setCheckinMode('calendar')} />
          <StatCard value={String(badgeCount)} label="用品" icon="package" color="#FFD93D" onPress={() => router.push('/(tabs)/achievements')} />
        </View>

        {/* ===== 工具列表 ===== */}
        <View style={s.sectionBlock}>
          <Text style={s.sectionTitle}>日常</Text>
          <View style={s.menuCard}>
            <MenuRow
              icon="package" title="小咪资产"
              color={ANCHOR_COLOR}
              onPress={() => router.push('/(tabs)/achievements')}
            />
            <View style={s.divider} />
            <MenuRow
              icon="mic" title="语音偏好设置"
              color="#4A90D9"
              onPress={() => router.push({ pathname: '/(tabs)/settings', params: { type: 'voice' } })}
            />
          </View>
        </View>

        {/* ===== 底部设置 ===== */}
        <View style={s.sectionBlock}>
          <Text style={s.sectionTitle}>系统</Text>
          <View style={s.menuCard}>
            <MenuRow
              icon="settings" title="设置"
              color="#888"
              onPress={() => router.push('/settings-detail')}
            />
            <View style={s.divider} />
            <MenuRow
              icon="info" title="关于"
              color="#888"
              onPress={() => router.push('/about')}
            />
          </View>
        </View>
      </ScrollView>

      <CatAssetDetails
        badge={showUnlockModal ? unlockBadge : null}
        onClose={handleCloseUnlock}
        newlyOwned
      />
      <CatCheckinModal visible={checkinMode !== null} mode={checkinMode || 'prompt'} onClose={() => { if (checkinMode === 'prompt') dismissedToday.current = localDay(); setCheckinMode(null); }} onSignedIn={() => { dismissedToday.current = localDay(); if (userId) void loadStats(userId); }} />
    </View>
  );
}

const s = StyleSheet.forPage('app/(tabs)/index.tsx').create({
  container: { flex: 1, backgroundColor: '#1a1a1a' },
  scroll: { flex: 1 },

  /* ── 顶部个人资料 ── */
  profileSection: { alignItems: 'center', paddingBottom: 8, paddingHorizontal: 20 },
  avatarWrap: { marginBottom: 12 },
  avatar: {
    width: 88, height: 88, borderRadius: 44,
    backgroundColor: ANCHOR_COLOR,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 4, borderColor: '#fff',
    shadowColor: ANCHOR_COLOR, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 8,
  },
  userName: { fontSize: 24, fontWeight: '700', color: '#FFFFFF', textAlign: 'center' },
  userBio: { fontSize: 14, color: '#BBBBBB', textAlign: 'center', marginTop: 4 },

  /* ── 统计卡片 ── */
  statsRow: {
    flexDirection: 'row', paddingHorizontal: 20, gap: 12,
    marginTop: 20, marginBottom: 20,
  },

  /* ── 工具列表 ── */
  sectionBlock: { paddingHorizontal: 20, marginBottom: 20 },
  sectionTitle: {
    fontSize: 14, fontWeight: '700', color: '#BBBBBB',
    textTransform: 'uppercase', letterSpacing: 1,
    marginBottom: 10, marginLeft: 4,
  },
  menuCard: {
    backgroundColor: '#2a2a2a', borderRadius: 18, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12, shadowRadius: 6, elevation: 2,
  },
  divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.1)', marginLeft: 68 },

  /* ── 勋章解锁弹窗 ── */
  unlockOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  unlockCard: {
    width: '100%',
    backgroundColor: '#2a2a2a',
    borderRadius: 28,
    alignItems: 'center',
    paddingBottom: 32,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 24,
    elevation: 16,
  },
  unlockTopBar: {
    width: '100%',
    height: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unlockIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#2a2a2a',
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -40,
    marginBottom: 16,
  },
  unlockTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  unlockBadgeName: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  unlockDesc: {
    fontSize: 14,
    color: '#BBBBBB',
    textAlign: 'center',
    paddingHorizontal: 24,
    lineHeight: 20,
    marginBottom: 24,
  },
  unlockBtn: {
    paddingHorizontal: 48,
    paddingVertical: 14,
    borderRadius: 24,
  },
  unlockBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
