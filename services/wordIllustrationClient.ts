import {
  illustrationIdentity, normalizeIllustrationInput, parseIllustrationResult,
  type IllustrationInput, type IllustrationResult,
} from '../shared/wordIllustration';

interface Storage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<unknown>;
}
interface Dependencies {
  storage: Storage;
  request(input: IllustrationInput, signal: AbortSignal): Promise<unknown>;
  now?: () => number;
  pause?: (ms: number, signal: AbortSignal) => Promise<void>;
}
type Entry = { key: string; expires: number; result: IllustrationResult };
const STORAGE_KEY = '@lensgo/word-illustrations/final-v2';
const MAX_ENTRIES = 128;
const REQUEST_TIMEOUT = 110_000;
const unavailable = (ms = 60_000): IllustrationResult => ({ status: 'unavailable', retryAfterMs: ms });

function pause(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new Error('aborted'));
    const onAbort = () => { clearTimeout(timer); reject(new Error('aborted')); };
    const timer = setTimeout(() => { signal.removeEventListener('abort', onAbort); resolve(); }, ms);
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

/** Injected I/O makes caching, deduplication and failures testable without real accounts. */
export function createIllustrationClient(deps: Dependencies) {
  const now = deps.now || Date.now;
  const cache = new Map<string, Entry>();
  const inFlight = new Map<string, Promise<IllustrationResult>>();
  let hydration: Promise<void> | undefined;
  let persistQueue: Promise<unknown> = Promise.resolve();
  let serviceBackoffUntil = 0;

  function hydrate() {
    return hydration ||= (async () => {
      try {
        const raw = await deps.storage.getItem(STORAGE_KEY);
        const entries: unknown = raw ? JSON.parse(raw) : [];
        if (Array.isArray(entries)) {
          for (const entry of entries.slice(-MAX_ENTRIES)) {
            if (!entry || typeof entry.key !== 'string' || entry.key.length > 3000 || !Number.isFinite(entry.expires) || entry.expires <= now()) continue;
            const result = parseIllustrationResult(entry.result);
            // Negative classifications can be corrected on the server. Keep
            // finished art locally, but do not pin an old "skipped" result.
            if (result?.status === 'ready') cache.set(entry.key, { key: entry.key, result, expires: entry.expires });
          }
        }
      } catch { /* Corrupt or unavailable local storage must not block the page. */ }
    })();
  }

  function remember(key: string, result: IllustrationResult) {
    if (result.status === 'pending') return;
    const ttl = result.status === 'ready' ? 30 * 86400_000 : result.status === 'skipped' ? 3600_000 : result.retryAfterMs;
    cache.delete(key);
    cache.set(key, { key, result, expires: now() + ttl });
    for (const [id, entry] of cache) if (entry.expires <= now()) cache.delete(id);
    while (cache.size > MAX_ENTRIES) cache.delete(cache.keys().next().value!);
    // Serialize writes so an older response cannot overwrite a newer disk snapshot.
    persistQueue = persistQueue.catch(() => {}).then(() => deps.storage.setItem(STORAGE_KEY, JSON.stringify([...cache.values()].filter(entry => entry.result.status === 'ready')))).catch(() => {});
  }

  async function load(input: IllustrationInput, key: string): Promise<IllustrationResult> {
    await hydrate();
    const cached = cache.get(key);
    if (cached && cached.expires > now()) return cached.result.status === 'unavailable' ? { ...cached.result, retryAfterMs: Math.max(1000, cached.expires - now()) } : cached.result;
    if (serviceBackoffUntil > now()) return unavailable(serviceBackoffUntil - now());
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<IllustrationResult>(resolve => {
      timer = setTimeout(() => { controller.abort(); resolve(unavailable()); }, REQUEST_TIMEOUT);
    });
    const generate = async (): Promise<IllustrationResult> => {
      try {
        // Pending means another device owns the server-side lease. Poll without new jobs.
        for (let attempt = 0; attempt < 36 && !controller.signal.aborted; attempt++) {
          const payload = await deps.request(input, controller.signal);
          const result = parseIllustrationResult(payload);
          if (!result) return unavailable();
          if (result.status !== 'pending') {
            if (result.status === 'unavailable' && (payload as { reason?: string }).reason === 'disabled') serviceBackoffUntil = now() + result.retryAfterMs;
            return result;
          }
          await (deps.pause || pause)(Math.min(result.retryAfterMs, 30_000), controller.signal);
        }
        return unavailable();
      } catch (error) {
        // Missing function: avoid one 404 request for every saved word before setup.
        if ((error as { serviceUnavailable?: boolean })?.serviceUnavailable) serviceBackoffUntil = now() + 15 * 60_000;
        return unavailable();
      }
    };
    try {
      const result = await Promise.race([generate(), timeout]);
      remember(key, result);
      return result;
    } finally { clearTimeout(timer); }
  }

  function get(value: IllustrationInput): Promise<IllustrationResult> {
    const input = normalizeIllustrationInput(value);
    if (!input) return Promise.resolve({ status: 'skipped' });
    const key = illustrationIdentity(input);
    const existing = inFlight.get(key);
    if (existing) return existing;
    const task = load(input, key).finally(() => inFlight.delete(key));
    inFlight.set(key, task);
    return task;
  }
  return { get, warm: (input: IllustrationInput) => { void get(input).catch(() => {}); } };
}
