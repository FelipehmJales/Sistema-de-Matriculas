/**
 * Cliente Supabase (supabase-js v2) + controle de Modo Demonstração.
 *
 * Para conectar ao seu banco Supabase real:
 * 1. Execute database/schema.sql e database/seed.sql no SQL Editor do Supabase.
 * 2. Substitua SUPABASE_URL e SUPABASE_ANON_KEY abaixo pelas credenciais do seu projeto.
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

export const SUPABASE_URL = 'https://SEU-PROJETO.supabase.co';
export const SUPABASE_ANON_KEY = 'SUA-CHAVE-ANON-PUBLICA-AQUI';

const DEMO_FLAG_KEY = 'sm_pucminas_demo_mode';

export function hasValidSupabaseCredentials() {
  return (
    SUPABASE_URL &&
    SUPABASE_ANON_KEY &&
    !SUPABASE_URL.includes('SEU-PROJETO') &&
    !SUPABASE_ANON_KEY.includes('SUA-CHAVE')
  );
}

export function isDemoMode() {
  if (!hasValidSupabaseCredentials()) return true;
  return localStorage.getItem(DEMO_FLAG_KEY) === 'true';
}

export function setDemoMode(enabled) {
  localStorage.setItem(DEMO_FLAG_KEY, enabled ? 'true' : 'false');
}

export const supabase = hasValidSupabaseCredentials()
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;
