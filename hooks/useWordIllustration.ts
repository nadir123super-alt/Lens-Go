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
    if (key) {
      wordIllustrations.get({ word, translation, definition }).then(result => {
        if (current) setState({ key, result });
      });
    }
    return () => { current = false; };
  }, [key, word, translation, definition]);
  // Never render the previous word's image during a route parameter change.
  return key ? (state.key === key ? state.result : null) : { status: 'skipped' as const };
}
