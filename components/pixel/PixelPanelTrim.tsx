import React from 'react';
import { StyleSheet, View } from 'react-native';

export type PixelPanelKind = 'sign' | 'paper' | 'slot' | 'badge';
const materials = {
  sign: { edge: '#70412C', side: '#B66B2C', light: '#FFE499', lip: '#E6B454', seam: '#D7B780' },
  paper: { edge: '#8C6949', side: '#C59B60', light: '#FFFBE4', lip: '#EED39C', seam: '#DDCBA9' },
  slot: { edge: '#815334', side: '#C18A4A', light: '#FFF0BD', lip: '#F4D699', seam: '#D5B175' },
  badge: { edge: '#815334', side: '#B67A38', light: '#FFE8A5', lip: '#F4D08A', seam: '#D6AE6B' },
};
/** Layout-free pixel frame: no texture, blur, touch target or added card height. */
export function PixelPanelTrim({ kind = 'paper' }: { kind?: PixelPanelKind }) {
  const m = materials[kind];
  const slot = kind === 'slot';
  const pins = kind === 'sign';
  return <View pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={s.fill}>
    <View style={[s.outer, { borderColor: m.edge }, pins && { borderWidth: 2 }]} />
    <View style={[s.top, { backgroundColor: slot ? m.side : m.light }, pins && s.signTop]} />
    <View style={[s.left, { backgroundColor: slot ? m.side : m.light }, pins && s.signLeft]} />
    <View style={[s.right, { backgroundColor: slot ? m.light : m.side }, pins && s.signRight]} />
    <View style={[s.bottom, { backgroundColor: slot ? m.light : m.side }, pins && s.signBottom]} />
    <View style={[s.inner, { borderColor: m.seam }, pins && s.signInner]} />
    {!slot && <View style={[s.lip, { backgroundColor: m.lip }]} />}
    {pins && <><View style={s.grainTop} /><View style={s.grainBottom} /><View style={[s.pin, s.pinLeft]} /><View style={[s.pin, s.pinRight]} /></>}
  </View>;
}
const s = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFillObject, overflow: 'hidden' },
  outer: { ...StyleSheet.absoluteFillObject, borderWidth: 1 },
  top: { position: 'absolute', top: 1, left: 1, right: 1, height: 2 },
  left: { position: 'absolute', top: 3, bottom: 4, left: 1, width: 2 },
  right: { position: 'absolute', top: 1, bottom: 1, right: 1, width: 3 },
  bottom: { position: 'absolute', left: 1, right: 1, bottom: 1, height: 4 },
  inner: { position: 'absolute', top: 4, left: 4, right: 5, bottom: 6, borderWidth: 1 },
  lip: { position: 'absolute', top: 3, left: 3, right: 4, height: 1 },
  signTop: { height: 5, left: 2, right: 2, top: 2, backgroundColor: '#F6CD77' },
  signLeft: { width: 5, left: 2, top: 7, bottom: 8, backgroundColor: '#EAB759' },
  signRight: { width: 5, right: 2, top: 2, bottom: 2, backgroundColor: '#BC7834' },
  signBottom: { height: 6, left: 2, right: 2, bottom: 2, backgroundColor: '#AE682F' },
  signInner: { top: 7, left: 7, right: 7, bottom: 8, borderColor: '#CB9F57' },
  grainTop: { position: 'absolute', top: 4, left: 26, width: 32, height: 1, backgroundColor: '#BD7F38' },
  grainBottom: { position: 'absolute', bottom: 4, right: 24, width: 42, height: 1, backgroundColor: '#E3AA50' },
  pin: { position: 'absolute', top: 8, width: 3, height: 3, backgroundColor: '#9C6D35', borderTopWidth: 1, borderLeftWidth: 1, borderColor: '#FFF1B4' },
  pinLeft: { left: 8 }, pinRight: { right: 8 },
});
