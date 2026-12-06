import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { claimDailyCheckin, listCatCheckins, localDay } from '@/services/catCheckinService';
import { CatAssetSprite } from './CatAssetSprite';
import { COTTAGE as C } from './CottageTheme';

type Props = { visible: boolean; mode: 'prompt' | 'calendar'; onClose: () => void; onSignedIn: () => void };
const weekdays = ['一', '二', '三', '四', '五', '六', '日'];

export function CatCheckinModal({ visible, mode, onClose, onSignedIn }: Props) {
  const today = new Date();
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [days, setDays] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    setLoading(true); setError('');
    try { setDays(await listCatCheckins(month.getFullYear(), month.getMonth())); }
    catch { setError('签到记录加载失败，请检查网络后重试'); }
    finally { setLoading(false); }
  }, [month]);
  useEffect(() => { if (visible) void refresh(); }, [visible, refresh]);
  const sign = async () => {
    if (claiming) return;
    setClaiming(true); setError('');
    try {
      await claimDailyCheckin();
      onSignedIn();
      if (mode === 'prompt') onClose();
      else await refresh();
    } catch { setError('签到未完成，请检查网络后重试'); }
    finally { setClaiming(false); }
  };
  const todayKey = localDay();
  const todaySigned = days.has(todayKey);
  const isCurrentMonth = month.getFullYear() === today.getFullYear() && month.getMonth() === today.getMonth();
  const firstOffset = (new Date(month.getFullYear(), month.getMonth(), 1).getDay() + 6) % 7;
  const monthLength = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: firstOffset + monthLength }, (_, index) => index < firstOffset ? 0 : index - firstOffset + 1);
  return <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
    <View style={s.overlay}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="关闭签到弹窗" />
      <View style={s.card}>
        <View style={s.top}><Text style={s.title}>{mode === 'prompt' ? '今日签到' : '签到日历'}</Text><Pressable onPress={onClose} style={s.close} accessibilityRole="button"><Text style={s.closeText}>×</Text></Pressable></View>
        {mode === 'prompt' ? <View style={s.prompt}>
          <CatAssetSprite itemId="cat-food" size={112} decorative />
          <Text style={s.message}>完成签到，即可获得一袋猫粮</Text>
          <Text style={s.note}>每天签到一次，猫粮会放进小咪资产</Text>
          <Pressable onPress={() => void sign()} disabled={claiming || loading || todaySigned} style={s.button} accessibilityRole="button" testID="cat-checkin-claim"><Text style={s.buttonText}>{claiming ? '签到中…' : todaySigned ? '今天已签到' : '签到领猫粮'}</Text></Pressable>
          <Pressable onPress={onClose} style={s.later} accessibilityRole="button"><Text style={s.laterText}>稍后再说</Text></Pressable>
        </View> : <ScrollView contentContainerStyle={s.calendar}>
          <View style={s.monthRow}>
            <Pressable onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} style={s.monthButton} accessibilityLabel="上个月"><Text style={s.arrow}>‹</Text></Pressable>
            <Text style={s.monthLabel}>{month.getFullYear()} 年 {month.getMonth() + 1} 月</Text>
            <Pressable onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} disabled={isCurrentMonth} style={s.monthButton} accessibilityLabel="下个月"><Text style={[s.arrow,isCurrentMonth&&s.disabled]}>›</Text></Pressable>
          </View>
          {loading ? <ActivityIndicator color={C.primary} style={{ marginVertical: 24 }} /> : <View style={s.grid}>
            {weekdays.map(day => <Text key={day} style={s.weekday}>{day}</Text>)}
            {cells.map((day,index) => {
              if (!day) return <View key={`blank-${index}`} style={s.day} />;
              const key = `${month.getFullYear()}-${String(month.getMonth()+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
              const checked = days.has(key);
              const future = key > todayKey;
              return <View key={key} style={[s.day,checked&&s.checked,key===todayKey&&s.today]} accessibilityLabel={`${key}，${checked?'已签到':future?'未到日期':'未签到'}`}><Text style={[s.dayText,checked&&s.checkedText,future&&s.disabled]}>{day}</Text>{checked&&<Text style={s.tick}>✓</Text>}</View>;
            })}
          </View>}
          <Text style={s.legend}>绿色：已签到　空白：未签到</Text>
          {isCurrentMonth && !todaySigned && <Pressable onPress={() => void sign()} disabled={claiming || loading} style={s.button} accessibilityRole="button" testID="cat-calendar-claim"><Text style={s.buttonText}>{claiming ? '签到中…' : '今天签到，领取一袋猫粮'}</Text></Pressable>}
          {isCurrentMonth && todaySigned && <Text style={s.done}>今天已签到，猫粮已领取</Text>}
        </ScrollView>}
        {!!error && <Pressable onPress={() => void refresh()}><Text style={s.error}>{error}</Text></Pressable>}
      </View>
    </View>
  </Modal>;
}

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(52,43,37,.55)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  card: { width: '100%', maxWidth: 390, maxHeight: '85%', backgroundColor: C.surface, borderColor: C.wood, borderWidth: 2, borderRadius: 5, overflow: 'hidden' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: C.cream, paddingLeft: 18 },
  title: { fontSize: 22, fontWeight: '700', color: C.ink }, close: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }, closeText: { fontSize: 32, color: C.ink },
  prompt: { alignItems: 'center', padding: 24 }, message: { fontSize: 18, lineHeight: 27, color: C.ink, fontWeight: '700', textAlign: 'center', marginTop: 14 },
  note: { color: C.muted, fontSize: 14, marginTop: 7, textAlign: 'center' }, button: { backgroundColor: C.primary, minHeight: 48, width: '100%', alignItems: 'center', justifyContent: 'center', borderRadius: 3, marginTop: 20, paddingHorizontal: 10 }, buttonText: { color: C.white, fontSize: 16, fontWeight: '700' },
  later: { minHeight: 44, justifyContent: 'center', marginTop: 5 }, laterText: { color: C.muted, fontSize: 15 },
  calendar: { padding: 18 }, monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 15 }, monthButton: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }, monthLabel: { color: C.ink, fontSize: 18, fontWeight: '700' }, arrow: { color: C.ink, fontSize: 30 }, disabled: { opacity: .3 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' }, weekday: { width: '14.285%', textAlign: 'center', color: C.muted, fontSize: 14, marginBottom: 8 },
  day: { width: '14.285%', height: 43, alignItems: 'center', justifyContent: 'center', borderRadius: 3 }, dayText: { fontSize: 16, color: C.ink }, checked: { backgroundColor: C.leaf }, checkedText: { fontWeight: '700' }, today: { borderWidth: 1, borderColor: C.primary }, tick: { color: C.green, fontSize: 10, position: 'absolute', bottom: 0 },
  legend: { color: C.muted, fontSize: 13, marginTop: 14 }, done: { color: C.green, textAlign: 'center', marginTop: 17, fontSize: 16, fontWeight: '700' }, error: { color: '#A84242', textAlign: 'center', paddingHorizontal: 15, paddingBottom: 16 },
});
