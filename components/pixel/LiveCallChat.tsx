import React, { useRef } from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { BlurView } from 'expo-blur';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import type { VoiceMessage } from '@/shared/voiceTranscripts';
import { COTTAGE as C } from './CottageTheme';

export function LiveCallChat({ messages }: { messages: VoiceMessage[] }) {
  const scroll = useRef<ScrollView>(null);
  const following = useRef(true);
  const dragging = useRef(false);
  const previousOffset = useRef(0);
  const { height } = useWindowDimensions();
  const updateFollow = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentSize, contentOffset, layoutMeasurement } = event.nativeEvent;
    const nearBottom = contentSize.height - contentOffset.y - layoutMeasurement.height <= 40;
    if (nearBottom) following.current = true;
    else if (dragging.current || contentOffset.y < previousOffset.current - 1) following.current = false;
    previousOffset.current = contentOffset.y;
  };
  return <View style={[s.viewport, { height: Math.min(230, Math.round(height * 0.32)) }]} testID="live-call-chat">
    <ScrollView ref={scroll} style={s.scroll} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}
      testID="live-call-chat-scroll" accessibilityLabel="本次通话聊天记录" scrollEventThrottle={16}
      onScrollBeginDrag={() => { dragging.current = true; following.current = false; }}
      onScroll={updateFollow}
      onScrollEndDrag={event => { updateFollow(event); dragging.current = false; }}
      onMomentumScrollBegin={() => { dragging.current = true; }}
      onMomentumScrollEnd={event => { updateFollow(event); dragging.current = false; }}
      onContentSizeChange={() => { if (following.current && !dragging.current) scroll.current?.scrollToEnd({ animated: false }); }}>
      {messages.filter(message => message.text.trim()).map(message => <View key={message.key} style={[s.bubble, message.role === 'user' ? s.user : s.ai]} testID={`call-message-${message.key}`} accessibilityLabel={`${message.role === 'user' ? '你' : '小咪'}：${message.text}`}>
        <Text style={[s.text, message.role === 'user' && s.userText]} selectable>{message.text}</Text>
      </View>)}
    </ScrollView>
    <View style={s.fade} pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <BlurView intensity={12} tint="light" experimentalBlurMethod="dimezisBlurView" style={s.blur} />
      <Svg width="100%" height="100%">
        <Defs><LinearGradient id="call-chat-top-fade" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={C.callBackground} stopOpacity="1" /><Stop offset="0.35" stopColor={C.callBackground} stopOpacity="0.9" /><Stop offset="1" stopColor={C.callBackground} stopOpacity="0" /></LinearGradient></Defs>
        <Rect width="100%" height="100%" fill="url(#call-chat-top-fade)" />
      </Svg>
    </View>
  </View>;
}
const s = StyleSheet.create({
  viewport: { marginHorizontal: 20, marginBottom: 8, overflow: 'hidden', flexShrink: 1 },
  scroll: { flex: 1 },
  content: { paddingTop: 34, paddingBottom: 8, paddingHorizontal: 2, gap: 10 },
  bubble: { maxWidth: '88%', paddingHorizontal: 13, paddingVertical: 10, borderWidth: 1, borderBottomWidth: 3, borderRadius: 3 },
  ai: { alignSelf: 'flex-start', backgroundColor: C.violetLight, borderColor: '#BA93DA', borderTopColor: '#FFFFFF', borderLeftColor: '#FFFFFF' },
  user: { alignSelf: 'flex-end', backgroundColor: C.violetDeep, borderColor: '#49246F', borderTopColor: '#B893E8', borderLeftColor: '#B893E8' },
  text: { fontSize: 17, lineHeight: 26, color: C.ink, flexShrink: 1 },
  userText: { color: C.white },
  fade: { position: 'absolute', top: 0, left: 0, right: 0, height: 32 },
  blur: { position: 'absolute', top: 0, left: 0, right: 0, height: 12 },
});
