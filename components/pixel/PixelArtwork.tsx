import type { Feather, Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { PixelArt, PixelArtName } from './PixelAssets';
import glyphs from './pixel-glyph-paths.json';
import { PIXEL as C, PIXEL_TONES as T } from './PixelTheme';
import { PixelRoomCarousel } from './PixelRoomCarousel';

const iconNames: Record<string, PixelArtName> = { home: 'home', camera: 'camera', book: 'book', 'book-open': 'book', mic: 'mic', square: 'stop', 'stop-circle': 'stop', radio: 'radio', 'message-circle': 'radio', search: 'search', settings: 'settings', award: 'award', 'volume-2': 'speaker', speaker: 'speaker' };
function iconLayout(style: React.ComponentProps<typeof Feather>['style']) {
  const flat = StyleSheet.flatten(style);
  return { marginLeft: flat?.marginLeft, marginRight: flat?.marginRight, marginTop: flat?.marginTop, marginBottom: flat?.marginBottom, alignSelf: flat?.alignSelf, transform: flat?.transform };
}
export function PixelIcon({ name, size = 32, color = C.ink, accessibilityLabel, testID, style }: React.ComponentProps<typeof Feather>) {
  const key = String(name);
  if (iconNames[key]) {
    const art = iconNames[key];
    const width = size >= 48 ? 64 : 32;
    // Keep the microphone unframed like neighboring navigation/tool icons. On
    // dark controls it needs a light backing for contrast, with no extra border.
    const microphoneBacking = art === 'mic' && String(color).toUpperCase() === C.white;
    if (['speaker', 'stop'].includes(art) || microphoneBacking) return <View style={{ ...iconLayout(style), width, height: width, backgroundColor: C.white, ...(microphoneBacking ? {} : { borderWidth: 1, borderColor: C.warmEdge, borderRadius: 0 }), alignItems: 'center', justifyContent: 'center' }}><PixelArt name={art} width={width} height={width} /></View>;
    return <View style={{ ...iconLayout(style), width, height: width }}><PixelArt name={art} width={width} /></View>;
  }
  const path = (glyphs as Record<string, string>)[key] || glyphs['help-circle'];
  const width = size >= 48 ? 64 : size <= 24 ? 16 : 32;
  return <Svg accessibilityLabel={accessibilityLabel} testID={testID} style={iconLayout(style)} width={width} height={width} viewBox="0 0 16 16"><Path d={path} fill={String(color)} /></Svg>;
}
export function PixelIonicon({ name, size = 32, color = C.ink, style, accessibilityLabel, testID }: React.ComponentProps<typeof Ionicons>) {
  if (name === 'star') {
    const width = size >= 48 ? 64 : size <= 24 ? 16 : 32;
    return <Svg accessibilityLabel={accessibilityLabel} testID={testID} style={iconLayout(style)} width={width} height={width} viewBox="0 0 16 16"><Path d="M7 1h2v3h2v1h4v2h-2v2h-1v5h-2v-1H6v1H4V9H3V7H1V5h4V4h2Z" fill={String(color)} /></Svg>;
  }
  const aliases: Record<string, React.ComponentProps<typeof Feather>['name']> = { 'book-outline': 'book-open', 'camera-outline': 'camera', 'search-outline': 'search', 'star-outline': 'star' };
  return <PixelIcon name={aliases[String(name)] || 'help-circle'} size={size} color={color} style={style} accessibilityLabel={accessibilityLabel} testID={testID} />;
}
export function PixelLogo(_props: { size?: number; [key: string]: unknown }) { return <PixelArt name="mascot" width={68} height={56} />; }
export function Cottage({ onCamera, userId }: { onCamera: () => void; userId?: string }) {
  return <View style={{ marginHorizontal: 16, marginTop: 4, marginBottom: 8 }}>
    <Text style={{ fontSize: 24, fontWeight: '700', color: C.ink, marginBottom: 8 }}>Lens Go</Text>
    <PixelRoomCarousel userId={userId} />
    <Pressable accessibilityRole="button" onPress={onCamera} style={({ pressed }) => ({ minHeight: 52, marginTop: 8, flexDirection: 'row', gap: 12, justifyContent: 'center', alignItems: 'center', backgroundColor: C.primary, borderWidth: 1, borderTopColor: C.selected, borderLeftColor: C.selected, borderRightColor: C.primaryEdge, borderBottomColor: C.primaryEdge, transform: [{ translateY: pressed ? 2 : 0 }] })}><PixelArt name="camera" /><Text style={{ color: C.white, fontSize: 18, fontWeight: '700' }}>拍照发现单词</Text></Pressable>
  </View>;
}
export function PixelTools() {
  const router = useRouter();
  return <View style={{ marginHorizontal: 16, flexDirection: 'row', gap: 8, marginBottom: 12 }}>
    {([{ label: '生词本', art: 'book', tone: T.vocabulary, route: '/(tabs)/vocabulary' }, { label: '跟读', art: 'mic', tone: T.practice, route: '/(tabs)/practice' }, { label: 'AI 通话', art: 'radio', tone: T.conversation, route: '/(tabs)/ai-conversation' }, { label: '查词', art: 'search', tone: T.search, route: '/(tabs)/search' }] as const).map(item => <Pressable key={item.label} accessibilityRole="button" onPress={() => router.push(item.route)} style={({ pressed }) => ({ flex: 1, minHeight: 72, alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: item.tone.surface, opacity: pressed ? 0.8 : 1, borderBottomWidth: 2, borderBottomColor: item.tone.ink })}><PixelIcon name={item.art} /><Text style={{ color: item.tone.ink, fontSize: 14 }}>{item.label}</Text></Pressable>)}
  </View>;
}
