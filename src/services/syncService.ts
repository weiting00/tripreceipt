import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { PersistedState } from './storageService';
import { loadImage, saveImage } from './storageService';

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim().replace(/\/$/, '');
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

let client: SupabaseClient | null = null;
export function sb(): SupabaseClient | null {
  if (!url || !key) return null;
  if (!client) client = createClient(url, key);
  return client;
}

export function isSyncConfigured(): boolean {
  return !!(url && key);
}

export async function getUserId(): Promise<string | null> {
  const c = sb();
  if (!c) return null;
  const { data } = await c.auth.getSession();
  return data.session?.user.id ?? null;
}

export async function getUserEmail(): Promise<string | null> {
  const c = sb();
  if (!c) return null;
  const { data } = await c.auth.getSession();
  return data.session?.user.email ?? null;
}

export async function signInWithEmail(email: string): Promise<{ error?: string }> {
  const c = sb();
  if (!c) return { error: '尚未設定 Supabase' };
  const redirectTo = typeof window !== 'undefined' ? window.location.origin : undefined;
  const { error } = await c.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true, emailRedirectTo: redirectTo },
  });
  if (error) {
    // fallback: 有些專案 redirect URL 設定不符時，改用 Site URL（不帶 redirectTo）
    const msg = (error.message || '').toLowerCase();
    if (msg.includes('redirect') || msg.includes('invalid path') || msg.includes('url')) {
      const retry = await c.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
      if (!retry.error) return {};
    }
    return { error: error.message };
  }
  return {};
}

export async function verifyOtp(email: string, token: string): Promise<{ error?: string }> {
  const c = sb();
  if (!c) return { error: '尚未設定 Supabase' };
  const { error } = await c.auth.verifyOtp({ email, token, type: 'email' });
  return error ? { error: error.message } : {};
}

export async function signOut(): Promise<void> {
  const c = sb();
  if (!c) return;
  await c.auth.signOut();
}

export function onAuthChange(cb: () => void): () => void {
  const c = sb();
  if (!c) return () => {};
  const { data } = c.auth.onAuthStateChange(() => cb());
  return () => data.subscription.unsubscribe();
}

export async function pullCloudState(): Promise<PersistedState | null> {
  const c = sb();
  const uid = await getUserId();
  if (!c || !uid) return null;
  const { data, error } = await c
    .from('app_state')
    .select('state')
    .eq('user_id', uid)
    .maybeSingle();
  if (error) throw error;
  if (!data?.state) return null;
  return data.state as PersistedState;
}

export async function pushCloudState(state: PersistedState): Promise<void> {
  const c = sb();
  const uid = await getUserId();
  if (!c || !uid) return;
  const { error } = await c.from('app_state').upsert({
    user_id: uid,
    state,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'user_id' });
  if (error) throw error;
}

export async function uploadImageIfNeeded(imageId: string): Promise<void> {
  const c = sb();
  const uid = await getUserId();
  if (!c || !uid) return;
  const local = await loadImage(imageId);
  if (!local) return;
  const path = `${uid}/${imageId}.jpg`;
  const { error } = await c.storage.from('receipt-images').upload(path, local, {
    contentType: local.type || 'image/jpeg',
    upsert: true,
  });
  if (error) throw error;
}

export async function ensureImageLocal(imageId: string): Promise<void> {
  const existing = await loadImage(imageId);
  if (existing) return;
  const c = sb();
  const uid = await getUserId();
  if (!c || !uid) return;
  const path = `${uid}/${imageId}.jpg`;
  const { data, error } = await c.storage.from('receipt-images').download(path);
  if (error || !data) return;
  await saveImage(imageId, data);
}
