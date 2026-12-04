import { normalizeVoiceText, type VoiceTextInput } from '../../../shared/doubaoVoice.ts';

export interface VoiceDependencies {
  provider?: 'doubao' | 'minimax';
  enabled: boolean;
  authenticate(token: string): Promise<string | null>;
  reserve(user: string, characters: number): Promise<boolean>;
  synthesize(input: VoiceTextInput, signal: AbortSignal): Promise<Uint8Array>;
}
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
};
function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}
export function createVoiceHandler(deps: VoiceDependencies) {
  return async (request: Request): Promise<Response> => {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return json(405, { error: 'method_not_allowed' });
    const token = request.headers.get('authorization')?.match(/^Bearer\s+(\S+)$/i)?.[1];
    if (!token) return json(401, { error: 'sign_in_required' });
    try {
      const user = await deps.authenticate(token);
      if (!user) return json(401, { error: 'sign_in_required' });
      if (!deps.enabled) return json(503, { error: 'voice_not_configured' });
      // Bound the body before parsing, including chunked requests without Content-Length.
      const reader = request.body?.getReader();
      if (!reader) return json(400, { error: 'invalid_input' });
      let body = '', bytes = 0;
      const decoder = new TextDecoder();
      try {
        while (true) {
          const next = await reader.read();
          if (next.done) break;
          bytes += next.value.length;
          if (bytes > 6000) { await reader.cancel(); return json(413, { error: 'input_too_large' }); }
          body += decoder.decode(next.value, { stream: true });
        }
        body += decoder.decode();
      } finally { reader.releaseLock(); }
      let parsed: unknown;
      try { parsed = JSON.parse(body); } catch { return json(400, { error: 'invalid_input' }); }
      const input = normalizeVoiceText(parsed);
      if (!input) return json(400, { error: 'invalid_input' });
      if (request.signal.aborted) return json(499, { error: 'canceled' });
      if (!await deps.reserve(user, input.text.length)) return json(429, { error: 'trial_limit_reached' });
      // A failed/aborted request stays reserved: conservatively avoid untracked cloud charges.
      const controller = new AbortController();
      const abort = () => controller.abort();
      request.signal.addEventListener('abort', abort, { once: true });
      const timeout = setTimeout(abort, 18000);
      try {
        if (request.signal.aborted) controller.abort();
        const audio = await deps.synthesize(input, controller.signal);
        let binary = '';
        for (const byte of audio) binary += String.fromCharCode(byte);
        return json(200, { provider: deps.provider || 'doubao', format: 'audio/mpeg', audioBase64: btoa(binary) });
      } finally {
        clearTimeout(timeout);
        request.signal.removeEventListener('abort', abort);
      }
    } catch {
      // Never return upstream messages, API keys, text, or account data.
      return json(502, { error: 'voice_unavailable' });
    }
  };
}
