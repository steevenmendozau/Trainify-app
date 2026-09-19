// UserProfileRepository — tabla user_profiles (RF-02). RLS garantiza que solo se lee/edita el propio.
import type { Database } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

export type UserProfile = Database['public']['Tables']['user_profiles']['Row'];
export type UserProfileUpdate = Database['public']['Tables']['user_profiles']['Update'];

export const profileRepository = {
  getMine() {
    return supabase.from('user_profiles').select('*').single();
  },

  updateMine(userId: string, changes: UserProfileUpdate) {
    return supabase.from('user_profiles').update(changes).eq('user_id', userId).select('*').single();
  },
};
