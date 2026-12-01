/**
 * Cliente Supabase (supabase-js v2).
 *
 * Para conectar ao seu projeto Supabase:
 * 1. Execute database/schema.sql e database/seed.sql no SQL Editor do Supabase.
 * 2. Substitua SUPABASE_URL e SUPABASE_ANON_KEY abaixo pelas credenciais
 *    disponíveis em Project Settings -> API.
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

export const SUPABASE_URL = 'https://SEU-PROJETO.supabase.co';
export const SUPABASE_ANON_KEY = 'SUA-CHAVE-ANON-PUBLICA-AQUI';

export function hasValidSupabaseCredentials() {
  return (
    Boolean(SUPABASE_URL) &&
    Boolean(SUPABASE_ANON_KEY) &&
    !SUPABASE_URL.includes('SEU-PROJETO') &&
    !SUPABASE_ANON_KEY.includes('SUA-CHAVE')
  );
}

export function assertSupabaseConfigured() {
  if (!hasValidSupabaseCredentials() || !supabase) {
    throw new Error(
      'Supabase não configurado. Insira SUPABASE_URL e SUPABASE_ANON_KEY em js/config/supabaseClient.js.'
    );
  }
}

export const supabase = hasValidSupabaseCredentials()
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;

/**
 * Cliente auxiliar sem persistência de sessão para cadastro administrativo
 * pela Secretaria sem encerrar a sessão do usuário atualmente autenticado.
 */
export function createEphemeralSupabaseClient() {
  assertSupabaseConfigured();
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
