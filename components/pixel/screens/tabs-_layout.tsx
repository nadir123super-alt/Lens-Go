import { COTTAGE as C } from '@/components/pixel/CottageTheme';
// V7 baseline: ed25e75052bab7b129644239611fe1e434e24b18:app/(tabs)/_layout.tsx. Generated only by pixel-baseline.cjs.
import { View, Feather } from '@/components/pixel/CottagePrimitives';
/**
 * Tab Layout — 纯图标底部导航栏
 *
 * 六个 Tab（无文字标签）：
 *   - 🏠 首页 Dashboard → index
 *   - 📷 拍照识别 → camera
 *   - 🎤 口语练习 → practice
 *   - 🤖 AI 通话 → ai-conversation
 *   - 🔍 词典查询 → search
 *   - 📖 生词本 → vocabulary
 *
 * 设计规范：
 *   - 无文字：tabBarShowLabel = false
 *   - 图标大小：默认 28px，选中放大至 30px
 *   - 选中颜色：马卡龙红色，且有 translateY -3 上浮效果
 *   - 高度：70px
 *   - 纯白背景 #FFFFFF，清晰的顶部边界线
 *   - 非绝对定位：页面内容不被导航栏遮挡
 *
 * 缓存预加载：
 *   用户点击"生词本"或"口语练习"Tab 时，立即触发网络请求预加载，
 *   页面组件挂载后直接消费缓存数据，无需等待请求。
 */
import { HapticTab } from '@/components/haptic-tab';
import { preloadPractice, preloadVocabulary } from '@/services/dataPreloader';

import { Tabs } from 'expo-router';
import React, { useCallback } from 'react';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const ACTIVE_COLOR = C.primaryInk;
const TABBAR_HEIGHT = Platform.OS === 'ios' ? 70 : 66;

/* ─── Tab 图标 ─── */
function TabIcon({
  iconName,
  color,
  focused,
}: {
  iconName: keyof typeof Feather.glyphMap;
  color: string;
  focused: boolean;
}) {
  return (
    <View style={focused ? { transform: [{ translateY: -3 }] } : undefined}>
      <Feather name={iconName} size={focused ? 30 : 28} color={color} />
    </View>
  );
}

/**
 * 带预加载功能的 Tab 按钮
 * 在 HapticTab 的基础上，点击时触发 preload 回调
 */
function PreloadTabButton({
  children,
  onPress,
  onPreload,
  ...rest
}: any) {
  const handlePress = useCallback(
    (event: any) => {
      onPreload?.();
      onPress?.(event);
    },
    [onPreload, onPress]
  );

  return (
    <HapticTab onPress={handlePress} {...rest}>
      {children}
    </HapticTab>
  );
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();

  // 固定黑色背景，不受系统深色/浅色模式影响
  const inactiveColor = C.muted;
  const bgColor = C.surface;
  const borderColor = C.outline;

  return (
    <View style={{ flex: 1, maxWidth: 480, width: '100%', alignSelf: 'center', backgroundColor: C.background }}><Tabs
      screenOptions={{
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarShowLabel: true,
        tabBarLabelStyle: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
        tabBarActiveBackgroundColor: C.selected,
        tabBarItemStyle: { minHeight: 44, marginHorizontal: 2, borderRadius: 0 },
        tabBarActiveTintColor: ACTIVE_COLOR,
        tabBarInactiveTintColor: inactiveColor,
        tabBarStyle: {
          backgroundColor: bgColor,
          borderTopWidth: 1,
          borderTopColor: borderColor,
          elevation: 0,
          height: 68 + Math.max(insets.bottom, 10),
          paddingBottom: Math.max(insets.bottom, 10),
          paddingTop: 6,
        },
      }}
    >
      {/* Tab 0 — 首页 Dashboard（默认首屏） */}
      <Tabs.Screen
        name="index"
        options={{
          title: '小屋',
          tabBarIcon: ({ color, focused }) => (
            <Feather name="home" color={color} size={32} />
          ),
        }}
      />

      {/* Tab 1 — 拍照识别（直接渲染 CameraScreen） */}
      <Tabs.Screen
        name="camera"
        options={{ title: '拍照',
          tabBarIcon: ({ color, focused }) => (
            <Feather name="camera" color={color} size={32} />
          ),
        }}
      />

      {/* Tab 2 — 口语练习（直接渲染 PracticeScreen） */}
      <Tabs.Screen
        name="practice"
        options={{ title: '跟读',
          tabBarIcon: ({ color, focused }) => (
            <Feather name="mic" color={color} size={32} />
          ),
          tabBarButton: (props) => (
            <PreloadTabButton {...props} onPreload={preloadPractice} />
          ),
        }}
      />

      {/* Tab 3 — AI 通话（AI 实时口语对话） */}
      <Tabs.Screen
        name="ai-conversation"
        options={{
          tabBarLabel: '对话',
          tabBarIcon: ({ color, focused }) => (
            <Feather name="message-circle" color={color} size={32} />
          ),
        }}
      />

      {/* Tab 4 — 词典查询（直接渲染 SearchScreen） */}
      <Tabs.Screen
        name="search"
        options={{ title: '查词',
          tabBarIcon: ({ color, focused }) => (
            <Feather name="search" color={color} size={32} />
          ),
        }}
      />

      {/* Tab 5 — 生词本 */}
      <Tabs.Screen
        name="vocabulary"
        options={{ title: '生词本',
          tabBarIcon: ({ color, focused }) => (
            <Feather name="book-open" color={color} size={32} />
          ),
          tabBarButton: (props) => (
            <PreloadTabButton {...props} onPreload={preloadVocabulary} />
          ),
        }}
      />

      {/*
        隐藏的页面（不出现在底部导航栏）
      */}
      <Tabs.Screen
        name="achievements"
        options={{
          href: null,
          tabBarItemStyle: { display: 'none' },
        }}
      />

      <Tabs.Screen
        name="settings"
        options={{
          href: null,
          tabBarItemStyle: { display: 'none' },
        }}
      />

      {/*
        Evaluation-summary — 隐藏的页面（不出现在底部导航栏）
        仅供 PracticeTab 内部导入使用，不作为独立 Tab 展示
      */}
      <Tabs.Screen
        name="evaluation-summary"
        options={{
          href: null,
          tabBarItemStyle: { display: 'none' },
        }}
      />
    </Tabs></View>
  );
}
