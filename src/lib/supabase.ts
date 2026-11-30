import { createClient, SupabaseClient } from '@supabase/supabase-js';

export interface SupabaseRuntimeConfig {
  url: string;
  anonKey: string;
}

const LS_URL_KEY = 'nengtul.supabase.url';
const LS_ANON_KEY = 'nengtul.supabase.anonKey';

let cachedClient: SupabaseClient | null = null;
let cachedSignature = '';

export function normalizeSupabaseUrl(rawUrl: string): string {
  return rawUrl
    .trim()
    .replace(/\/rest\/v1\/?$/i, '')
    .replace(/\/+$/, '');
}

export function getSupabaseConfig(): SupabaseRuntimeConfig {
  const envUrl = normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL || '');
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

  if (envUrl && envKey && !envUrl.includes('your-project-id')) {
    return { url: envUrl, anonKey: envKey };
  }

  try {
    const lsUrl = normalizeSupabaseUrl(window.localStorage.getItem(LS_URL_KEY) || '');
    const lsKey = (window.localStorage.getItem(LS_ANON_KEY) || '').trim();
    if (lsUrl && lsKey) {
      return { url: lsUrl, anonKey: lsKey };
    }
  } catch {
    // Ignore storage access error
  }

  return { url: '', anonKey: '' };
}

export function saveSupabaseRuntimeConfig(url: string, anonKey: string) {
  const normalized = normalizeSupabaseUrl(url);
  try {
    if (normalized && anonKey.trim()) {
      window.localStorage.setItem(LS_URL_KEY, normalized);
      window.localStorage.setItem(LS_ANON_KEY, anonKey.trim());
    } else {
      window.localStorage.removeItem(LS_URL_KEY);
      window.localStorage.removeItem(LS_ANON_KEY);
    }
  } catch {
    // Ignore
  }
  cachedClient = null;
  cachedSignature = '';
}

export function getSupabaseClient(): SupabaseClient | null {
  const { url, anonKey } = getSupabaseConfig();
  if (!url || !anonKey) return null;

  const signature = `${url}|${anonKey}`;
  if (cachedClient && cachedSignature === signature) {
    return cachedClient;
  }

  cachedClient = createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      storageKey: 'nengtul-supabase-auth',
    },
  });
  cachedSignature = signature;
  return cachedClient;
}

export interface AnonymousAuthResult {
  userId: string;
  isAnonymous: boolean;
  restoredSession: boolean;
}

/**
 * Ensures the browser has a persistent Supabase Anonymous Auth session
 * in the background with zero login/signup UI.
 */
export async function ensureAnonymousSession(): Promise<AnonymousAuthResult> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase URL 또는 Anon Key가 설정되지 않았습니다.');
  }

  const { data: sessionData, error: sessionError } = await client.auth.getSession();
  if (sessionError) {
    throw sessionError;
  }

  if (sessionData.session?.user) {
    return {
      userId: sessionData.session.user.id,
      isAnonymous: Boolean(sessionData.session.user.is_anonymous),
      restoredSession: true,
    };
  }

  const { data: anonData, error: anonError } = await client.auth.signInAnonymously();
  if (anonError) {
    throw anonError;
  }
  if (!anonData.user) {
    throw new Error('익명 인증 사용자 세션을 생성하지 못했습니다.');
  }

  return {
    userId: anonData.user.id,
    isAnonymous: true,
    restoredSession: false,
  };
}
