import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

export const VOICE_WAVE_RED = '#E60012';
export function voiceHeartPath(levels: number[], heartSlots: number[] = []) {
  const samples = Array.from({ length: 8 }, (_, i) => {
    const group = levels.slice(i * 4, i * 4 + 4);
    return Math.max(0, ...group.filter(Number.isFinite).map(value => Math.min(1, value)));
  });
  let d = 'M0 52';
  samples.forEach((level, i) => {
    const x = i * 40;
    const amplitude = level > 0.025 ? Math.min(39, (5 + Math.pow(level, 0.7) * 30) * [0.56, 1.1, 0.72, 1.2, 0.63, 0.94, 0.78, 1.14][i]) : 0;
    if (!amplitude) {
      d += ` L${x + 40} 52`;
      return;
    }
    if (heartSlots[i] && level > 0.08) {
      // The heart is part of this single stroke, entered and exited through the wave.
      const center = heartSlots[i] === 1 ? 38 : heartSlots[i] === 2 ? 51 : 64;
      const top = center - 12;
      d += ` C${x+5} 52 ${x+6} ${center} ${x+9} ${center}`;
      d += ` C${x+5} ${top+3} ${x+12} ${top-2} ${x+17} ${top+5}`;
      d += ` C${x+22} ${top-2} ${x+29} ${top+3} ${x+25} ${center}`;
      d += ` L${x+17} ${center+13} L${x+9} ${center}`;
      d += ` C${x+12} ${center+4} ${x+15} ${center+9} ${x+17} ${center+13}`;
      d += ` C${x+23} ${center+5} ${x+27} 52 ${x+40} 52`;
      return;
    }
    const peak = 52 - amplitude;
    const trough = 52 + amplitude * [0.28, 0.45, 0.34, 0.52, 0.38, 0.49, 0.31, 0.44][i];
    d += ` C${x+7} 52 ${x+12} ${52-amplitude*0.67} ${x+17} ${peak}`;
    d += ` C${x+21} ${peak+amplitude*0.7} ${x+22} ${trough} ${x+26} ${trough}`;
    d += ` C${x+31} ${trough} ${x+34} 52 ${x+40} 52`;
  });
  return d;
}
/** RTC volume drives the wave; rare heart crests travel with its samples. */
export function HeartVoiceWave({ levels, speaking }: { levels: number[]; speaking: boolean }) {
  const [heartSlots, setHeartSlots] = useState<number[]>(Array(8).fill(0));
  const [dashOffset, setDashOffset] = useState(0);
  const sampleCount = useRef(0);
  const lastHeartAt = useRef(0);
  useEffect(() => {
    if (speaking) return;
    const timer = setInterval(() => setDashOffset(offset => (offset + 1) % 8), 80);
    return () => clearInterval(timer);
  }, [speaking]);
  useEffect(() => {
    if (!speaking) {
      sampleCount.current = 0;
      setHeartSlots(Array(8).fill(0));
      return;
    }
    sampleCount.current += 1;
    if (sampleCount.current % 4 !== 0) return;
    const now = Date.now();
    const audible = Math.max(0, ...levels.slice(0, 8)) > 0.12;
    const heart = audible && now - lastHeartAt.current >= 2000 && Math.random() < 0.45;
    if (heart) lastHeartAt.current = now;
    setHeartSlots(previous => [heart ? 1 + Math.floor(Math.random() * 3) : 0, ...previous.slice(0, -1)]);
  }, [levels, speaking]);
  return <View style={s.frame} testID="heart-voice-wave" accessible accessibilityRole="image" accessibilityLabel="AI语音波形，偶尔出现爱心形状的波峰">
    <Svg width="100%" height={100} viewBox="0 0 320 100">
      <Path d={voiceHeartPath(levels, speaking ? heartSlots : [])} fill="none" stroke={VOICE_WAVE_RED} strokeWidth={2} strokeDasharray="4 4" strokeDashoffset={dashOffset} strokeLinejoin="miter" strokeLinecap="butt" />
    </Svg>
  </View>;
}
const s = StyleSheet.create({ frame: { width: '100%', maxWidth: 360, height: 100, alignSelf: 'center', justifyContent: 'center' } });
