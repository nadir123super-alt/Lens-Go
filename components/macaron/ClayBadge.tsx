import { Feather } from '@expo/vector-icons';
import React from 'react';
import { View } from 'react-native';
import { ClayIcon } from './ClayIcon';

type Badge = { id: string; icon: string; category: string; unlocked?: boolean };
/** Category determines the pedestal; the real badge icon/id determines its core. */
export function ClayBadge({ badge, size = 60 }: { badge: Badge; size?: number }) {
  const name = /streak|consecutive|persist/i.test(badge.id) ? 'zap' : /vocab|word|collect|book/i.test(badge.id) ? 'book-open' : /explor|travel|world/i.test(badge.id) ? 'map' : /perfect|score|accuracy/i.test(badge.id) ? 'target' : badge.icon;
  const bg = badge.unlocked === false ? '#ECE9F0' : badge.category === 'basic' ? '#E1EFFB' : badge.category === 'advanced' ? '#FFF1C9' : '#FBE3ED';
  return <View style={{ width: size + 14, height: size + 14, borderRadius: 20, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', opacity: badge.unlocked === false ? 0.65 : 1, borderWidth: 1, borderColor: '#FFFFFF' }}><ClayIcon name={name as keyof typeof Feather.glyphMap} size={size} /></View>;
}
