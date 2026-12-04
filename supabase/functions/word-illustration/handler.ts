import {
  ILLUSTRATION_STYLE, illustrationIdentity, normalizeIllustrationInput, parseIllustrationResult,
  type IllustrationInput, type IllustrationResult,
} from '../../../shared/wordIllustration.ts';
import { isProviderTask, ProviderFailure, type ProviderTask, type ProviderResult } from './tasks.ts';

type Claim = IllustrationResult | { status: 'claimed'; token: string; task?: ProviderTask };
export interface HandlerDependencies {
  enabled: boolean;
  region?: string;
  authenticate(token: string): Promise<string | null>;
  hash(value: string): Promise<string>;
  claim(key: string, style: string, input: IllustrationInput, user: string): Promise<Claim>;
  complete(key: string, token: string, result: ProviderResult): Promise<boolean>;
  generate(input: IllustrationInput, user: string, task?: ProviderTask): Promise<ProviderResult>;
}

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
};
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });
const unavailable = { status: 'unavailable' as const, retryAfterMs: 600_000 };

async function readInput(req: Request): Promise<unknown> {
  // Use the native request reader: wrapping/cancelling its stream stalls outbound
  // fetches in the hosted Edge Runtime. Bound the body before JSON parsing.
  if (Number(req.headers.get('content-length') || 0) > 16_384) throw new Error('body too large');
  const text = await req.text();
  if (new TextEncoder().encode(text).length > 16_384) throw new Error('body too large');
  return JSON.parse(text);
}

export function createIllustrationHandler(deps: HandlerDependencies) {
  return async (req: Request): Promise<Response> => {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (req.method !== 'POST') return reply({ error: 'method_not_allowed' }, 405);
    const token = req.headers.get('authorization')?.match(/^Bearer\s+(\S+)$/i)?.[1];
    if (!token) return reply({ error: 'unauthorized' }, 401);
    let user: string | null;
    try { user = await deps.authenticate(token); } catch { return reply(unavailable, 503); }
    if (!user) return reply({ error: 'unauthorized' }, 401);
    if (!deps.enabled) return reply({ status: 'unavailable', reason: 'disabled', retryAfterMs: 900_000 });
    let input: IllustrationInput | null;
    try { input = normalizeIllustrationInput(await readInput(req)); } catch { return reply({ error: 'invalid_input' }, 400); }
    if (!input) return reply({ error: 'invalid_input' }, 400);
    const key = await deps.hash(illustrationIdentity(input));
    let claim: Claim;
    try { claim = await deps.claim(key, ILLUSTRATION_STYLE, input, user); } catch { return reply(unavailable, 503); }
    if (claim.status !== 'claimed') return reply(parseIllustrationResult(claim) || unavailable);
    try {
      const raw = await deps.generate(input, user, claim.task);
      const parsed = parseIllustrationResult(raw);
      if (!parsed || (parsed.status === 'pending' && !isProviderTask((raw as { task?: unknown }).task))) throw new Error('invalid generated result');
      const generated: ProviderResult = parsed.status === 'pending' ? { ...parsed, task: (raw as { task: ProviderTask }).task } : parsed;
      if (!await deps.complete(key, claim.token, generated)) return reply(unavailable);
      // Provider task identifiers are kept server-side, never exposed to the client.
      return reply(parsed);
    } catch (error) {
      // Never include provider exceptions, keys, user data or prompts in the response/log.
      const diagnostic = error instanceof ProviderFailure ? { reason: error.code, stage: error.stage, providerStatus: error.status, model: error.model, region: deps.region } : { reason: 'generation_error' };
      console.warn('[word-illustration]', JSON.stringify(diagnostic));
      const recovery: ProviderResult = claim.task ? { status: 'pending', task: claim.task, retryAfterMs: 30_000 } : unavailable;
      await deps.complete(key, claim.token, recovery).catch(() => false);
      return reply({ ...parseIllustrationResult(recovery), ...diagnostic });
    }
  };
}
