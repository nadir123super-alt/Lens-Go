import AsyncStorage from '@react-native-async-storage/async-storage';
import { createIllustrationClient } from './wordIllustrationClient';
import { supabase } from './supabaseClient';

export const wordIllustrations = createIllustrationClient({
  storage: AsyncStorage,
  async request(input, signal) {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return { status: 'unavailable', retryAfterMs: 60_000 };
    // ModelScope times out from ap-southeast-1. Pin Tokyo in the URL, avoiding an
    // x-region header that the app's existing Cloudflare proxy does not allow.
    const { data, error } = await supabase.functions.invoke('word-illustration?forceFunctionRegion=ap-northeast-1', { body: input, signal });
    if (error) {
      const status = (error.context as Response | undefined)?.status;
      const failure = new Error('illustration unavailable') as Error & { serviceUnavailable?: boolean };
      failure.serviceUnavailable = status === 404 || status === 503;
      throw failure;
    }
    return data;
  },
});
