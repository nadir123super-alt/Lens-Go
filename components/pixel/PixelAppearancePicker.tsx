import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { type AppearanceMode, useAppearance } from '@/services/AppearanceContext';
import { PIXEL as C } from './PixelTheme';

/** Pixel-only presentation; the shared preference service and older pickers stay intact. */
export function AppearancePicker() {
  const { mode, ready, saving, error, setMode } = useAppearance();
  const options: [AppearanceMode, string][] = [['pixel', '第七版 · 拾词小屋'], ['macaron', '第六版 · 马卡龙'], ['heritage', '第五版 · 雾蓝探索'], ['classic', '经典原版']];
  return (
    <View style={{ marginHorizontal: 20, marginVertical: 14, padding: 16, backgroundColor: C.surface, borderWidth: 1, borderColor: C.outline, gap: 10 }}>
      <Text style={{ color: C.ink, fontSize: 14, fontWeight: '700' }}>外观 · 选择你的学习空间</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map(([value, label]) => (
          <TouchableOpacity key={value} accessibilityRole="button" accessibilityState={{ selected: mode === value }} disabled={!ready || saving} onPress={() => void setMode(value)} style={{ minHeight: 44, paddingHorizontal: 13, paddingVertical: 11, backgroundColor: mode === value ? C.primary : C.cream, borderBottomWidth: 2, borderBottomColor: mode === value ? C.primaryEdge : C.outline }}>
            <Text style={{ color: mode === value ? C.white : C.muted, fontSize: 14, fontWeight: '600' }}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {saving && <Text style={{ color: C.muted, fontSize: 14 }}>正在保存外观偏好…</Text>}
      {!!error && <Text accessibilityLiveRegion="polite" style={{ color: C.error, fontSize: 14 }}>{error}</Text>}
    </View>
  );
}
