import { PixelPanelTrim, type PixelPanelKind } from './PixelPanelTrim';
import { Feather as LegacyFeather, Ionicons as LegacyIonicons } from '@expo/vector-icons';
import React, { createContext, useContext } from 'react';
import * as RN from 'react-native';
import { PixelIcon, PixelIonicon } from './CottageIcons';
import { PIXEL, PIXEL_TONES } from './CottageTheme';
import {cottagePageStyles} from './CottagePageStyles';
export { PIXEL } from './CottageTheme';
const M = PIXEL;
const inkContext = createContext<string>(M.ink);
const dark = ['#000', '#000000', '#1a1a1a', '#1e1e1e', '#222', '#222222', '#262626', '#2a2a2a', '#333', '#333333', '#3d3d3d'];
const palette = new Set(Object.values(M).map(color => color.toLowerCase()));
const legacy: Record<string, string> = { '#fff3d7': M.background, '#fffcf0': M.surface, '#443529': M.ink, '#75604d': M.muted, '#466d42': M.primary, '#315934': M.primaryInk, '#2f4b32': M.primaryEdge, '#ddeab4': M.leaf, '#d0b58a': M.outline, '#fffbef': M.white, '#a1443c': M.error, '#c18a43': M.wood, '#f7e3b5': M.cream, '#3f6d43': M.green, '#2e4d35': M.greenEdge, '#d2e9f5': M.sky, '#2e6384': M.skyInk, '#ffdbb9': M.peach, '#995238': M.peachInk, '#ffe69b': M.gold, '#78551c': M.goldInk, '#f7cfd5': M.rose, '#974658': M.roseInk, '#e7d9f2': M.purple, '#674a83': M.purpleInk, '#deebbf': M.selected, '#856037': M.warmEdge, '#f2f7f2': M.background, '#283f3a': M.ink, '#566b62': M.muted, '#27685f': M.primary, '#1e514a': M.primaryEdge, '#d8eee4': M.leaf, '#a8c0b2': M.outline, '#bba17f': M.wood, '#c4e0d2': M.leaf };
function family(value: string) {
  const hex = value.match(/^#([\da-f]{6})(?:[\da-f]{2})?$/i);
  const rgba = value.match(/^rgba?\(\s*([\d.]+),\s*([\d.]+),\s*([\d.]+)/i);
  const rgb = hex ? [0, 2, 4].map(i => parseInt(hex[1].slice(i, i + 2), 16) / 255) : rgba ? rgba.slice(1, 4).map(v => Number(v) / 255) : null;
  if (!rgb) return { surface: M.cream, ink: M.primaryInk };
  const [r, g, b] = rgb, max = Math.max(...rgb), min = Math.min(...rgb), delta = max - min;
  if (delta < 0.08) return { surface: M.cream, ink: M.muted };
  let hue = (max === r ? (g - b) / delta % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4) * 60;
  if (hue < 0) hue += 360;
  if (hue < 20 || hue >= 330) return { surface: M.rose, ink: M.primaryInk };
  if (hue < 42) return { surface: M.peach, ink: M.peachInk };
  if (hue < 75) return { surface: M.gold, ink: M.goldInk };
  if (hue < 170) return { surface: M.leaf, ink: M.green };
  if (hue < 265) return { surface: M.sky, ink: M.skyInk };
  return { surface: M.purple, ink: M.purpleInk };
}
export function pixelColor(value: string, role = 'color', foreground: string = M.ink): string {
  const c = value.toLowerCase();
  if (c === 'transparent') return value;
  if (legacy[c]) return role === 'color' && c === '#27685f' ? M.primaryInk : legacy[c];
  if (palette.has(c)) return value;
  if (role === 'backgroundColor') {
    if (dark.includes(c) || /^rgba\(255,\s*255,\s*255,/.test(c)) return M.surface;
    if (['#fff', '#ffffff'].includes(c)) return M.surface;
    if (/^rgba\(0,\s*0,\s*0,/.test(c)) return value;
    return family(value).surface;
  }
  if (/border/i.test(role)) return M.outline;
  if (/^rgba/.test(c) || ['#ccc', '#cccccc', '#bbb', '#bbbbbb', '#aaa', '#aaaaaa', '#999', '#999999', '#888', '#888888', '#777', '#666', '#666666', '#555', '#555555'].includes(c)) return foreground === M.white ? M.white : M.muted;
  if (['#fff', '#ffffff', '#ecedee', '#e2e8f0'].includes(c) || dark.includes(c)) return foreground;
  return foreground === M.white ? M.white : family(value).ink;
}
const actionNames = /^(mainBtn|startButton|searchButton|detailButton|primaryBtn|nextBtn|retryBtn|retryButton|sendCodeBtn|submitBtn|codeBtn|recordBtn|reRecordBtn|closeBtn|closeButton|loginBtn|registerBtn|saveBtn|bindBtn|unlockBtn|sendBtn|emptyBtn|permissionButton)$/;
function pageTone(page: string) {
  if (/practice|evaluation/.test(page)) return PIXEL_TONES.practice;
  if (/ai-conversation|oral-history/.test(page)) return PIXEL_TONES.conversation;
  if (/vocabulary|word-detail/.test(page)) return PIXEL_TONES.vocabulary;
  if (/search|achievement/.test(page)) return PIXEL_TONES.search;
  if (/settings|login|register|bind-|nickname/.test(page)) return PIXEL_TONES.settings;
  return { surface: M.cream, ink: M.primaryInk };
}
const woodActions = /^(mainBtn|startButton|searchButton|detailButton|primaryBtn|nextBtn|retryBtn|retryButton|sendCodeBtn|submitBtn|codeBtn|reRecordBtn|loginBtn|registerBtn|saveBtn|bindBtn|unlockBtn|sendBtn|emptyBtn|permissionButton|dockActionBtn|endButton)$/;
const panelStyles = new WeakMap<object, PixelPanelKind>();
function panelKind(style: unknown): PixelPanelKind | undefined {
  if (Array.isArray(style)) {
    for (const item of style) { const kind = panelKind(item); if (kind) return kind; }
  } else if (style && typeof style === 'object') return panelStyles.get(style);
}
const sheet = (styles: Record<string, object>, page = '') => {
  const out: Record<string, object> = {};
  const tone = pageTone(page);
  for (const [name, raw] of Object.entries(styles)) {
    const s = { ...raw } as Record<string, unknown>;
    for (const [k, v] of Object.entries(s)) if (typeof v === 'string' && /color$/i.test(k)) s[k] = pixelColor(v, k);
    if (/^(container|safeArea|safeContainer|screen)$/.test(name)) s.backgroundColor = M.background;
    if (/card|menuCard|profileSection|coreSection|resultContainer|summaryCard|inputWrapper|modalContent|chatBubble|msgBubble/i.test(name) && 'backgroundColor' in s) Object.assign(s, { backgroundColor: M.surface, borderRadius: 0, borderColor: M.outline, borderWidth: 1 });
    if (/iconBg|iconWrap|iconCircle/.test(name)) Object.assign(s, { borderRadius: 2, backgroundColor: M.gold });
    if (/^(progressBarFill|miniProgressFill|progressFill|modalProgressFill|volumeFill)$/.test(name)) s.backgroundColor = M.green;
    if (/progress.*(Bg|Track)$/i.test(name)) s.backgroundColor = M.leaf;
    if (/^(title|headerTitle|pageTitle|sectionTitle)$/.test(name)) Object.assign(s, { color: M.ink, fontWeight: '700' });
    Object.assign(s, { shadowOpacity: 0, shadowRadius: 0, elevation: 0 });
    if (actionNames.test(name)) Object.assign(s, { backgroundColor: M.primary, minHeight: 52, borderRadius: 0, borderWidth: 1, borderTopColor: M.selected, borderLeftColor: M.selected, borderRightColor: M.primaryEdge, borderBottomColor: M.primaryEdge, shadowColor: M.primaryEdge, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 0 });
    if (/^(mainBtnText|startButtonText|searchButtonText|detailButtonText|primaryBtnText|nextBtnText|retryBtnText|sendCodeBtnText|submitBtnText|codeBtnText|recordBtnText|closeBtnText|closeButtonText|loginBtnText|registerBtnText|saveBtnText|bindBtnText|unlockBtnText)$/.test(name)) s.color = M.white;
    if (typeof s.fontSize === 'number') { s.fontSize = Math.max(s.fontSize, /label|caption|hint|meta|badge|time|date|count|subtitle/i.test(name) ? 14 : 16); if (typeof s.lineHeight === 'number') s.lineHeight = Math.max(s.lineHeight, Number(s.fontSize) * 1.35); }
    if (/Btn$|Button$/.test(name)) { s.minHeight = Math.max(Number(s.minHeight) || 0, 44); s.minWidth = Math.max(Number(s.minWidth) || 0, 44); }
    if (typeof s.borderRadius === 'number' && s.borderRadius > 2 && !/avatar|Circle|record/i.test(name)) s.borderRadius = 0;
    if (/badgeItem/.test(name)) Object.assign(s, { backgroundColor: M.surface, opacity: 1, borderColor: M.outline });
    if (name === 'profileSection') Object.assign(s, { flexDirection: 'row', flexWrap: 'nowrap', alignItems: 'center', gap: 8, paddingVertical: 8, marginTop: 0, backgroundColor: M.background });
    if (name === 'avatar') Object.assign(s, { width: 48, height: 48 });
    if (name === 'avatarWrap') s.marginBottom = 0;
    if (name === 'userBio') Object.assign(s, { marginTop: 4, marginBottom: 0, fontSize: 14, color: M.muted, textAlign: 'left', alignSelf: 'stretch', flexShrink: 1 });
    if (name === 'userName') Object.assign(s, { fontSize: 20, flexShrink: 1, textAlign: 'left', alignSelf: 'stretch' });
    if (name === 'statsRow') Object.assign(s, { marginTop: 8, marginBottom: 12, gap: 8 });
    if (name === 'sectionBlock') s.marginBottom = 12;
    if (name === 'sectionTitle') Object.assign(s, { fontSize: 18, letterSpacing: 0 });
    if (name === 'cardArea') Object.assign(s, { marginTop: 8, paddingHorizontal: 16 });
    if (name === 'sentenceContainer' || name === 'sentenceContainerLong') s.justifyContent = 'flex-start';
    if (name === 'divider') s.backgroundColor = M.outline;
    if (['searchBar', 'inputWrapper', 'suggestionsContainer'].includes(name)) Object.assign(s, { backgroundColor: M.cream, borderColor: M.outline, borderWidth: 1 });
    if (name === 'header' && 'backgroundColor' in raw) s.backgroundColor = M.cream;
    if (['historyButton', 'soundBtn', 'speakButton', 'speakInlineBtn', 'chatBubbleAI', 'exampleCard', 'definitionBox'].includes(name)) s.backgroundColor = M.sky;
    if (['historyButtonText', 'soundBtnText', 'chatBubbleTextAI'].includes(name)) s.color = M.skyInk;
    if (['sourceDot', 'stageIndicator', 'stageDot', 'scoreBadge', 'gainWarningBadge'].includes(name)) s.backgroundColor = M.peach;
    if (['sourceDotText', 'scoreBadgeText', 'gainWarningText'].includes(name)) s.color = M.peachInk;
    if (['emptyIconWrap', 'logo', 'modalIconWrap', 'categoryTag'].includes(name)) s.backgroundColor = M.gold;
    if (['waveCircle', 'waveCircleSpeaking', 'waveCircleThinking'].includes(name)) Object.assign(s, { backgroundColor: name === 'waveCircleThinking' ? M.gold : M.sky, borderColor: M.skyInk, borderRadius: 0 });
    if (name === 'chatBubbleUser') s.backgroundColor = M.peach;
    if (name === 'chatBubbleTextUser') s.color = M.peachInk;
    if (['stageDotActive', 'recordBtnActive', 'endButton'].includes(name)) s.backgroundColor = name === 'stageDotActive' ? M.green : M.error;
    if (['stageDotTextActive', 'endButtonText'].includes(name)) s.color = M.white;
    if (['deleteBtn', 'logoutBtn'].includes(name)) s.backgroundColor = M.rose;
    if (['deleteText', 'logoutText', 'deleteBtnText'].includes(name)) s.color = M.roseInk;
    if (page && /^(header|topBar|progressContainer)$/.test(name)) Object.assign(s, { backgroundColor: tone.surface, borderBottomColor: M.outline, borderBottomWidth: 1 });
    if (page && /^(headerTitle|topTitle|topBarTitle|pageTitle|sectionTitle)$/.test(name)) s.color = tone.ink;
    if (page && /^(emptyIconWrap|logo|modalIconWrap)$/.test(name)) s.backgroundColor = tone.surface;
    if (page && /^(soundBtn|speakButton|speakInlineBtn|historyButton)$/.test(name)) s.backgroundColor = tone.surface;
    Object.assign(s,cottagePageStyles(page)[name]||{});
    if (woodActions.test(name)) Object.assign(s, { borderColor: M.warmEdge, borderTopColor: M.cream, borderLeftColor: M.cream, borderRightColor: M.wood, borderBottomColor: M.warmEdge });
    out[name] = s;
  }
  const created = RN.StyleSheet.create(out);
  // Register only true panels; never decorate image frames, text or whole pages.
  const names = /^(card|menuCard|coreSection|exampleCard|suggestionItem|resultContainer|summaryCard|unlockCard|noExampleHint|chatPreviewArea)$/;
  for (const [name, style] of Object.entries(created)) {
    if ((names.test(name) || woodActions.test(name)) && typeof style === 'object') panelStyles.set(style, woodActions.test(name) ? 'badge' : /menuCard|unlockCard/.test(name) ? 'sign' : page.includes('index') && name === 'card' ? 'badge' : 'paper');
  }
  return created;
};
type ScopedStyleSheet = typeof RN.StyleSheet & { forPage: (page: string) => typeof RN.StyleSheet };
export const PixelStyleSheet = { ...RN.StyleSheet, create: sheet, forPage: (page: string) => ({ ...RN.StyleSheet, create: (styles: Record<string, object>) => sheet(styles, page) }) } as ScopedStyleSheet;
function cameraSheet(styles: Record<string, object>, page = '') {
  const result = sheet(styles, page) as Record<string, object>;
  for (const name of ['container', 'previewImageArea']) if (styles[name]) result[name] = { ...result[name], backgroundColor: '#000000' };
  return result;
}
export const CameraStyleSheet = { ...RN.StyleSheet, create: cameraSheet, forPage: (page: string) => ({ ...RN.StyleSheet, create: (styles: Record<string, object>) => cameraSheet(styles, page) }) } as ScopedStyleSheet;
function mapped(style: RN.StyleProp<RN.ViewStyle | RN.TextStyle>, text: boolean, foreground: string) {
  const s = { ...RN.StyleSheet.flatten(style) } as Record<string, unknown>;
  for (const [k, v] of Object.entries(s)) if (typeof v === 'string' && /color$/i.test(k)) {
    if (text && foreground === M.white && k === 'color') { s[k] = M.white; continue; }
    if (text && (v === '#FFFFFF' || v === '#fff')) { s[k] = foreground; continue; }
    if (Object.values(M).includes(v as never) || v === '#000000') continue;
    s[k] = pixelColor(v, k, foreground);
  }
  if (text && !s.color) s.color = foreground;
  if (text && !s.fontSize) s.fontSize = 16;
  if (text && typeof s.fontSize === 'number') { s.fontSize = Math.max(s.fontSize, 14); if (typeof s.lineHeight === 'number') s.lineHeight = Math.max(s.lineHeight, Number(s.fontSize) * 1.35); }
  return s;
}
function wrap<P extends { style?: RN.StyleProp<RN.ViewStyle>; children?: React.ReactNode; testID?: string }>(Component: React.ComponentType<P>) {
  return function PixelSurface(props: P) {
    const inherited = useContext(inkContext);
    const style = mapped(props.style, false, inherited);
    const solid = ['#000000', M.primary, M.primaryEdge, M.green, M.greenEdge, M.error, M.skyInk, M.peachInk, M.purpleInk];
    const fg = solid.includes(String(style.backgroundColor)) || /^rgba\(0,\s*0,\s*0,/.test(String(style.backgroundColor)) ? M.white : style.backgroundColor && style.backgroundColor !== 'transparent' ? M.ink : inherited;
    const kind = panelKind(props.style);
    return <inkContext.Provider value={fg}><Component {...props} style={style as P['style']}>{props.children}{kind && <PixelPanelTrim kind={kind} />}</Component></inkContext.Provider>;
  };
}
export const View = wrap(RN.View);
export const TouchableOpacity = wrap(RN.TouchableOpacity);
export type ScrollViewHandle = RN.ScrollView;
export const ScrollView = React.forwardRef<RN.ScrollView, RN.ScrollViewProps>(function PixelScroll(props, ref) { return <RN.ScrollView {...props} ref={ref} />; });
export function Text(props: RN.TextProps) { const fg = useContext(inkContext); return <RN.Text {...props} style={mapped(props.style, true, fg) as RN.TextStyle} />; }
export type TextInputHandle = RN.TextInput;
export const TextInput = React.forwardRef<RN.TextInput, RN.TextInputProps>(function PixelInput(props, ref) { const fg = useContext(inkContext); return <RN.TextInput {...props} ref={ref} placeholderTextColor={M.muted} selectionColor={M.primary} style={mapped(props.style, true, fg) as RN.TextStyle} />; });
export function ActivityIndicator(props: RN.ActivityIndicatorProps) { const fg=useContext(inkContext);return <RN.ActivityIndicator {...props} color={props.color?pixelColor(String(props.color),'color',fg):fg===M.white?M.white:M.primary} />; }
function Icon(props: React.ComponentProps<typeof LegacyFeather>&{outline?:boolean}) { const fg = useContext(inkContext); return <PixelIcon {...props} color={props.color ? pixelColor(String(props.color), 'color', fg) : fg} />; }
export const Feather = Object.assign(Icon, { glyphMap: LegacyFeather.glyphMap });
function Ionicon(props: React.ComponentProps<typeof LegacyIonicons>) { const fg = useContext(inkContext); return <PixelIonicon {...props} color={props.color ? pixelColor(String(props.color), 'color', fg) : fg} />; }
export const Ionicons = Object.assign(Ionicon, { glyphMap: LegacyIonicons.glyphMap });
export const Animated = { ...RN.Animated, View: wrap(RN.Animated.View) };
export function ThemedView(props: RN.ViewProps) { return <View {...props} />; }
export function ThemedText({ type, ...props }: RN.TextProps & { type?: string }) { return <Text {...props} style={[type === 'title' ? { fontSize: 24, fontWeight: '700' } : { fontSize: 16 }, props.style]} />; }
