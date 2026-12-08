import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface AppRuntimeConfig {
  configured: boolean;
  hasServiceRole: boolean;
  serviceRoleMisconfigured?: boolean;
  supabaseUrl: string | null;
  supabaseAnonKey: string | null;
}

let supabaseInstance: SupabaseClient | null = null;
let cachedConfig: AppRuntimeConfig | null = null;

export async function loadRuntimeConfig(): Promise<AppRuntimeConfig> {
  if (cachedConfig) return cachedConfig;

  const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const envAnon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

  try {
    const res = await fetch('/api/config');
    if (res.ok) {
      const serverCfg = (await res.json()) as AppRuntimeConfig;
      const url = serverCfg.supabaseUrl || envUrl || null;
      const anon = serverCfg.supabaseAnonKey || envAnon || null;
      cachedConfig = {
        configured: Boolean(url && anon),
        hasServiceRole: Boolean(serverCfg.hasServiceRole),
        serviceRoleMisconfigured: Boolean(serverCfg.serviceRoleMisconfigured),
        supabaseUrl: url,
        supabaseAnonKey: anon,
      };
      return cachedConfig;
    }
  } catch {
    // Fallback to Vite env if server config endpoint unreachable
  }

  cachedConfig = {
    configured: Boolean(envUrl && envAnon),
    hasServiceRole: false,
    serviceRoleMisconfigured: false,
    supabaseUrl: envUrl || null,
    supabaseAnonKey: envAnon || null,
  };
  return cachedConfig;
}

export async function getSupabaseClient(): Promise<SupabaseClient | null> {
  if (supabaseInstance) return supabaseInstance;
  const cfg = await loadRuntimeConfig();
  if (!cfg.configured || !cfg.supabaseUrl || !cfg.supabaseAnonKey) {
    return null;
  }
  supabaseInstance = createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  return supabaseInstance;
}
