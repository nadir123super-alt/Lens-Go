import { AppearanceMode, useAppearance } from '@/services/AppearanceContext';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

export function AppearancePicker() {
  const { mode, ready, saving, error, setMode } = useAppearance();
  const light = mode === 'macaron' || mode === 'pixel';
  const pixel = mode === 'pixel';
  return <View style={{ marginHorizontal: 20, marginVertical: 14, padding: 16, borderRadius: pixel ? 4 : 24, backgroundColor: pixel ? '#FFFCF3' : light ? '#FFFFFF' : '#2A2A2A', gap: 10 }}>
    <Text style={{ color: light ? '#343044' : '#FFFFFF', fontSize: 14, fontWeight: '700' }}>外观 · 选择你的学习空间</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {([['pixel', '第七版 · 拾词小屋'], ['macaron', '第六版 · 马卡龙'], ['heritage', '第五版 · 雾蓝探索'], ['classic', '经典原版']] as [AppearanceMode, string][]).map(([value, label]) => <TouchableOpacity key={value} accessibilityRole="button" accessibilityState={{ selected: mode === value }} disabled={!ready || saving} onPress={() => void setMode(value)} style={{ borderRadius: pixel ? 2 : 18, minHeight: 44, paddingHorizontal: 13, paddingVertical: 11, backgroundColor: mode === value ? (pixel ? '#526C46' : '#7050AE') : light ? '#F0EBF7' : '#41404C' }}><Text style={{ color: mode === value || !light ? '#FFFFFF' : '#554268', fontSize: pixel ? 14 : 12, fontWeight: '600' }}>{label}</Text></TouchableOpacity>)}
    </View>
    {saving && <Text style={{ color: light ? '#686176' : '#FFFFFF', fontSize: 12 }}>正在保存外观偏好…</Text>}
    {!!error && <Text accessibilityLiveRegion="polite" style={{ color: light ? '#A33150' : '#FFFFFF', fontSize: 12 }}>{error}</Text>}
  </View>;
}
