import { Feather as LegacyFeather } from '@expo/vector-icons';
import React, { createContext, useContext } from 'react';
import * as RN from 'react-native';
import { ClayIcon } from './ClayIcon';

export const MACARON = {
  background: '#F5F3FA', surface: '#FFFFFF', ink: '#343044', muted: '#686176',
  primary: '#7050AE', primaryEdge: '#604097', lavender: '#EAE2F8',
  mint: '#DDF3EB', peach: '#FFE8DC', yellow: '#FFF1C9', blue: '#E1EFFB',
  outline: '#E4DEED', white: '#FFFFFF', error: '#A33150', success: '#286756',
} as const;
const M = MACARON;
const inkContext = createContext<string>(M.ink);
const dark = ['#000', '#000000', '#1a1a1a', '#1e1e1e', '#222', '#222222', '#262626', '#2a2a2a', '#333', '#333333', '#3d3d3d'];
export function macaronColor(value: string, role = 'color', foreground: string = M.ink): string {
  const c = value.toLowerCase();
  if (role === 'backgroundColor') {
    if (dark.includes(c) || /^rgba\(255,\s*255,\s*255,/.test(c)) return M.surface;
    if (['#fff', '#ffffff'].includes(c)) return M.surface;
    if (/^rgba\(0,\s*0,\s*0,/.test(c)) return value;
    if (/^rgba/.test(c) || /^(#ff|#fbb|#a78|#6ee|#87c|#4a9|#34c|#90e|#44d)/.test(c)) return M.lavender;
    return value;
  }
  if (/border/i.test(role)) return M.outline;
  if (['transparent'].includes(c)) return value;
  if (/^rgba/.test(c) || ['#ccc', '#cccccc', '#bbb', '#bbbbbb', '#aaa', '#aaaaaa', '#999', '#999999', '#888', '#888888', '#777', '#666', '#666666', '#555', '#555555'].includes(c)) return foreground === M.white ? M.white : M.muted;
  if (['#fff', '#ffffff', '#ecedee', '#e2e8f0'].includes(c) || dark.includes(c)) return foreground;
  if (/^(#ff|#fbb|#a78|#6ee|#87c|#4a|#34c|#90e|#44d|#d1fa)/.test(c)) return foreground === M.white ? M.white : M.primary;
  return value;
}
const actionNames = /^(mainBtn|startButton|searchButton|detailButton|primaryBtn|nextBtn|retryBtn|sendCodeBtn|submitBtn|codeBtn|recordBtn|reRecordBtn|closeBtn|closeButton|loginBtn|registerBtn|saveBtn|bindBtn|unlockBtn|sendBtn)$/;
const sheet = (styles: Record<string, object>) => {
  const out: Record<string, object> = {};
  for (const [name, raw] of Object.entries(styles)) {
    const s = { ...raw } as Record<string, unknown>;
    for (const [k, v] of Object.entries(s)) if (typeof v === 'string' && /color$/i.test(k)) s[k] = macaronColor(v, k);
    if (/^(container|safeArea|safeContainer|screen)$/.test(name)) s.backgroundColor = M.background;
    if (/card|menuCard|profileSection|coreSection|resultContainer|summaryCard|inputWrapper|modalContent|chatBubble|msgBubble/i.test(name) && 'backgroundColor' in s) Object.assign(s, { backgroundColor: M.surface, borderRadius: 26, borderColor: M.white, borderWidth: 1, shadowColor: '#8B77AF', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.09, shadowRadius: 16, elevation: 2 });
    if (/iconBg|iconWrap|iconCircle/.test(name)) Object.assign(s, { borderRadius: 18, backgroundColor: M.lavender });
    if (/^(progressBarFill|miniProgressFill|progressFill)$/.test(name)) s.backgroundColor = M.primary;
    if (/progress.*(Bg|Track)$/i.test(name)) s.backgroundColor = M.lavender;
    if (/^(title|headerTitle|pageTitle|sectionTitle)$/.test(name)) Object.assign(s, { color: M.ink, fontWeight: '700' });
    if (actionNames.test(name)) Object.assign(s, { backgroundColor: M.primary, borderRadius: 28, borderWidth: 0, shadowColor: '#7050AE', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.16, shadowRadius: 9 });
    if (/^(mainBtnText|startButtonText|searchButtonText|detailButtonText|primaryBtnText|nextBtnText|retryBtnText|sendCodeBtnText|submitBtnText|codeBtnText|recordBtnText|closeBtnText|closeButtonText|loginBtnText|registerBtnText|saveBtnText|bindBtnText|unlockBtnText)$/.test(name)) s.color = M.white;
    if (/badgeItem/.test(name)) Object.assign(s, { backgroundColor: M.surface, borderRadius: 24, opacity: 1, borderColor: M.outline });
    if (/badgeName/.test(name)) Object.assign(s, { color: M.ink, fontSize: 13 });
    if (/unlockTopBar/.test(name)) s.backgroundColor = M.yellow;
    if (name === 'profileSection') Object.assign(s, { backgroundColor: M.mint, borderRadius: 28, marginHorizontal: 20, paddingVertical: 24, marginTop: 14 });
    if (name === 'sectionTitle') Object.assign(s, { fontSize: 18, letterSpacing: 0 });
    if (name === 'divider') s.backgroundColor = M.outline;
    if ('shadowOpacity' in s && !actionNames.test(name)) Object.assign(s, { shadowColor: '#8B77AF', shadowOpacity: 0.09, shadowRadius: 16 });
    out[name] = s;
  }
  return RN.StyleSheet.create(out);
};
export const MacaronStyleSheet = { ...RN.StyleSheet, create: sheet } as typeof RN.StyleSheet;
export const CameraStyleSheet = { ...RN.StyleSheet, create: (styles: Record<string, object>) => {
  const result = sheet(styles) as Record<string, object>;
  for (const name of ['container', 'previewContainer', 'previewControlsBar']) if (styles[name]) result[name] = { ...result[name], backgroundColor: '#000000' };
  return result;
} } as typeof RN.StyleSheet;

function mapped(style: RN.StyleProp<RN.ViewStyle | RN.TextStyle>, text: boolean, foreground: string) {
  const s = { ...RN.StyleSheet.flatten(style) } as Record<string, unknown>;
  for (const [k, v] of Object.entries(s)) if (typeof v === 'string' && /color$/i.test(k)) {
    // Already-semantic colors must not be mapped for a second time.
    if (text && foreground === M.white && k === 'color') { s[k] = M.white; continue; }
    if (text && (v === '#FFFFFF' || v === '#fff')) { s[k] = foreground; continue; }
    if (Object.values(M).includes(v as never) || v === '#000000') continue;
    s[k] = macaronColor(v, k, foreground);
  }
  if (text && !s.color) s.color = foreground;
  return s;
}
function wrap<P extends { style?: RN.StyleProp<RN.ViewStyle>; children?: React.ReactNode }>(Component: React.ComponentType<P>) {
  return function MacaronSurface(props: P) {
    const inherited = useContext(inkContext);
    const style = mapped(props.style, false, inherited);
    const fg = style.backgroundColor === '#000000' || style.backgroundColor === M.primary || style.backgroundColor === M.primaryEdge ? M.white : style.backgroundColor ? M.ink : inherited;
    return <inkContext.Provider value={fg}><Component {...props} style={style as P['style']} /></inkContext.Provider>;
  };
}
export const View = wrap(RN.View);
export const TouchableOpacity = wrap(RN.TouchableOpacity);
export type ScrollViewHandle = RN.ScrollView;
export const ScrollView = React.forwardRef<RN.ScrollView, RN.ScrollViewProps>(function MacaronScroll(props, ref) { return <RN.ScrollView {...props} ref={ref} />; });
export function Text(props: RN.TextProps) { const fg = useContext(inkContext); return <RN.Text {...props} style={mapped(props.style, true, fg) as RN.TextStyle} />; }
export type TextInputHandle = RN.TextInput;
export const TextInput = React.forwardRef<RN.TextInput, RN.TextInputProps>(function MacaronInput(props, ref) { const fg = useContext(inkContext); return <RN.TextInput {...props} ref={ref} placeholderTextColor={M.muted} selectionColor={M.primary} style={mapped(props.style, true, fg) as RN.TextStyle} />; });
export function ActivityIndicator(props: RN.ActivityIndicatorProps) { return <RN.ActivityIndicator {...props} color={M.primary} />; }
function Icon(props: React.ComponentProps<typeof LegacyFeather>) { const fg = useContext(inkContext); return <ClayIcon {...props} color={props.color ? macaronColor(String(props.color), 'color', fg) : fg} />; }
export const Feather = Object.assign(Icon, { glyphMap: LegacyFeather.glyphMap });
export const Animated = { ...RN.Animated, View: wrap(RN.Animated.View) };
export function ThemedView(props: RN.ViewProps) { return <View {...props} />; }
export function ThemedText({ type, ...props }: RN.TextProps & { type?: string }) { return <Text {...props} style={[type === 'title' ? { fontSize: 24, fontWeight: '700' } : { fontSize: 16 }, props.style]} />; }
