import { createClient } from 'npm:@supabase/supabase-js@2.105.4';
import { createVoiceHandler } from './handler.ts';
import { createDoubaoTts } from './provider.ts';

const key = (Deno.env.get('DOUBAO_API_KEY') || '').trim();
const englishVoice = (Deno.env.get('DOUBAO_TTS_EN_VOICE') || '').trim();
const chineseVoice = (Deno.env.get('DOUBAO_TTS_ZH_VOICE') || '').trim();
const admin = createClient(Deno.env.get('SUPABASE_URL') || '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '', {
  auth: { persistSession: false, autoRefreshToken: false },
});
Deno.serve(createVoiceHandler({
  enabled: Deno.env.get('DOUBAO_TTS_ENABLED') === 'true' && !!key && !!englishVoice && !!chineseVoice,
  async authenticate(token) {
    const { data: { user }, error } = await admin.auth.getUser(token);
    return !error && user && !user.is_anonymous ? user.id : null;
  },
  async reserve(user, characters) {
    const { data, error } = await admin.rpc('reserve_voice_trial', { p_user: user, p_characters: characters });
    if (error) throw new Error('budget_unavailable');
    return data === true;
  },
  synthesize: createDoubaoTts({ key, englishVoice, chineseVoice }),
}));
