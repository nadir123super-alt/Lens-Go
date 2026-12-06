import { supabase } from './supabaseClient';

/** Server-side allowlist; never infer test access from client settings or email. */
const pendingChecks = new Map<string, Promise<boolean>>();
export async function isCatTestAccount(): Promise<boolean> {
  const { data: { session }, error: authError } = await supabase.auth.getSession();
  if (authError) throw authError;
  const uid = session?.user.id;
  if (!uid) return false;
  const existing = pendingChecks.get(uid);
  if (existing) return existing;
  const pending = (async () => {
    const { data, error } = await supabase.rpc('is_cat_test_account');
    if (error) throw error;
    return data === true;
  })();
  pendingChecks.set(uid, pending);
  try { return await pending; }
  finally { if (pendingChecks.get(uid) === pending) pendingChecks.delete(uid); }
}
