// @ts-ignore Node/Deno use explicit TypeScript extensions.
import { isSpeechVoice, DEFAULT_SPEECH_VOICE, type SpeechVoice } from './speechVoices.ts';
/** Contracts shared by the app, the authenticated TTS function, and the local trial. */
export interface VoiceTextInput {
  text: string;
  language: 'en' | 'zh';
  rate: number;
  voice?: SpeechVoice;
}

export function normalizeVoiceText(value: unknown): VoiceTextInput | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  if (typeof v.text !== 'string') return null;
  const text = v.text.normalize('NFC').replace(/\s+/g, ' ').trim();
  if (!text || text.length > 600 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text)) return null;
  if (v.language !== undefined && v.language !== 'en' && v.language !== 'zh') return null;
  if (v.rate !== undefined && (typeof v.rate !== 'number' || !Number.isFinite(v.rate))) return null;
  if (v.voice !== undefined && !isSpeechVoice(v.voice)) return null;
  return { text, voice: isSpeechVoice(v.voice) ? v.voice : DEFAULT_SPEECH_VOICE, language: v.language === 'zh' ? 'zh' : 'en', rate: Math.round(Math.min(2, Math.max(0.5, Number(v.rate ?? 1))) * 10) / 10 };
}

export const REALTIME_INSTRUCTIONS = `You are Luna, a warm, patient English conversation partner in Lens Go.
Speak primarily in clear, natural English, with a friendly conversational voice and natural intonation.
Keep each turn to ONE short sentence, or at most TWO short sentences and about 25 English words in total.
Ask only one question at a time, then wait for the learner. Do not give monologues or lists.
Use small natural pauses between sentences. Do not fill silence with more questions.
If the learner interrupts, stop immediately and listen; respond to their latest meaning.
When they use Chinese, briefly teach the English expression. Use Chinese only if needed to help them understand.
Gently correct a meaningful mistake in a short phrase, then continue the conversation.
Use contractions naturally, without forcing slang. Never read punctuation, markup, stage directions, or emotion labels aloud.
Start with a short greeting and one easy question about their day.`;

export function realtimeSession(voice: string) {
  return {
    type: 'session.create',
    session: {
      model: '1.3.0.0', instructions: REALTIME_INSTRUCTIONS,
      audio: {
        input: { format: { type: 'pcm', rate: 16000 } },
        output: { format: { type: 'pcm_s16le', rate: 24000 }, voice, speed: -5, loudness: 0 },
      },
    },
  };
}
