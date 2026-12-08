import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { getSupabaseClient, loadRuntimeConfig } from '../lib/supabaseClient';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language, PageRoute, ToastMessage, UserProfile } from '../types/lifelink';

interface AppContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (typeof TRANSLATIONS)['en'];
  route: PageRoute;
  navigate: (next: PageRoute) => void;
  supabaseConfigured: boolean;
  hasServiceRole: boolean;
  serviceRoleMisconfigured: boolean;
  schemaSetupRequired: boolean;
  schemaError: string | null;
  authLoading: boolean;
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  canClaimInitialAdmin: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
  apiFetch: (url: string, init?: RequestInit) => Promise<Response>;
  toasts: ToastMessage[];
  notify: (type: ToastMessage['type'], text: string) => void;
  dismissToast: (id: string) => void;
}

const VALID_ROUTES: Set<PageRoute> = new Set([
  'home',
  'find-blood',
  'become-donor',
  'emergency',
  'organ-donation',
  'hospital-portal',
  'hospital-register',
  'about',
  'contact',
  'privacy',
  'terms',
  'auth',
  'dashboard',
  'admin',
]);

function readRouteFromHash(): PageRoute {
  const raw = window.location.hash.replace(/^#\/?/, '').trim() as PageRoute;
  return VALID_ROUTES.has(raw) ? raw : 'home';
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>('en');
  const [route, setRoute] = useState<PageRoute>(() => readRouteFromHash());
  const [supabaseConfigured, setSupabaseConfigured] = useState(false);
  const [hasServiceRole, setHasServiceRole] = useState(false);
  const [serviceRoleMisconfigured, setServiceRoleMisconfigured] = useState(false);
  const [schemaSetupRequired, setSchemaSetupRequired] = useState(false);
  const [schemaError, setSchemaError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [canClaimInitialAdmin, setCanClaimInitialAdmin] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (type: ToastMessage['type'], text: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 5000);
    },
    []
  );

  const navigate = useCallback((next: PageRoute) => {
    setRoute(next);
    const nextHash = next === 'home' ? '#/' : `#/${next}`;
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onHashChange = () => setRoute(readRouteFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    document.documentElement.lang = lang;
  }, []);

  const apiFetch = useCallback(
    async (url: string, init?: RequestInit) => {
      const headers = new Headers(init?.headers || {});
      if (!headers.has('Content-Type') && init?.body && typeof init.body === 'string') {
        headers.set('Content-Type', 'application/json');
      }
      let token = session?.access_token;
      if (!token || !headers.has('Authorization')) {
        try {
          const client = await getSupabaseClient();
          const { data } = client ? await client.auth.getSession() : { data: { session: null } };
          if (data.session?.access_token) {
            token = data.session.access_token;
          }
        } catch {
          // Use existing token from state if getSession fails
        }
      }
      if (token && !headers.has('Authorization')) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      return fetch(url, { ...init, headers });
    },
    [session?.access_token]
  );

  const loadProfileForSession = useCallback(async (activeSession: Session | null) => {
    if (!activeSession?.access_token) {
      setProfile(null);
      setIsAdmin(false);
      setIsSuperAdmin(false);
      setCanClaimInitialAdmin(false);
      setSchemaSetupRequired(false);
      setSchemaError(null);
      return;
    }
    try {
      const res = await fetch('/api/profile', {
        headers: { Authorization: `Bearer ${activeSession.access_token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setProfile(data.profile || null);
        setIsAdmin(Boolean(data.isAdmin));
        setIsSuperAdmin(Boolean(data.isSuperAdmin));
        setCanClaimInitialAdmin(Boolean(data.canClaimInitialAdmin));
        setSchemaSetupRequired(Boolean(data.schemaSetupRequired));
        setSchemaError(data.schemaError || null);
        if (data.profile?.preferred_language === 'kn' || data.profile?.preferred_language === 'en') {
          setLanguageState(data.profile.preferred_language);
        }
      }
    } catch {
      // Keep UI resilient if profile endpoint fails
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    await loadProfileForSession(session);
  }, [loadProfileForSession, session]);

  useEffect(() => {
    let mounted = true;
    let subscription: { unsubscribe: () => void } | null = null;

    async function init() {
      try {
        const cfg = await loadRuntimeConfig();
        if (!mounted) return;
        setSupabaseConfigured(cfg.configured);
        setHasServiceRole(cfg.hasServiceRole);
        setServiceRoleMisconfigured(Boolean(cfg.serviceRoleMisconfigured));

        if (!cfg.configured) {
          return;
        }

        const client = await getSupabaseClient();
        if (!client || !mounted) {
          return;
        }

        const { data } = await client.auth.getSession();
        if (!mounted) return;
        setSession(data.session || null);
        await loadProfileForSession(data.session || null);

        const authListener = client.auth.onAuthStateChange((_event, nextSession) => {
          setSession(nextSession || null);
          void loadProfileForSession(nextSession || null);
        });
        subscription = authListener.data.subscription;
      } catch {
        // Prevent unhandled rejection if Supabase auth/config is unreachable
      } finally {
        if (mounted) setAuthLoading(false);
      }
    }

    void init();

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, [loadProfileForSession]);

  const signOut = useCallback(async () => {
    try {
      const client = await getSupabaseClient();
      if (client) {
        await client.auth.signOut();
      }
    } catch {
      // Clear local session state even if network signOut fails
    }
    setSession(null);
    setProfile(null);
    setIsAdmin(false);
    setIsSuperAdmin(false);
    setCanClaimInitialAdmin(false);
    notify('info', 'Signed out safely.');
    navigate('home');
  }, [navigate, notify]);

  return (
    <AppContext.Provider
      value={{
        language,
        setLanguage,
        t: TRANSLATIONS[language],
        route,
        navigate,
        supabaseConfigured,
        hasServiceRole,
        serviceRoleMisconfigured,
        schemaSetupRequired,
        schemaError,
        authLoading,
        session,
        user: session?.user || null,
        profile,
        isAdmin,
        isSuperAdmin,
        canClaimInitialAdmin,
        refreshProfile,
        signOut,
        apiFetch,
        toasts,
        notify,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
