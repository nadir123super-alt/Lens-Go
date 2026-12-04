import type { VoiceMessage } from '@/shared/voiceTranscripts';
export interface VoiceUI {
 active(value: boolean): void; status(value: 'idle'|'listening'|'thinking'|'speaking'): void;
 error(message: string): void; messages(items: VoiceMessage[]): void; level(value: number): void;
 clock(seconds: number): void; ended(messages: VoiceMessage[], seconds: number): void;
}
