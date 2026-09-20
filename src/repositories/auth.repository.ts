// AuthRepository — acceso a Supabase Auth (RF-01, RF-03). Sin lógica de negocio.
import type { AuthChangeEvent, Session } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';

export const authRepository = {
  signUp(email: string, password: string, username: string) {
    return supabase.auth.signUp({
      email,
      password,
      // handle_new_user (trigger en la BD) crea el perfil con este username
      options: { data: { username }, emailRedirectTo: 'trainify://' },
    });
  },

  signIn(email: string, password: string) {
    return supabase.auth.signInWithPassword({ email, password });
  },

  signOut(scope: 'global' | 'local' = 'global') {
    return supabase.auth.signOut({ scope });
  },

  /** Valida el token contra el servidor (a diferencia de getSession, que solo lee el almacenamiento). */
  getUser() {
    return supabase.auth.getUser();
  },

  resetPassword(email: string) {
    return supabase.auth.resetPasswordForEmail(email, { redirectTo: 'trainify://reset-password' });
  },

  isUsernameAvailable(username: string) {
    return supabase.rpc('is_username_available', { p_username: username });
  },

  getSession() {
    return supabase.auth.getSession();
  },

  onAuthStateChange(callback: (event: AuthChangeEvent, session: Session | null) => void) {
    return supabase.auth.onAuthStateChange(callback);
  },
};
