import type { VoiceUI } from './nativeVoiceCall.types';

/** A web import must never load the native Agora package or create a paid session. */
export class NativeVoiceCall {
 constructor(private ui: VoiceUI) {}
 async start(): Promise<void> {
  this.ui.active(false);
  this.ui.status('idle');
  this.ui.error('网页暂不支持实时通话，请使用新版安卓安装包。');
 }
 async end(): Promise<void> {}
}
