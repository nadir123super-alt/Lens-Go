import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo } from 'react';
import { ImageStyle, StyleSheet, TextStyle, ViewStyle } from 'react-native';

export type AppearanceMode = 'heritage' | 'classic' | 'macaron' | 'pixel';
export const HERITAGE = {
  // Round five: misty exploration. Light blue is reserved for non-text artwork.
  background: '#394D75', navigation: '#425B85', surface: '#425B85', raised: '#465F89',
  practice: '#394D75', option: '#425B85', olive: '#F6DD65', onOlive: '#394D75',
  primary: '#F6DD65', primaryContainer: '#425B85', onPrimary: '#FFFFFF', onAction: '#FFFFFF',
  onSurface: '#FFFFFF', onSurfaceMuted: '#FFF3D9', onPaper: '#FFFFFF', paperMuted: '#FFF3D9',
  secondary: '#FFF3D9', secondaryContainer: '#425B85', onSecondary: '#FFFFFF',
  tertiary: '#F6DD65', tertiaryContainer: '#425B85', onTertiary: '#FFFFFF',
  success: '#F6DD65', successContainer: '#425B85', error: '#FFFFFF', errorContainer: '#854033',
  outline: '#91A8CD', paperOutline: '#425B85',
  ink: '#F6DD65', gold: '#F6DD65', goldLight: '#F6DD65', goldDim: '#FFF3D9', line: '#637FAE',
  paper: '#FFFFFF', muted: '#FFF3D9', rose: '#F6DD65', roseDark: '#425B85',
  blue: '#425B85', blueLight: '#FFF3D9', sage: '#F6DD65', danger: '#FFFFFF',
  action: '#A64B20', actionEdge: '#743411', actionHighlight: '#E89B60',
  illustrationBlue: '#637FAE', illustrationLight: '#A9C9E9',
} as const;
const STORAGE_KEY = '@lensgo/appearance/v1';
const FIXED_APPEARANCE = {
  mode: 'pixel' as AppearanceMode, ready: true, isHeritage: false,
  saving: false, error: '', setMode: async (_mode: AppearanceMode) => {},
};
const AppearanceContext = createContext(FIXED_APPEARANCE);

/** One shipping appearance, including the first frame of existing installs. */
export function AppearanceProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Retire only the old appearance preference. Auth and learning data are untouched.
    // A failed write cannot restore an earlier theme or block the app from opening.
    void AsyncStorage.setItem(STORAGE_KEY, 'pixel').catch(() => {});
  }, []);
  return <AppearanceContext.Provider value={FIXED_APPEARANCE}>{children}</AppearanceContext.Provider>;
}
export const useAppearance = () => useContext(AppearanceContext);

type NamedStyles = Record<string, Record<string, unknown>>;
// Explicit legacy palette adapter, scoped to opted-in page styles (not RN globals).
const palette: Record<string, string> = {
  '#000': HERITAGE.paper, '#ccc': HERITAGE.muted, '#bbb': HERITAGE.muted, '#1a1a1a': HERITAGE.background, '#000000': HERITAGE.background,
  '#2a2a2a': HERITAGE.surface, '#222': HERITAGE.surface, '#222222': HERITAGE.surface,
  '#333': HERITAGE.line, '#333333': HERITAGE.line, '#3d3d3d': HERITAGE.raised,
  '#fff': HERITAGE.paper, '#ffffff': HERITAGE.paper, '#ecedee': HERITAGE.paper,
  '#e2e8f0': HERITAGE.paper, '#cccccc': HERITAGE.paper,
  '#bbbbbb': HERITAGE.muted, '#aaaaaa': HERITAGE.muted,
  '#999': HERITAGE.muted, '#999999': HERITAGE.muted, '#888': HERITAGE.muted, '#888888': HERITAGE.muted,
  '#ff9500': HERITAGE.primary, '#3558cc': HERITAGE.primary, '#4a6fe0': HERITAGE.primary, '#ff8c42': HERITAGE.primary, '#ffb366': HERITAGE.primary, '#ffd700': HERITAGE.primary, '#ff6b6b': HERITAGE.rose, '#ff9595': HERITAGE.danger,
  '#90ee90': HERITAGE.sage, '#44d66c': HERITAGE.sage,
  '#a78bfa': HERITAGE.blueLight, '#fbbf24': HERITAGE.goldLight, '#ffd93d': HERITAGE.goldLight,
  '#4a90d9': HERITAGE.blueLight, '#6ee7b7': HERITAGE.sage, '#d1fae5': HERITAGE.paper,
  'rgba(255,255,255,0.1)': HERITAGE.raised, 'rgba(255,255,255,0.08)': HERITAGE.raised,
  'rgba(255,255,255,0.4)': HERITAGE.muted, 'rgba(255,255,255,0.7)': HERITAGE.paper,
  'rgba(167, 139, 250, 0.1)': HERITAGE.blue,
  'rgba(167, 139, 250, 0.15)': HERITAGE.blue,
  'rgba(167, 139, 250, 0.2)': HERITAGE.blue,
  'rgba(167, 139, 250, 0.4)': HERITAGE.goldDim,
  'rgba(110, 231, 183, 0.15)': HERITAGE.secondaryContainer,
  '#666': HERITAGE.muted, '#666666': HERITAGE.muted,
  '#555': HERITAGE.muted, '#444444': HERITAGE.outline, '#1e1e1e': HERITAGE.navigation,
  '#262626': HERITAGE.surface, '#f0f0f0': HERITAGE.paperOutline,
  '#34c759': HERITAGE.success, '#ef4444': HERITAGE.error, '#ff3b30': HERITAGE.error,
  '#87ceeb': HERITAGE.primary, '#4a90e2': HERITAGE.primary,
  'rgba(135,206,235,0.85)': HERITAGE.primary,
  'rgba(135,206,235,0.12)': HERITAGE.raised,
  'rgba(74,111,224,0.08)': HERITAGE.raised,
  'rgba(74,111,224,0.25)': HERITAGE.outline,
  'rgba(255,149,0,0.12)': HERITAGE.tertiaryContainer,
  'rgba(255,149,0,0.85)': HERITAGE.primary,
  'rgba(255,107,107,0.1)': HERITAGE.tertiaryContainer,
  'rgba(255,107,107,0.15)': HERITAGE.tertiaryContainer,
  'rgba(239,68,68,0.12)': HERITAGE.errorContainer,
  'rgba(52,199,89,0.1)': HERITAGE.successContainer,
};
export function appearanceColor(color: string, heritage: boolean) {
  if (!heritage) return color;
  if (/^rgba\(255,\s*255,\s*255,\s*0\.\d+\)$/.test(color.toLowerCase())) return HERITAGE.muted;
  return palette[color.toLowerCase()] ?? color;
}

