import { createClient } from '@supabase/supabase-js';

export function getSupabaseServerConfig() {
  const url =
    process.env.SUPABASE_URL ||
    process.env.EXPO_PUBLIC_SUPABASE_URL ||
    '';
  const publishableKey =
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
    '';
  const secretKey = process.env.SUPABASE_SECRET_KEY || '';
  const jwksUrl =
    process.env.SUPABASE_JWKS_URL ||
    (url ? `${url.replace(/\/+$/, '')}/auth/v1/.well-known/jwks.json` : '');

  return {
    url,
    publishableKey,
    secretKey,
    jwksUrl,
  };
}

export function createSupabaseServerClient() {
  const { url, secretKey, publishableKey } = getSupabaseServerConfig();
  const key = secretKey || publishableKey;

  if (!url || !key) {
    throw new Error('Variáveis de ambiente do Supabase não configuradas no servidor.');
  }

  return createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}
