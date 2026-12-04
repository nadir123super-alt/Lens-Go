import { AppearancePicker } from '@/components/macaron/AppearancePicker';
import { HERITAGE as H, useAppearance } from '@/services/AppearanceContext';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MistyCompanion, MistyWave } from '@/components/MistyArtwork';

/** Original rounded learning companions. No remote artwork or font dependency. */
export function LearningIllustration({ size = 132, kind = 'cat' }: { size?: number; kind?: 'cat' | 'fox' | 'books' | 'plant' }) {
  return <MistyCompanion size={size} kind={kind} />;
}
export function CelestialSeal({ size = 104 }: { size?: number }) { return <LearningIllustration size={size} />; }
/** Quiet warm-white canvas, intentionally no paper grain, tape or ruled overlay. */
export function HeritageBackdrop() {
  const { isHeritage } = useAppearance();
  if (!isHeritage) return null;
  return <View pointerEvents="none" accessible={false} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 84, opacity: 0.35 }}><MistyWave color={H.illustrationBlue} /></View>;
}
export function HeritageHeading({ title, subtitle }: { title: string; subtitle: string }) {
  const { isHeritage } = useAppearance();
  if (!isHeritage) return null;
  return <View style={decor.heading}><Text style={decor.title}>{title}</Text><Text style={decor.subtitle}>{subtitle}</Text></View>;
}
export function CloudQuestion({ children }: { children: React.ReactNode }) {
  return <View style={decor.cloud}><View style={decor.cloudLobe} /><View style={[decor.cloudLobe, { right: 24, left: undefined, top: -14, width: 100 }]} />{children}</View>;
}
export function LegacyAppearanceToggle() {
  const { isHeritage, ready, saving, error, setMode } = useAppearance();
  return <View style={[decor.toggle, !isHeritage && { backgroundColor: '#2A2A2A' }]}>
    <View style={{ flex: 1 }}><Text style={[decor.toggleTitle, !isHeritage && { color: '#FFFFFF' }]}>外观 · {isHeritage ? '雾蓝探索' : '经典旧版'}</Text>
      <Text style={[decor.toggleHint, !isHeritage && { color: '#BBBBBB' }]}>{saving ? '正在保存外观偏好…' : '喜欢的节奏，熟悉的学习记录'}</Text>
      {!!error && <Text accessibilityLiveRegion="polite" style={decor.error}>{error}</Text>}</View>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={isHeritage ? '切回经典旧版界面' : '开启雾蓝探索界面'} disabled={!ready || saving} onPress={() => void setMode(isHeritage ? 'classic' : 'heritage')} style={[decor.switch, !isHeritage && { backgroundColor: '#171715', borderBottomWidth: 0, borderTopWidth: 0 }]}>
      <Text style={decor.switchText}>{isHeritage ? '切回旧版' : '开启新主题'}</Text>
    </TouchableOpacity>
  </View>;
}
const decor = StyleSheet.create({
  heading: { marginHorizontal: 20, marginTop: 20, marginBottom: 16 },
  title: { fontSize: 24, lineHeight: 32, color: H.ink, fontWeight: '800' },
  subtitle: { fontSize: 13, color: H.muted, marginTop: 6, lineHeight: 21 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 20, marginVertical: 14, padding: 16, borderRadius: 24, backgroundColor: H.surface },
  toggleTitle: { fontSize: 14, fontWeight: '700', color: H.ink }, toggleHint: { fontSize: 12, lineHeight: 18, color: H.muted, marginTop: 4 },
  switch: { borderRadius: 99, paddingHorizontal: 14, paddingVertical: 12, backgroundColor: H.action, borderTopWidth: 2, borderTopColor: H.actionHighlight, borderBottomWidth: 4, borderBottomColor: H.actionEdge }, switchText: { fontSize: 13, fontWeight: '700', color: H.onAction }, error: { color: H.error, fontSize: 12, marginTop: 6 },
  cloud: { backgroundColor: H.option, borderRadius: 30, padding: 22, marginTop: 24 },
  cloudLobe: { position: 'absolute', top: -18, left: 28, width: 80, height: 45, borderRadius: 40, backgroundColor: H.option },
});

export function AppearanceToggle() { return <AppearancePicker />; }
