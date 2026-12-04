import { Feather } from '@expo/vector-icons';
import React, { useId } from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

/** Original soft-clay objects: shared upper-left light, bevel and contact shadow. */
export function ClayIcon({ name = 'book', size = 48, color, style, ...rest }: React.ComponentProps<typeof Feather>) {
  const id = useId().replace(/:/g, '');
  const key = String(name);
  const kind = /camera|image/.test(key) ? 'camera' : /mic|volume|headphones/.test(key) ? 'mic' : /search/.test(key) ? 'search' : /book|file|edit/.test(key) ? 'book' : /award|trophy/.test(key) ? 'trophy' : /star|sun/.test(key) ? 'star' : /zap|fire|trending/.test(key) ? 'flame' : /target|crosshair/.test(key) ? 'target' : /map|compass|globe/.test(key) ? 'map' : /message/.test(key) ? 'chat' : /calendar|clock/.test(key) ? 'calendar' : /home/.test(key) ? 'home' : /smile|heart/.test(key) ? 'heart' : '';
  if (!kind || Number(size) < 22) return <Feather name={name} size={size} color={color} style={style} {...rest} />;
  const tones = kind === 'camera' || kind === 'map' ? ['#B1EBDE', '#408D85'] : kind === 'trophy' || kind === 'star' || kind === 'calendar' ? ['#FFE9A1', '#D39832'] : kind === 'flame' || kind === 'heart' ? ['#FFC6C3', '#D57589'] : kind === 'search' ? ['#C3E6FF', '#649BC5'] : ['#D8C8FF', '#8964CF'];
  const fill = `url(#${id})`;
  const stroke = '#FFFFFF';
  return <Svg width={size} height={size} viewBox="0 0 80 80" style={style as StyleProp<ViewStyle>} accessibilityLabel={`${key} · 原创软陶物件`}>
    <Defs><LinearGradient id={id} x1="0" y1="0" x2="0.8" y2="1"><Stop stopColor={tones[0]} /><Stop offset="1" stopColor={tones[1]} /></LinearGradient><LinearGradient id={`${id}p`} x1="0" y1="0" x2="0" y2="1"><Stop stopColor="#FFFFFF" /><Stop offset="1" stopColor="#EDE5FF" /></LinearGradient></Defs>
    <Ellipse cx="40" cy="69" rx="26" ry="5" fill="#66518F" opacity="0.13" />
    <G strokeLinecap="round" strokeLinejoin="round">
      {kind === 'book' && <><Rect x="15" y="12" width="49" height="51" rx="12" fill={fill} /><Path d="M25 17v39c10-4 19-4 29 0V17c-10-4-19-4-29 0" fill={`url(#${id}p)`} /><Path d="M40 19v34M30 27h5m10 0h4M30 35h5m10 0h4" stroke="#9673CB" strokeWidth="3" /><Path d="M21 19v34" stroke={stroke} strokeWidth="3" opacity="0.6" /></>}
      {kind === 'camera' && <><Rect x="12" y="23" width="57" height="38" rx="12" fill={fill} /><Rect x="24" y="15" width="23" height="17" rx="6" fill={fill} /><Circle cx="40" cy="42" r="16" fill="#EFFBF9" /><Circle cx="40" cy="42" r="11" fill="#547A92" /><Circle cx="37" cy="38" r="4" fill="#B9E5F6" /><Rect x="56" y="29" width="7" height="4" rx="2" fill={stroke} /><Path d="M18 33v14" stroke={stroke} strokeWidth="3" opacity="0.6" /></>}
      {kind === 'mic' && <><Rect x="28" y="10" width="25" height="39" rx="13" fill={fill} /><Path d="M21 37v5a19 19 0 0 0 38 0v-5M40 61v7m-11 0h23" fill="none" stroke="#8F77BB" strokeWidth="6" /><Path d="M34 19v13" stroke={stroke} strokeWidth="4" opacity="0.7" /><Path d="M42 23h5m-5 8h5" stroke="#AA8FD7" strokeWidth="3" /></>}
      {kind === 'search' && <><Path d="m50 51 15 15" stroke="#8A75B9" strokeWidth="12" /><Circle cx="34" cy="33" r="23" fill={fill} /><Circle cx="34" cy="33" r="16" fill="#EFF8FF" /><Path d="M24 33a10 10 0 0 1 11-10" stroke={stroke} strokeWidth="5" fill="none" /></>}
      {kind === 'trophy' && <><Path d="M22 22H13v9c0 10 9 13 17 13m27-22h10v9c0 10-9 13-17 13" fill="none" stroke="#DFAE50" strokeWidth="7" /><Path d="M23 15h34v19c0 25-34 25-34 0z" fill={fill} /><Path d="M40 52v11m-12 4h24" stroke="#D6A343" strokeWidth="7" /><Path d="M29 22v13" stroke={stroke} strokeWidth="4" opacity="0.7" /><Path d="m40 25 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#FFF7D7" /></>}
      {kind === 'star' && <Path d="m40 9 10 18 21 4-15 16 2 22-18-10-19 10 3-22L9 31l22-4z" fill={fill} stroke="#FFEFC4" strokeWidth="3" />}
      {kind === 'flame' && <><Path d="M43 8c5 21 23 24 20 43-4 26-48 24-47-2 0-13 12-19 13-32 5 4 7 9 7 15 8-7 7-15 7-24" fill={fill} /><Path d="M40 39c4 10 13 12 10 20-4 12-22 6-19-5 1-6 6-8 9-15" fill="#FFF0B1" /></>}
      {kind === 'target' && <><Circle cx="39" cy="40" r="28" fill={fill} /><Circle cx="39" cy="40" r="20" fill="#FFF7FC" /><Circle cx="39" cy="40" r="12" fill="#DFA7BD" /><Path d="m40 39 22-24m-5 1 7-6 1 10" stroke="#8B6BC4" strokeWidth="5" fill="none" /></>}
      {kind === 'map' && <><Path d="m12 20 18-7 22 8 16-7v45l-16 7-22-8-18 7z" fill={fill} /><Path d="M30 16v40m22-32v38" stroke="#EFFEF9" strokeWidth="3" /><Path d="M46 29c0-13-19-13-19 0 0 8 10 17 10 17s9-9 9-17" fill="#B59CDB" /><Circle cx="37" cy="28" r="4" fill="#FFFFFF" /></>}
      {kind === 'chat' && <><Path d="M13 25c0-17 54-17 54 0v21c0 12-22 12-33 12L19 69l3-13c-9-2-9-8-9-15z" fill={fill} /><Circle cx="28" cy="36" r="4" fill="#FFFFFF" /><Circle cx="41" cy="36" r="4" fill="#FFFFFF" /><Circle cx="54" cy="36" r="4" fill="#FFFFFF" /><Path d="M20 24c5-6 10-7 17-7" stroke={stroke} strokeWidth="3" opacity="0.6" /></>}
      {kind === 'calendar' && <><Rect x="15" y="17" width="51" height="48" rx="12" fill={fill} /><Rect x="21" y="32" width="39" height="27" rx="6" fill="#FFFBED" /><Path d="M28 13v13m25-13v13" stroke="#B695D7" strokeWidth="6" /><Path d="m29 44 7 6 14-11" stroke="#A77D37" strokeWidth="5" fill="none" /></>}
      {kind === 'home' && <><Path d="m12 35 28-24 28 24" fill="none" stroke="#B398E4" strokeWidth="12" /><Path d="M20 34v25q0 7 8 7h25q8 0 8-7V34L40 17z" fill={fill} /><Rect x="33" y="43" width="15" height="23" rx="7" fill="#F9F5FF" /></>}
      {kind === 'heart' && <Path d="M40 65S8 48 12 28c3-17 23-18 28-5 8-16 29-10 29 5 0 18-29 37-29 37" fill={fill} />}
    </G>
  </Svg>;
}

export function ClayLogo({ size = 80 }: { size?: number }) { return <ClayIcon name="book-open" size={size} />; }
