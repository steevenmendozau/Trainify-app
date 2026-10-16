// Estado global de autenticación: sesión de Supabase + perfil del usuario.
// Las pantallas lo consumen con useAuth(); el ruteo decide a dónde ir según session/profile.
import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import type { UserProfile } from '@/repositories/profile.repository';
import { authRepository } from '@/repositories/auth.repository';
import { profileService } from '@/services/profile.service';

type AuthState = {
  session: Session | null;
  profile: UserProfile | null;
  /** true mientras se restaura la sesión guardada al abrir la app */
  initializing: boolean;
  /**
   * true entre que llega una sesión nueva (login, registro) y termina de cargar su perfil.
   * Sin esto el ruteo ve "sesión sin perfil" y manda un instante al onboarding.
   */
  profileLoading: boolean;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [initializing, setInitializing] = useState(true);
  // De qué usuario es el perfil cargado: si no coincide con la sesión, el perfil todavía viene
  const [profileOwner, setProfileOwner] = useState<string | null>(null);
  // Copia del dueño del perfil para leerla dentro del listener de Supabase sin volver a suscribirse
  const currentUserId = useRef<string | null>(null);

  const loadProfile = useCallback(async (current: Session | null) => {
    if (!current) {
      setProfile(null);
      setProfileOwner(null);
      currentUserId.current = null;
      return;
    }
    try {
      setProfile(await profileService.getMine());
    } catch {
      setProfile(null);
    }
    setProfileOwner(current.user.id);
    currentUserId.current = current.user.id;
  }, []);

  useEffect(() => {
    authRepository.getSession().then(async ({ data }) => {
      let current = data.session;
      // La sesión guardada puede ser de una cuenta que ya no existe (borrada desde otro
      // dispositivo o por un administrador): el JWT sigue siendo válido hasta que expira,
      // así que se confirma con el servidor. Sin conexión se conserva la sesión (modo offline).
      if (current) {
        const { error } = await authRepository.getUser();
        if (error && (error.status === 401 || error.status === 403 || error.code === 'user_not_found')) {
          await authRepository.signOut('local');
          current = null;
        }
      }
      setSession(current);
      await loadProfile(current);
      setInitializing(false);
    });

    const { data: listener } = authRepository.onAuthStateChange((event, next) => {
      setSession(next);
      // En web, Supabase vuelve a emitir SIGNED_IN cada vez que la pestaña recupera el foco, y
      // TOKEN_REFRESHED cada vez que renueva el JWT: si el usuario es el mismo, el perfil no cambió
      const sameUser = !!next && next.user.id === currentUserId.current;
      if (sameUser && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED')) return;
      // fuera del callback: Supabase recomienda no llamar a la API dentro de onAuthStateChange
      setTimeout(() => loadProfile(next), 0);
    });
    return () => listener.subscription.unsubscribe();
  }, [loadProfile]);

  const refreshProfile = useCallback(() => loadProfile(session), [loadProfile, session]);
  const profileLoading = !!session && profileOwner !== session.user.id;

  return (
    <AuthContext.Provider value={{ session, profile, initializing, profileLoading, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}
