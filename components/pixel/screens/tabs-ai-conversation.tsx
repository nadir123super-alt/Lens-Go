import { Animated, ScrollView, PixelStyleSheet as StyleSheet, Text, TouchableOpacity, View, Feather, type ScrollViewHandle } from '@/components/pixel/CottagePrimitives';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, Easing, Platform, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AchievementUnlockModal from '@/components/pixel/screens/AchievementUnlockModal';
import { useGlobalSpeech } from '@/hooks/useGlobalSpeech';
import { checkOralAchievements } from '@/services/achievementService';
import { saveOralSession } from '@/services/oralHistoryService';
import { logStudyDate } from '@/services/studyStatsService';
import { NativeVoiceCall } from '@/services/nativeVoiceCall';
import type { VoiceMessage } from '@/shared/voiceTranscripts';
type CallStatus = 'idle' | 'listening' | 'thinking' | 'speaking';
const WAVEFORM_BARS = 32;

export default function AIConversationScreen() {
 const insets=useSafeAreaInsets(), router=useRouter();
 const [isActive,setIsActive]=useState(false), [isStarting,setIsStarting]=useState(false);
 const [status,setStatus]=useState<CallStatus>('idle');
 const [messages,setMessages]=useState<VoiceMessage[]>([]);
 const [audioLevels,setAudioLevels]=useState<number[]>(new Array(WAVEFORM_BARS).fill(0));
 const [seconds,setSeconds]=useState(0);
 const [toastMessage,setToastMessage]=useState<string|null>(null);
 const [achievementModalVisible,setAchievementModalVisible]=useState(false);
 const [newlyUnlockedBadgeId,setNewlyUnlockedBadgeId]=useState('');
 const breathingAnim=useRef(new Animated.Value(1)).current;
 const dot1Anim=useRef(new Animated.Value(0)).current, dot2Anim=useRef(new Animated.Value(0)).current, dot3Anim=useRef(new Animated.Value(0)).current;
 const scrollViewRef=useRef<ScrollViewHandle>(null);
 const mounted=useRef(true), focused=useRef(false);
 const {stop:stopGlobalSpeech}=useGlobalSpeech();
 const callRef=useRef<NativeVoiceCall|null>(null);
 if(!callRef.current)callRef.current=new NativeVoiceCall({
  active(value){if(mounted.current)setIsActive(value);},
  status(value){if(mounted.current)setStatus(value);},
  error(message){if(mounted.current&&focused.current){if(Platform.OS==='web')setToastMessage(message);else Alert.alert('语音通话',message);}},
  messages(items){if(mounted.current)setMessages(items);},
  clock(value){if(mounted.current)setSeconds(value);},
  level(value){if(mounted.current)setAudioLevels(prev=>[...prev.slice(1),value]);},
  ended(items,duration){
   if(!items.some(m=>m.text.trim()))return;
   void (async()=>{
    try{
     const id=await saveOralSession(items.filter(m=>m.text.trim()).map(m=>({role:m.role==='ai'?'assistant' as const:'user' as const,content:m.text})),duration);
     if(id){const unlocked=await checkOralAchievements();if(unlocked.length&&mounted.current&&focused.current){setNewlyUnlockedBadgeId(unlocked[0]);setAchievementModalVisible(true);}}
     if(duration>=180){await logStudyDate('practice');if(mounted.current)setToastMessage('今日口语练习已记录');}
    }catch{if(mounted.current)setToastMessage('通话已结束，记录暂未保存成功');}
   })();
  }
 });
 const startCall=useCallback(async()=>{
  if(!focused.current||AppState.currentState!=='active')return;
  setIsStarting(true);setMessages([]);setSeconds(0);stopGlobalSpeech();
  try{await callRef.current?.start();}finally{if(mounted.current)setIsStarting(false);}
 },[stopGlobalSpeech]);
 const endCall=useCallback(()=>{void callRef.current?.end();},[]);
 useFocusEffect(useCallback(()=>{focused.current=true;return()=>{focused.current=false;void callRef.current?.end();};},[]));
 useEffect(()=>{
  mounted.current=true;
  const listener=AppState.addEventListener('change',state=>{if(state!=='active')void callRef.current?.end();});
  return()=>{mounted.current=false;listener.remove();void callRef.current?.end();};
 },[]);
 useEffect(()=>{
  const loop=Animated.loop(Animated.sequence([Animated.timing(breathingAnim,{toValue:0.88,duration:1500,easing:Easing.inOut(Easing.ease),useNativeDriver:true}),Animated.timing(breathingAnim,{toValue:1,duration:1500,useNativeDriver:true})]));loop.start();return()=>loop.stop();
 },[breathingAnim]);
 useEffect(()=>{
  if(status!=='thinking')return;
  const loops=[dot1Anim,dot2Anim,dot3Anim].map((dot,index)=>Animated.loop(Animated.sequence([Animated.delay(index*120),Animated.timing(dot,{toValue:-7,duration:260,useNativeDriver:true}),Animated.timing(dot,{toValue:0,duration:260,useNativeDriver:true})])));
  loops.forEach(loop=>loop.start());return()=>loops.forEach(loop=>loop.stop());
 },[status,dot1Anim,dot2Anim,dot3Anim]);
 useEffect(()=>{scrollViewRef.current?.scrollToEnd({animated:true});},[messages]);
 useEffect(()=>{if(!toastMessage)return;const timer=setTimeout(()=>setToastMessage(null),4000);return()=>clearTimeout(timer);},[toastMessage]);
 const aiText=messages.filter(m=>m.role==='ai').at(-1)?.text||'';
 const displayedText=aiText;
 const getStatusText=()=>({idle:'聊聊你今天遇见的事',listening:'正在听你说话，随时可以插话',thinking:'正在连接…',speaking:'小咪正在回应你…'})[status];
  // ====== 渲染 ======
  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* ── 顶部栏 ── */}
      <View style={styles.topBar}>
        <View style={styles.topBarRow}>
          <Text style={styles.topBarTitle}>口语对话</Text>
          <TouchableOpacity
            style={styles.historyButton}
            onPress={() => router.push('/oral-history')}
            activeOpacity={0.7}
          >
            <Feather name="clock" size={18} color="#A78BFA" />
            <Text style={styles.historyButtonText}>历史对话</Text>
          </TouchableOpacity>
        </View>
        {isActive && (
          <Text style={styles.timerHint}>{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')} · 连续30秒无声音将自动挂断</Text>
        )}
      </View>

      {/* ── 中心区域 ── */}
      <View style={styles.centerArea}>
        {/* 波形 / 圆圈动画 */}
        {status === 'listening' && isActive ? (
          /* 实时波形动画（listening 状态） */
          <View style={styles.waveformContainer}>
            <View style={styles.waveformRow}>
              {audioLevels.map((level, index) => {
                const barHeight = Math.max(4, level * 60 + 4);
                return (
                  <View
                    key={index}
                    style={[
                      styles.waveformBar,
                      {
                        height: barHeight,
                        backgroundColor:
                          level > 0.3
                            ? '#A78BFA'
                            : level > 0.1
                            ? 'rgba(167, 139, 250, 0.6)'
                            : 'rgba(167, 139, 250, 0.2)',
                      },
                    ]}
                  />
                );
              })}
            </View>
          </View>
        ) : (
          /* 圆圈动画（仅 idle 状态显示，speaking/thinking 用 PixelFace） */
          status === 'idle' ? (
            <Animated.View
              style={[
                styles.waveCircle,
                {
                  transform: [
                    {
                      scale: breathingAnim,
                    },
                  ],
                },
              ]}
            >
              <Feather name="mic" size={64} color="#fff" />
            </Animated.View>
          ) : null
        )}

        {/* 状态文本 */}
        <Text style={styles.statusText}>{getStatusText()}</Text>

        {/* 思考动效（thinking 状态显示） */}
        {status === 'thinking' && (
          <View style={styles.thinkingContainer}>
            <View style={styles.thinkingDots}>
              <Animated.View
                style={[styles.dot, { transform: [{ translateY: dot1Anim }] }]}
              />
              <Animated.View
                style={[styles.dot, { transform: [{ translateY: dot2Anim }] }]}
              />
              <Animated.View
                style={[styles.dot, { transform: [{ translateY: dot3Anim }] }]}
              />
            </View>
          </View>
        )}

        {/* AI 当前文本（speaking 时显示，逐字呈现） */}
        {status === 'speaking' && aiText ? (
          <Text style={styles.aiSpeechText}>
            {displayedText || ''}
            {/* 闪烁的光标，表示正在朗读中 */}
            <Text style={styles.cursor}>▌</Text>
          </Text>
        ) : null}
      </View>

      {/* ── 底部对话预览 ── */}
      {messages.length > 0 && (
        <View style={styles.chatPreviewArea}>
          <ScrollView
            ref={scrollViewRef}
            style={styles.chatScroll}
            contentContainerStyle={styles.chatScrollContent}
            showsVerticalScrollIndicator={false}
          >
            {messages.map((msg, idx) => (
              <View
                key={idx}
                style={[
                  styles.chatBubble,
                  msg.role === 'user' ? styles.chatBubbleUser : styles.chatBubbleAI,
                ]}
              >
                <Text
                  style={[
                    styles.chatBubbleText,
                    msg.role === 'user' ? styles.chatBubbleTextUser : styles.chatBubbleTextAI,
                  ]}
                >
                  {msg.text}
                </Text>
              </View>
            ))}
          </ScrollView>
        </View>
      )}

      {/* ── 底部控制按钮 ── */}
      <View style={[styles.bottomArea, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        {!isActive ? (
          <TouchableOpacity
            style={styles.startButton}
            onPress={startCall}
            activeOpacity={0.8}
            disabled={isStarting}
            accessibilityRole="button"
            accessibilityLabel={isStarting ? '正在准备通话' : '开始对话'}
          >
            <Feather name="phone-call" size={22} color="#fff" />
            <Text style={styles.startButtonText}>{isStarting ? '正在准备…' : '开始对话'}</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.activeControls}>
            {/* 挂断按钮 */}
            <TouchableOpacity
              style={styles.endButton}
              onPress={endCall}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="结束通话"
            >
              <Feather name="phone-off" size={22} color="#fff" />
              <Text style={styles.endButtonText}>结束通话</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* 打卡成功 Toast */}
      {toastMessage && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}

      {/* 成就解锁弹窗 */}
      <AchievementUnlockModal
        isVisible={achievementModalVisible}
        badgeId={newlyUnlockedBadgeId}
        onClose={() => setAchievementModalVisible(false)}
      />
    </View>
  );
}

// ====== 样式 ======
const styles = StyleSheet.forPage('app/(tabs)/ai-conversation.tsx').create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  historyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(167, 139, 250, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.2)',
  },
  historyButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#A78BFA',
  },

  // ── 顶部栏 ──
  topBar: {
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  topBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topBarTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },
  timerHint: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.4)',
    marginTop: 4,
    marginLeft: 2,
  },

  // ── 中心区域 ──
  centerArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  waveCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(167, 139, 250, 0.2)',
    borderWidth: 2,
    borderColor: 'rgba(167, 139, 250, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  waveCircleSpeaking: {
    borderColor: '#6EE7B7',
    backgroundColor: 'rgba(110, 231, 183, 0.15)',
    shadowColor: '#6EE7B7',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 20,
    elevation: 10,
  },
  waveCircleThinking: {
    borderColor: '#FBBF24',
    backgroundColor: 'rgba(251, 191, 36, 0.1)',
  },
  statusText: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.7)',
    marginBottom: 8,
    textAlign: 'center',
  },
  thinkingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  thinkingText: {
    fontSize: 13,
    color: '#FBBF24',
  },
  cursor: {
    fontSize: 15,
    color: '#A78BFA',
    opacity: 0.8,
  },
  aiSpeechText: {
    fontSize: 15,
    color: '#E2E8F0',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 16,
  },

  // ── 波形动画 ──
  waveformContainer: {
    width: 160,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  waveformRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    height: 64,
  },
  waveformBar: {
    width: 3,
    borderRadius: 2,
    minHeight: 4,
  },

  // ── 对话预览 ──
  chatPreviewArea: {
    maxHeight: 180,
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  chatScroll: {
    flex: 1,
  },
  chatScrollContent: {
    paddingVertical: 8,
  },
  chatBubble: {
    maxWidth: '80%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    marginBottom: 8,
  },
  chatBubbleAI: {
    backgroundColor: 'rgba(167, 139, 250, 0.15)',
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 4,
  },
  chatBubbleUser: {
    backgroundColor: 'rgba(110, 231, 183, 0.15)',
    alignSelf: 'flex-end',
    borderBottomRightRadius: 4,
  },
  chatBubbleText: {
    fontSize: 14,
    lineHeight: 20,
  },
  chatBubbleTextAI: {
    color: '#E2E8F0',
  },
  chatBubbleTextUser: {
    color: '#D1FAE5',
  },

  // ── 底部控制区 ──
  bottomArea: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#A78BFA',
    paddingVertical: 16,
    borderRadius: 16,
    gap: 10,
  },
  startButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#fff',
  },
  activeControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  endButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EF4444',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 14,
    gap: 8,
    flex: 1,
  },
  endButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },

  // ── 思考动效 ──
  thinkingContainer: {
    marginTop: 16,
    alignItems: 'center',
  },
  thinkingDots: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    height: 32,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FBBF24',
  },

  // ── Toast ──
  toast: {
    position: 'absolute',
    bottom: 120,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(16, 185, 129, 0.95)',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 100,
  },
  toastText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
    textAlign: 'center',
    lineHeight: 22,
  },
});
