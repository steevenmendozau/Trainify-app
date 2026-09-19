// Estado global de autenticación: sesión de Supabase + perfil del usuario.
// Las pantallas lo consumen con useAuth(); el ruteo decide a dónde ir según session/profile.
import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import type { UserProfile } from '@/repositories/profile.repository';
import { authRepository } from '@/repositories/auth.repository';
import { profileService } from '@/services/profile.service';

type AuthState = {
  session: Session | null;
  profile: UserProfile | null;
  /** true mientras se restaura la sesión guardada al abrir la app */
  initializing: boolean;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [initializing, setInitializing] = useState(true);

  const loadProfile = useCallback(async (current: Session | null) => {
    if (!current) return setProfile(null);
    try {
      setProfile(await profileService.getMine());
    } catch {
      setProfile(null);
    }
  }, []);

  useEffect(() => {
    authRepository.getSession().then(async ({ data }) => {
      setSession(data.session);
      await loadProfile(data.session);
      setInitializing(false);
    });

    const { data: listener } = authRepository.onAuthStateChange((_event, next) => {
      setSession(next);
      // fuera del callback: Supabase recomienda no llamar a la API dentro de onAuthStateChange
      setTimeout(() => loadProfile(next), 0);
    });
    return () => listener.subscription.unsubscribe();
  }, [loadProfile]);

  const refreshProfile = useCallback(() => loadProfile(session), [loadProfile, session]);

  return (
    <AuthContext.Provider value={{ session, profile, initializing, refreshProfile }}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}
