import { HERITAGE as H } from '@/services/AppearanceContext';
import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

/** Original local vector artwork: no downloaded assets, fonts, or brand characters. */
export function MistyCompanion({ size = 132, kind = 'cat' }: { size?: number; kind?: 'cat' | 'fox' | 'books' | 'plant' }) {
  return <View pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexShrink: 1, maxWidth: '100%' }}>
    <Svg width={size} height={size} viewBox="0 0 160 160" accessibilityLabel="misty-explorer-artwork-v5">
      <Path d="M13 112 Q-2 82 19 57 Q28 4 79 17 Q126 0 144 49 Q169 86 143 119 Q93 154 38 136Z" fill={H.illustrationBlue} />
      <Path d="M11 42 Q32 12 64 26 M117 131 Q150 127 149 100" stroke={H.illustrationLight} strokeWidth="2" strokeDasharray="3 6" fill="none" strokeLinecap="round" />
      <Path d="M133 20 Q134 31 145 32 Q134 33 133 44 Q132 33 121 32 Q132 31 133 20 M25 115 Q26 123 34 124 Q26 125 25 133 Q24 125 16 124 Q24 123 25 115" fill={H.gold} />
      {kind === 'fox' ? <G>
        <Path d="M51 63 Q42 31 76 28 Q107 28 112 57 L103 72Z" fill="#25395C" />
        <Circle cx="80" cy="60" r="27" fill="#F2BD91" />
        <Path d="M53 51 Q77 57 101 37 Q83 16 61 35Z" fill="#25395C" />
        <Path d="M59 87 Q80 78 99 88 L116 129 Q81 149 44 129Z" fill={H.gold} />
        <Path d="M55 95 L34 106 L25 89 M101 96 L124 73" stroke="#F2BD91" strokeWidth="13" strokeLinecap="round" fill="none" />
        <Path d="M125 77 L135 61 L126 54 L114 68Z" fill="#E89B60" />
        <Path d="M59 130 L55 148 M98 130 L105 148" stroke="#25395C" strokeWidth="13" strokeLinecap="round" />
        <Circle cx="72" cy="61" r="2.5" fill="#25395C" /><Circle cx="90" cy="61" r="2.5" fill="#25395C" /><Path d="M75 73 Q81 78 88 71" stroke="#854033" strokeWidth="2" fill="none" />
      </G> : kind === 'books' ? <G>
        <Path d="M30 58 Q55 44 80 58 Q105 44 130 58 V118 Q104 105 80 121 Q56 105 30 118Z" fill="#FFF3D9" />
        <Path d="M80 59 V116 M41 71 H65 M96 71 H119 M41 81 H65 M96 81 H119" stroke="#637FAE" strokeWidth="3" strokeLinecap="round" />
        <Path d="M30 78 V65 Q30 23 80 23 Q130 23 130 65 V78" fill="none" stroke={H.gold} strokeWidth="12" strokeLinecap="round" />
        <Rect x="17" y="69" width="22" height="35" rx="10" fill="#E89B60" /><Rect x="121" y="69" width="22" height="35" rx="10" fill="#E89B60" />
        <Rect x="39" y="126" width="84" height="12" rx="6" fill={H.gold} />
      </G> : kind === 'plant' ? <G>
        <Rect x="36" y="69" width="91" height="66" rx="17" fill="#E89B60" />
        <Rect x="29" y="58" width="105" height="24" rx="10" fill={H.gold} />
        <Path d="M81 58 Q43 52 49 33 Q66 19 81 58 Q90 20 109 32 Q123 52 81 58 V133" fill="none" stroke="#FFF3D9" strokeWidth="9" strokeLinecap="round" />
        <Circle cx="59" cy="100" r="3" fill="#743411" /><Circle cx="105" cy="100" r="3" fill="#743411" /><Path d="M65 113 Q82 128 99 113" stroke="#743411" strokeWidth="3" fill="none" strokeLinecap="round" />
      </G> : <G>
        <Path d="M81 42 V27" stroke={H.gold} strokeWidth="5" /><Circle cx="81" cy="23" r="7" fill={H.gold} />
        <Rect x="37" y="42" width="88" height="66" rx="26" fill="#A9C9E9" />
        <Rect x="48" y="55" width="66" height="39" rx="16" fill="#25395C" />
        <Circle cx="65" cy="71" r="5" fill={H.gold} /><Circle cx="98" cy="71" r="5" fill={H.gold} /><Path d="M72 83 Q81 90 90 83" stroke="#FFF3D9" strokeWidth="3" fill="none" strokeLinecap="round" />
        <Rect x="54" y="112" width="55" height="25" rx="12" fill="#E89B60" />
        <Path d="M47 117 L31 130 M115 117 L133 104 M65 137 L60 148 M98 137 L104 148" stroke="#A9C9E9" strokeWidth="9" strokeLinecap="round" />
        <Ellipse cx="81" cy="149" rx="41" ry="5" fill="#25395C" opacity="0.25" />
      </G>}
      <Circle cx="17" cy="72" r="3" fill="#FFF3D9" /><Circle cx="145" cy="88" r="3" fill={H.gold} />
    </Svg>
  </View>;
}

export function MistyWave({ color = H.navigation }: { color?: string }) {
  return <Svg pointerEvents="none" accessible={false} width="100%" height={28} viewBox="0 0 360 28" preserveAspectRatio="none"><Path d="M0 15 Q30 0 60 15 T120 15 T180 15 T240 15 T300 15 T360 15 V28 H0Z" fill={color} /></Svg>;
}
