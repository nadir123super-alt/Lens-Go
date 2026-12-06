import { Audio, type AVPlaybackStatus } from 'expo-av';
import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import { normalizeVoiceText, type VoiceTextInput } from '@/shared/doubaoVoice';
import { supabase } from './supabaseClient';
import { loadSpeechVoice } from './voicePreferenceService';

interface Callbacks {
  onStart?: () => void;
  onDone?: () => void;
  onProgress?: (index: number) => void;
}
interface Playback {
  canceled: boolean;
  abort: AbortController;
  sound: Audio.Sound | null;
  uri: string | null;
  write: Promise<void> | null;
}
/** MP3 playback uses already-installed Expo AV. No API key belongs in this file. */
class DoubaoTtsService {
  private current: Playback | null = null;
  private cache = new Map<string, string>();
  private cacheBytes = 0;
  private unavailableUntil = 0;
  private failureReason = '云端语音服务暂时不可用';

  // EAS Update does not inherit eas.json build-profile env. Keep the shipping voice
  // when an OTA bundle is exported without EXPO_PUBLIC_TTS_PROVIDER.
  get provider() { return process.env.EXPO_PUBLIC_TTS_PROVIDER === 'doubao' ? 'doubao' : 'minimax'; }
  get enabled() { return process.env.EXPO_PUBLIC_TTS_PROVIDER !== 'system'; }
  get fallbackReason() { return this.failureReason; }

  stop() {
    const playback = this.current;
    this.current = null;
    if (!playback) return;
    playback.canceled = true;
    playback.abort.abort();
    const sound = playback.sound;
    playback.sound = null;
    if (sound) {
      sound.setOnPlaybackStatusUpdate(null);
      void sound.unloadAsync().catch(() => {}).finally(() => this.removeFile(playback));
    } else void (playback.write || Promise.resolve()).catch(() => {}).then(() => this.removeFile(playback));
  }

  private async removeFile(p: Playback) {
    if (p.uri && Platform.OS !== 'web') {
      const uri = p.uri; p.uri = null;
      await FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => {});
    }
  }

  private async audio(input: VoiceTextInput, signal: AbortSignal): Promise<string> {
    const key = JSON.stringify([this.provider + '-voice-choice-v2', input]);
    const cached = this.cache.get(key);
    if (cached) { this.cache.delete(key); this.cache.set(key, cached); return cached; }
    const { data: { session } } = await supabase.auth.getSession();
    if (signal.aborted) throw new Error('canceled');
    if (!session?.access_token) throw new Error('sign_in_required');
    const base = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
    if (!base.startsWith('https://')) throw new Error('voice_not_configured');
    const response = await fetch(`${base}/functions/v1/${this.provider}-tts`, {
      method: 'POST', signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}`, apikey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '' },
      body: JSON.stringify(input),
    });
    if (!response.ok) {
      if (response.status === 429) throw new Error('voice_quota_exceeded');
      if (response.status === 503) throw new Error('voice_not_configured');
      if (response.status === 401) throw new Error('sign_in_required');
      throw new Error('voice_unavailable');
    }
    const value = await response.json();
    if (value.provider !== this.provider || value.format !== 'audio/mpeg' || typeof value.audioBase64 !== 'string' || !value.audioBase64 || value.audioBase64.length > 2_700_000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(value.audioBase64)) throw new Error('voice_invalid_response');
    // Short-lived local cache only. Repeated word taps do not resynthesize during this app session.
    this.cache.set(key, value.audioBase64); this.cacheBytes += value.audioBase64.length;
    while (this.cache.size > 24 || this.cacheBytes > 4_000_000) {
      const oldest = this.cache.keys().next().value!;
      this.cacheBytes -= this.cache.get(oldest)!.length; this.cache.delete(oldest);
    }
    return value.audioBase64;
  }

  /** false permits system fallback; true also means this request was intentionally canceled. */
  async trySpeak(value: VoiceTextInput, callbacks: Callbacks): Promise<boolean> {
    if (!this.enabled || Date.now() < this.unavailableUntil) return false;
    const input = normalizeVoiceText(value);
    if (!input) return false;
    this.stop();
    const p: Playback = { canceled: false, abort: new AbortController(), sound: null, uri: null, write: null };
    this.current = p;
    const current = () => this.current === p && !p.canceled;
    const timeout = setTimeout(() => p.abort.abort(), 12000);
    let started = false, completed = false;
    const finish = () => {
      if (!current() || completed) return;
      completed = true;
      callbacks.onProgress?.(input.text.length);
      this.stop(); callbacks.onDone?.();
    };
    try {
      input.voice = await loadSpeechVoice();
      if (!current()) return true;
      const encoded = await this.audio(input, p.abort.signal);
      clearTimeout(timeout);
      if (!current()) return true;
      if (Platform.OS === 'web') p.uri = `data:audio/mpeg;base64,${encoded}`;
      else {
        if (!FileSystem.cacheDirectory) { this.stop(); return false; }
        p.uri = `${FileSystem.cacheDirectory}lensgo-doubao-${Date.now()}-${Math.random().toString(16).slice(2)}.mp3`;
        p.write = FileSystem.writeAsStringAsync(p.uri, encoded, { encoding: FileSystem.EncodingType.Base64 });
        await p.write;
      }
      if (!current()) { await this.removeFile(p); return true; }
      // Store the sound before awaiting load: stop() can release it even during loading.
      const sound = new Audio.Sound(); p.sound = sound;
      await sound.loadAsync({ uri: p.uri! }, { shouldPlay: false, progressUpdateIntervalMillis: 80 });
      if (!current()) { await sound.unloadAsync().catch(() => {}); await this.removeFile(p); return true; }
      sound.setOnPlaybackStatusUpdate((status: AVPlaybackStatus) => {
        if (!current()) return;
        if (!status.isLoaded) { if (status.error) finish(); return; }
        if (status.durationMillis) callbacks.onProgress?.(Math.floor(input.text.length * Math.min(1, status.positionMillis / status.durationMillis)));
        if (status.didJustFinish) finish();
      });
      started = true; callbacks.onStart?.();
      if (!current()) return true;
      await sound.playAsync();
      return true;
    } catch (error) {
      if (!current()) return true;
      if (started) { finish(); return true; }
      const code=error instanceof Error?error.message:'';
      this.failureReason=code==='voice_quota_exceeded'?'云端发音额度已用完':
        code==='voice_not_configured'?'云端发音服务未启用':
        code==='sign_in_required'?'登录状态尚未恢复':'云端语音服务暂时不可用';
      this.stop(); this.unavailableUntil = Date.now() + 60_000;
      return false;
    } finally { clearTimeout(timeout); }
  }
}

export default new DoubaoTtsService();
