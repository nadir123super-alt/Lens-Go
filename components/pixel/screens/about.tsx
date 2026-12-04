import { PixelPanelTrim } from '@/components/pixel/PixelPanelTrim';
import React from 'react';
import { StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, Text, TouchableOpacity, Feather, ScrollView } from '@/components/pixel/CottagePrimitives';
import { COTTAGE as C } from '@/components/pixel/CottageTheme';

export default function AboutScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <StatusBar style="dark" />
      <View style={s.header}>
        <TouchableOpacity style={s.backButton} onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)')} accessibilityRole="button" accessibilityLabel="返回">
          <Feather name="arrow-left" size={24} color={C.ink} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>关于</Text>
        <View style={s.backButton} />
      </View>
      <ScrollView contentContainerStyle={s.content}>
        <View style={s.card}>
          <PixelPanelTrim kind="sign" />
          <Text style={s.appName}>LensGo</Text>
          <Text style={s.version}>版本 1.0.0</Text>
          <Text style={s.description}>用 AI 让英语学习更有趣</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: C.outline },
  backButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '700', color: C.ink },
  content: { padding: 20 },
  card: { padding: 24, backgroundColor: C.surface, borderWidth: 1, borderColor: C.outline },
  appName: { fontSize: 26, fontWeight: '700', color: C.ink },
  version: { fontSize: 15, color: C.muted, marginTop: 8 },
  description: { fontSize: 16, lineHeight: 26, color: C.ink, marginTop: 20 },
});
