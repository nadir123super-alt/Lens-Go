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
    const now = Date.now();
    const updates: Record<string, unknown> = {
      status: result.status, sprite: result.status === 'ready' ? result.sprite : null,
      lease_token: null, lease_until: null, updated_at: new Date(now).toISOString(),
      retry_at: result.status === 'unavailable' || result.status === 'pending' ? new Date(now + result.retryAfterMs).toISOString() : null,
    };
    if (result.status === 'pending') {
      updates.provider_task_id = result.task.id;
      updates.provider_label = result.task.label;
      // Preserve first submit time on subsequent polling so abandoned tasks expire.
      const { data: row, error } = await admin.from('word_illustrations').select('task_created_at').eq('cache_key', cacheKey).eq('lease_token', token).maybeSingle();
      if (error || !row) throw new Error('cache read failed');
      updates.task_created_at = row.task_created_at || new Date(now).toISOString();
    } else {
      updates.provider_task_id = null; updates.provider_label = null; updates.task_created_at = null;
    }
    // Transient errors return pending and retain the task; terminal failures clear it.
    const { data, error } = await admin.from('word_illustrations').update(updates).eq('cache_key', cacheKey).eq('lease_token', token).eq('status', 'pending').select('cache_key').maybeSingle();
    if (error) throw new Error('cache update failed');
    return !!data;
  },
  generate: createImageProvider({
    key,
    classifierModel: Deno.env.get('WORD_ILLUSTRATION_CLASSIFIER_MODEL') || 'Qwen/Qwen3.5-27B',
    imageModel: Deno.env.get('WORD_ILLUSTRATION_IMAGE_MODEL') || 'Tongyi-MAI/Z-Image-Turbo',
  }),
}));
