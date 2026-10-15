// UserProfileRepository — tabla user_profiles, foto en Storage y baja de cuenta (RF-02, RNF-06).
// RLS garantiza que solo se lee/edita el propio perfil y solo se escribe en avatars/<user_id>/.
import type { Database } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

export type UserProfile = Database['public']['Tables']['user_profiles']['Row'];
export type UserProfileUpdate = Database['public']['Tables']['user_profiles']['Update'];

const AVATAR_BUCKET = 'avatars';

export const profileRepository = {
  getMine() {
    return supabase.from('user_profiles').select('*').single();
  },

  updateMine(userId: string, changes: UserProfileUpdate) {
    return supabase.from('user_profiles').update(changes).eq('user_id', userId).select('*').single();
  },

  /** Sube a avatars/<userId>/<fileName> y devuelve la URL pública. Las políticas del bucket solo permiten crear archivos. */
  async uploadAvatar(userId: string, fileName: string, body: ArrayBuffer | Blob, contentType: string) {
    const path = `${userId}/${fileName}`;
    const { error } = await supabase.storage.from(AVATAR_BUCKET).upload(path, body, { contentType });
    if (error) return { data: null, error };
    const { data } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path);
    return { data: { path, publicUrl: data.publicUrl }, error: null };
  },

  /** Edge Function que borra la cuenta, sus datos y sus archivos (RNF-06). */
  deleteAccount() {
    return supabase.functions.invoke('delete-account', { method: 'POST' });
  },
};
