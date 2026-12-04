import React, { useEffect, useSyncExternalStore } from 'react';
import { Keyboard, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getPixelAlert, subscribePixelAlert, pressPixelAlert, dismissPixelAlert } from '@/services/pixelAlert';
import { COTTAGE as C } from './CottageTheme';

export function PixelAlertHost() {
  const request = useSyncExternalStore(subscribePixelAlert, getPixelAlert, () => null);
  const { height, width, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  useEffect(() => { if (request) Keyboard.dismiss(); }, [request]);
  if (!request) return null;
  const danger = request.buttons.some(button => button.style === 'destructive');
  const vertical = request.buttons.length > 2 || width < 350 || fontScale > 1.2;
  return (
    <Modal transparent visible animationType="fade" statusBarTranslucent onRequestClose={() => dismissPixelAlert(request.id)}>
      <View style={[s.overlay, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => dismissPixelAlert(request.id)} accessible={false} tabIndex={-1} importantForAccessibility="no" />
        <View style={[s.frame, { maxHeight: Math.max(100, height - insets.top - insets.bottom - 40) }]} accessibilityViewIsModal role="alertdialog" aria-modal accessibilityLabel={request.title} testID="pixel-alert">
          <View style={s.inner}>
            <View style={[s.header, danger && s.dangerHeader]}>
              <View style={[s.marker, danger && s.dangerMarker]} accessible={false} />
              <Text style={s.title} accessibilityRole="header">{request.title}</Text>
            </View>
            {!!request.message && <ScrollView style={s.messageScroll} contentContainerStyle={s.messageContent} showsVerticalScrollIndicator>
              <Text style={s.message} selectable>{request.message}</Text>
            </ScrollView>}
            <View style={[s.actions, vertical && s.vertical]}>
              {request.buttons.map((button, index) => (
                <Pressable key={index} accessibilityRole="button" accessibilityLabel={button.text || '确定'} testID={`pixel-alert-action-${index}`} onPress={() => pressPixelAlert(request.id, index)} style={({ pressed }) => [s.button, vertical ? s.fullButton : s.flexButton, button.style === 'cancel' ? s.cancel : button.style === 'destructive' ? s.destructive : s.confirm, pressed && s.pressed]}>
                  <Text style={[s.buttonText, button.style === 'cancel' && s.cancelText]}>{button.text || '确定'}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}
const s = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24, backgroundColor: 'rgba(45,33,26,0.55)' },
  frame: { width: '100%', maxWidth: 380, flexShrink: 1, backgroundColor: C.wood, borderWidth: 3, borderBottomWidth: 6, borderColor: C.warmEdge, padding: 3 },
  inner: { flexShrink: 1, backgroundColor: C.surface, borderWidth: 1, borderColor: C.cream },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, paddingVertical: 16, backgroundColor: C.cream, borderBottomWidth: 2, borderBottomColor: C.outline },
  dangerHeader: { backgroundColor: '#F7DFC1' },
  marker: { width: 8, height: 8, backgroundColor: C.primary, borderRightWidth: 2, borderBottomWidth: 2, borderColor: C.primaryEdge },
  dangerMarker: { backgroundColor: C.error, borderColor: '#74352D' },
  title: { flex: 1, fontSize: 20, lineHeight: 28, fontWeight: '700', color: C.ink },
  messageScroll: { flexShrink: 1 },
  messageContent: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 8 },
  message: { fontSize: 16, lineHeight: 25, color: C.ink },
  actions: { flexDirection: 'row', gap: 12, padding: 20 },
  vertical: { flexDirection: 'column' },
  button: { minHeight: 48, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, borderWidth: 2, borderBottomWidth: 4 },
  flexButton: { flex: 1, minWidth: 0 }, fullButton: { width: '100%' },
  confirm: { backgroundColor: C.primary, borderColor: C.primaryEdge, borderTopColor: '#83A15D', borderLeftColor: '#83A15D' },
  cancel: { backgroundColor: C.cream, borderColor: C.warmEdge, borderTopColor: '#FFF7DD', borderLeftColor: '#FFF7DD' },
  destructive: { backgroundColor: C.error, borderColor: '#74352D', borderTopColor: '#C77C62', borderLeftColor: '#C77C62' },
  pressed: { opacity: 0.8, transform: [{ translateY: 1 }] },
  buttonText: { fontSize: 16, lineHeight: 23, fontWeight: '700', color: C.white, textAlign: 'center', flexShrink: 1 },
  cancelText: { color: C.ink },
});
