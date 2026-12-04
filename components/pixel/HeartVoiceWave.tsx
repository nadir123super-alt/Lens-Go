import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';

export const VOICE_WAVE_RED = '#E60012';
export function voiceHeartPath(levels: number[]) {
  const samples = Array.from({ length: 8 }, (_, i) => {
    const group = levels.slice(i * 4, i * 4 + 4);
    return Math.max(0, ...group.filter(Number.isFinite).map(value => Math.min(1, value)));
  });
  let d = 'M0 52';
  samples.forEach((level, i) => {
    const x = i * 40;
    const a = level > 0.025 ? Math.round((4 + Math.pow(level, 0.7) * 28) / 2) * 2 : 0;
    const small = Math.round(a / 6) * 2, low = Math.round(a / 3) * 2;
    d += ` H${x+10} V${52-small} H${x+14} V${52+small} H${x+18} V${52-a} H${x+22} V${52+low} H${x+26} V52 H${x+40}`;
  });
  return d;
}
const heart = 'M-10 0H-4V2H0V0H6V2H10V8H8V10H6V12H4V14H2V16H0V18H-2V16H-4V14H-6V12H-8V10H-10V8H-12V2H-10Z';
/** Responds to actual RTC volume; no random emotion inference or fabricated beats. */
export function HeartVoiceWave({ levels }: { levels: number[] }) {
  const latest = Math.max(0, Math.min(1, levels.at(-1) || 0));
  return <View style={s.frame} testID="heart-voice-wave" accessible accessibilityRole="image" accessibilityLabel="AI语音爱心波形，倾听时保持直线">
    <Svg width="100%" height={100} viewBox="0 0 320 100">
      <Path d={voiceHeartPath(levels)} fill="none" stroke={VOICE_WAVE_RED} strokeWidth={2} strokeDasharray="4 4" strokeLinejoin="miter" strokeLinecap="butt" />
      <G transform={`translate(84 ${43-Math.round(latest)*2})`}><Path d={heart} fill={VOICE_WAVE_RED} /></G>
      <G transform={`translate(233 ${45-Math.round(latest)*2}) scale(0.5)`}><Path d={heart} fill={VOICE_WAVE_RED} /></G>
      <G transform={`translate(109 ${22-Math.round(latest*2)*2}) scale(0.5)`}><Path d={heart} fill={VOICE_WAVE_RED} /></G>
      <G transform={`translate(266 ${28-Math.round(latest)*2}) scale(0.5)`}><Path d={heart} fill={VOICE_WAVE_RED} /></G>
    </Svg>
  </View>;
}
const s = StyleSheet.create({ frame: { width: '100%', maxWidth: 360, height: 100, alignSelf: 'center', justifyContent: 'center' } });
