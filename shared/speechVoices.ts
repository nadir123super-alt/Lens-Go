export const SPEECH_VOICES = [
 { id: 'female', label: '平静女音', providerId: 'Serene_Woman' },
 { id: 'male', label: '可靠男音', providerId: 'English_Trustworthy_Man' },
] as const;
export type SpeechVoice = typeof SPEECH_VOICES[number]['id'];
export const DEFAULT_SPEECH_VOICE: SpeechVoice = 'female';
export function isSpeechVoice(value: unknown): value is SpeechVoice { return value === 'female' || value === 'male'; }
export function speechVoiceId(value: unknown): string { return SPEECH_VOICES.find(v => v.id === value)?.providerId || SPEECH_VOICES[0].providerId; }
