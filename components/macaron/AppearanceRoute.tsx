import { useAppearance } from '@/services/AppearanceContext';
import React from 'react';
import { View } from 'react-native';
import { AppearancePicker } from './AppearancePicker';

/** Separate component boundary: no conditional business hooks, no copied v5 layout. */
export function withMacaronScreen<P extends object>(LegacyScreen: React.ComponentType<P>, MacaronScreen: React.ComponentType<P>, showLegacyPicker = false, PixelScreen?: React.ComponentType<P>) {
  return function AppearanceRoute(props: P) {
    const { mode } = useAppearance();
    if (mode === 'pixel' && PixelScreen) return <PixelScreen {...props} />;
    if (mode === 'macaron') return <MacaronScreen {...props} />;
    return showLegacyPicker ? <View style={{ flex: 1, backgroundColor: '#1a1a1a' }}><AppearancePicker /><LegacyScreen {...props} /></View> : <LegacyScreen {...props} />;
  };
}
