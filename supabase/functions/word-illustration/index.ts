import { createClient } from 'npm:@supabase/supabase-js@2.105.4';
import { createIllustrationHandler } from './handler.ts';
import { createImageProvider } from './provider.ts';
import { parseIllustrationResult } from '../../../shared/wordIllustration.ts';
import { isProviderTask } from './tasks.ts';

const key = (Deno.env.get('MODELSCOPE_ACCESS_TOKEN') || '').trim();
const admin = createClient(Deno.env.get('SUPABASE_URL') || '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '', {
  auth: { persistSession: false, autoRefreshToken: false },
});

Deno.serve(createIllustrationHandler({
  enabled: Deno.env.get('WORD_ILLUSTRATION_ENABLED') === 'true' && !!key,
  region: Deno.env.get('SB_REGION'),
  async authenticate(token) {
    const { data: { user }, error } = await admin.auth.getUser(token);
    return !error && user && !user.is_anonymous ? user.id : null;
  },
  async hash(value) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
    return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
  },
  async claim(cacheKey, style, input, user) {
    const { data, error } = await admin.rpc('claim_word_illustration', {
      p_key: cacheKey, p_style: style, p_word: input.word, p_translation: input.translation, p_user: user,
    });
    if (error) throw new Error('cache unavailable');
    if (data?.status === 'claimed' && typeof data.token === 'string') return { status: 'claimed', token: data.token, ...(isProviderTask(data.task) ? { task: data.task } : {}) };
    const result = parseIllustrationResult(data);
    if (!result) throw new Error('invalid cache result');
    return result;
  },
  async complete(cacheKey, token, result) {
    const { data, error } = await admin.rpc('complete_word_illustration', {
      p_key: cacheKey, p_token: token, p_result: result,
    });
    if (error) throw new Error('cache completion failed');
    return data === true;
  },
  generate: createImageProvider({
    key,
    classifierModel: Deno.env.get('WORD_ILLUSTRATION_CLASSIFIER_MODEL') || 'Qwen/Qwen3.5-27B',
    imageModel: Deno.env.get('WORD_ILLUSTRATION_IMAGE_MODEL') || 'Tongyi-MAI/Z-Image-Turbo',
  }),
}));
