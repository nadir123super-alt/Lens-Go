import { createClient } from 'npm:@supabase/supabase-js@2.105.4';
import { speechVoiceId } from '../../../shared/speechVoices.ts';
import { createVoiceHandler } from '../doubao-tts/handler.ts';
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const key = Deno.env.get('MINIMAX_API_KEY') || '';
Deno.serve(createVoiceHandler({
 provider: 'minimax', enabled: !!key && Deno.env.get('MINIMAX_TTS_ENABLED') === 'true',
 async authenticate(token) { const { data: { user }, error } = await admin.auth.getUser(token); return !error && user && !user.is_anonymous ? user.id : null; },
 async reserve(user, characters) { const { data, error } = await admin.rpc('reserve_voice_trial', { p_user: user, p_characters: characters }); if (error) throw new Error('budget_unavailable'); return data === true; },
 async synthesize(input, signal) {
  const response = await fetch('https://api.minimax.cn/v1/t2a_v2', { method: 'POST', signal,
   headers: { Authorization: 'Bearer '+key, 'Content-Type': 'application/json' },
   body: JSON.stringify({ model: 'speech-2.8-turbo', text: input.text, stream: false,
    language_boost: input.language === 'zh' ? 'Chinese' : 'English',
    voice_setting: { voice_id: speechVoiceId(input.voice), speed: Math.max(0.5, Math.min(2, input.rate * 0.95)), vol: 1, pitch: 0 },
    audio_setting: { format: 'mp3', sample_rate: 24000, bitrate: 128000, channel: 1 } }) });
  if (!response.ok) { await response.body?.cancel(); throw new Error('tts_unavailable'); }
  const value = await response.json();
  const hex = value.data?.audio;
  if (value.base_resp?.status_code !== 0 || typeof hex !== 'string' || hex.length > 4_000_000 || hex.length%2 || !/^[a-f0-9]+$/i.test(hex)) throw new Error('invalid_audio');
  return Uint8Array.from(hex.match(/../g)!, byte => parseInt(byte,16));
 }
}));
