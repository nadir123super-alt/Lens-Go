import { useEffect, useState } from 'react';
import { wordIllustrations } from '@/services/wordIllustrationService';
import { illustrationIdentity, normalizeIllustrationInput, type IllustrationInput, type IllustrationResult } from '@/shared/wordIllustration';

export function useWordIllustration(input: IllustrationInput) {
  const normalized = normalizeIllustrationInput(input);
  const key = normalized ? illustrationIdentity(normalized) : '';
  const [state, setState] = useState<{ key: string; result: IllustrationResult | null }>({ key: '', result: null });
  const { word, translation, definition } = input;
  useEffect(() => {
    let current = true;
    let retry: ReturnType<typeof setTimeout> | undefined;
    async function load() {
      const result = await wordIllustrations.get({ word, translation, definition }).catch(() => ({ status: 'unavailable' as const, retryAfterMs: 60_000 }));
      if (!current) return;
      setState({ key, result });
      // No spinner, placeholder or error dialog. Only terminal results stop retries.
      if (result.status === 'unavailable' || result.status === 'pending') {
        retry = setTimeout(() => { if (current) void load(); }, Math.max(1000, result.retryAfterMs));
      }
    }
    if (key) void load();
    return () => { current = false; clearTimeout(retry); };
  }, [key, word, translation, definition]);
  // Never render the previous word's image during a route parameter change.
  return key ? (state.key === key ? state.result : null) : { status: 'skipped' as const };
}