/** Memoized per-page styles; classic returns the exact untouched legacy sheet. */
export function useAppearanceStyles<T extends StyleSheet.NamedStyles<T>>(
  original: T, overrides?: Partial<Record<keyof T, ViewStyle | TextStyle | ImageStyle>>,
): T {
  const { isHeritage } = useAppearance();
  return useMemo(() => {
    if (!isHeritage) return original;
    const result: NamedStyles = {};
    for (const [name, raw] of Object.entries(original)) {
      const style: Record<string, unknown> = { ...(StyleSheet.flatten(raw as ViewStyle) as Record<string, unknown>) };
      for (const [property, value] of Object.entries(style)) {
        if (typeof value === 'string' && /color$/i.test(property)) {
          const key = value.toLowerCase();
          // Explicit role mapping: the old dark palette used white as text AND fill.
          // A light theme must not turn a white surface into dark ink.
          if (property === 'backgroundColor' && /^rgba\(255,\s*255,\s*255,\s*0\.\d+\)$/.test(key)) {
            style[property] = HERITAGE.raised;
          } else if (property === 'backgroundColor' && ['#fff', '#ffffff', '#1a1a1a', '#000000', '#000', '#2a2a2a', '#222', '#222222'].includes(key)) {
            style[property] = key === '#1a1a1a' ? HERITAGE.background : HERITAGE.surface;
          } else if (property === 'color' && /^rgba\(255,\s*255,\s*255,\s*0\.\d+\)$/.test(key)) {
            style[property] = HERITAGE.muted;
          } else {
            style[property] = appearanceColor(value, true);
          }
        }
      }
      const clipping = /^(card|menuCard|profileSection|coreSection|exampleCard|resultContainer|summaryCard|centerArea|inputWrapper|chatBubbleAI|chatBubbleUser|msgBubbleAI|msgBubbleUser|modalContent)$/i.test(name);
      const action = /^(mainBtn|startButton|searchButton|detailButton|primaryBtn|nextBtn|retryBtn|sendCodeBtn|submitBtn|codeBtn|recordBtn|reRecordBtn|closeBtn|closeButton|loginBtn|registerBtn|saveBtn|bindBtn)$/i.test(name);
      const soft = clipping ? { borderRadius: 26, borderWidth: 0 } : {};
      // Never carry old hard shadows, rotated copy or newspaper borders into this mode.
      result[name] = { ...style, ...soft,
        ...(overrides?.[name as keyof T] ?? {}),
        ...(action ? { borderRadius: 28, borderWidth: 0, borderTopWidth: 2, borderTopColor: HERITAGE.actionHighlight, borderBottomWidth: 5, borderBottomColor: HERITAGE.actionEdge, backgroundColor: HERITAGE.action } : {}),
        ...(/^(container|safeArea|safeContainer|screen)$/.test(name) ? { backgroundColor: HERITAGE.background } : {}),
        ...(/^(mainBtnText|sendCodeBtnText|searchButtonText|detailButtonText|submitBtnText|codeBtnText)$/.test(name) ? { color: HERITAGE.onAction } : {}),
        ...(/^(title|headerTitle|pageTitle)$/.test(name) ? { color: HERITAGE.gold, fontWeight: '900' } : {}),
        shadowOpacity: 0, shadowRadius: 0, elevation: 0,
        ...('letterSpacing' in style ? { letterSpacing: 0 } : {}),
      };
    }
    return StyleSheet.create(result) as unknown as T;
  }, [original, overrides, isHeritage]);
}
