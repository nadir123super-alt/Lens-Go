import { PixelPanelTrim } from '@/components/pixel/PixelPanelTrim';
import React from 'react';
import { Linking, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, Text, TouchableOpacity, Feather, ScrollView } from '@/components/pixel/CottagePrimitives';
import { COTTAGE as C } from '@/components/pixel/CottageTheme';

const catSoundCredits=[
  {name:'逗猫棒 · Door Jingle',author:'aasd2',url:'https://freesound.org/people/aasd2/sounds/837145/'},
  {name:'纸箱 · Scrunching Cardboard Box 2',author:'F.M.Audio',url:'https://freesound.org/people/F.M.Audio/sounds/562394/'},
  {name:'倒猫粮 · Pouring rice',author:'alexarje',url:'https://freesound.org/people/alexarje/sounds/721760/'},
  {name:'房间切换 · Page turn chime',author:'Mixkit',url:'https://assets.mixkit.co/active_storage/sfx/1106/1106-preview.mp3'},
  {name:'储物柜 · Creaky door open',author:'Mixkit',url:'https://assets.mixkit.co/active_storage/sfx/195/195-preview.mp3'},
];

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
        <View style={s.card}>
          <Text style={s.creditTitle}>小咪音效来源</Text>
          <Text style={s.creditIntro}>以下音效已裁剪并调整音量。点击可查看原始音效。</Text>
          {catSoundCredits.map(item=><TouchableOpacity key={item.url} onPress={()=>void Linking.openURL(item.url)} accessibilityRole="link" style={s.creditRow}>
            <Text style={s.creditText}>{item.name} · {item.author}</Text>
          </TouchableOpacity>)}
          <TouchableOpacity onPress={()=>void Linking.openURL('https://creativecommons.org/licenses/by/4.0/')} accessibilityRole="link"><Text style={s.creditLicense}>查看 CC BY 4.0 许可</Text></TouchableOpacity>
          <TouchableOpacity onPress={()=>void Linking.openURL('https://mixkit.co/license/')} accessibilityRole="link"><Text style={s.creditLicense}>查看 Mixkit 音效许可</Text></TouchableOpacity>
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
  creditTitle:{fontSize:18,fontWeight:'700',color:C.ink},
  creditIntro:{fontSize:13,lineHeight:20,color:C.muted,marginTop:8,marginBottom:8},
  creditRow:{paddingVertical:7},
  creditText:{fontSize:13,color:C.ink,textDecorationLine:'underline'},
  creditLicense:{fontSize:13,color:C.ink,marginTop:10,textDecorationLine:'underline'},
});
