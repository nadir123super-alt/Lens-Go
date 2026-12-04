import type { AlertButton, AlertOptions } from 'react-native';

export interface PixelAlertRequest {
  id: number;
  title: string;
  message?: string;
  buttons: AlertButton[];
  options?: AlertOptions;
}
let nextId = 0;
let queue: PixelAlertRequest[] = [];
const listeners = new Set<() => void>();
function publish() { listeners.forEach(listener => listener()); }
export function subscribePixelAlert(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }
export function getPixelAlert() { return queue[0] || null; }

// Explicit replacement for app-owned alerts; never overrides operating-system dialogs.
export const PixelAlert = {
  alert(title: string, message?: string, buttons?: AlertButton[], options?: AlertOptions) {
    queue = [...queue, { id: ++nextId, title, message, buttons: buttons?.length ? buttons.map(button => ({ ...button })) : [{ text: '确定' }], options }];
    publish();
  },
};
export function pressPixelAlert(id: number, index: number) {
  const current = getPixelAlert();
  const button = current?.buttons[index];
  if (!current || current.id !== id || !button) return;
  queue = queue.slice(1); publish();
  // Remove before invoking: nested success/error alerts must remain visible.
  button.onPress?.();
}
export function dismissPixelAlert(id: number) {
  const current = getPixelAlert();
  if (!current || current.id !== id || !current.options?.cancelable) return;
  queue = queue.slice(1); publish();
  current.options.onDismiss?.();
}
