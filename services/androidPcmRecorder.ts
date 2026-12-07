import { requireOptionalNativeModule } from 'expo';
import { deleteAsync } from 'expo-file-system/legacy';
import { Platform } from 'react-native';

type PcmStatus = {
  isRecording: boolean;
  meteringAvailable: boolean;
  meteringDbfs: number | null;
  bytesWritten: number;
  error: string | null;
};
type PcmStopResult = {
  uri: string | null;
  bytesWritten: number;
  sampleRate: number;
  channels: number;
  bitsPerSample: number;
};
type PcmNativeModule = {
  start(): Promise<string>;
  stop(discard: boolean): Promise<PcmStopResult>;
  getStatus(): PcmStatus;
};

let resolved = false;
let nativeModule: PcmNativeModule | null = null;

export function getAndroidPcmRecorder(): PcmNativeModule | null {
  if (Platform.OS !== 'android') return null;
  if (!resolved) {
    nativeModule = requireOptionalNativeModule<PcmNativeModule>('LensGoPcmRecorder');
    resolved = true;
  }
  return nativeModule;
}

/** Only files created by the dedicated recorder in the app cache are eligible. */
export async function deleteAndroidPracticePcm(uri: string | null | undefined): Promise<void> {
  if (!uri || Platform.OS !== 'android' || !/^file:\/\/[^?#]*\/lensgo-practice-[^/]+\.pcm$/.test(uri)) return;
  try { await deleteAsync(uri, { idempotent: true }); }
  catch (error) { console.warn('[PcmRecorder] 录音缓存清理失败:', error); }
}
