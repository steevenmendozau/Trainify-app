// PlaylistRepository — lecturas de playlists para el Home (RF-07, RF-18 en su versión MVP).
// playlist_summaries es una vista con security_invoker: RLS limita a propias + públicas.
import type { Database } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

export type PlaylistSummary = Database['public']['Views']['playlist_summaries']['Row'];
export type MyRoutine = Database['public']['Functions']['get_my_routines']['Returns'][number];
export type RecommendedPlaylist = Database['public']['Functions']['recommend_playlists']['Returns'][number];
export type PublicProfile = Database['public']['Functions']['get_public_profiles']['Returns'][number];

export const playlistRepository = {
  getMyRoutines(limit = 10) {
    return supabase.rpc('get_my_routines', { p_limit: limit });
  },

  recommend(limit = 10) {
    return supabase.rpc('recommend_playlists', { p_limit: limit });
  },

  publicByGoal(goal: string, excludeOwner: string, limit = 10) {
    return supabase
      .from('playlist_summaries')
      .select('*')
      .eq('visibility', 'PUBLIC')
      .eq('goal', goal)
      .neq('owner_id', excludeOwner)
      .gt('exercise_count', 0)
      .order('updated_at', { ascending: false })
      .limit(limit);
  },

  recentPublic(excludeOwner: string, limit = 4) {
    return supabase
      .from('playlist_summaries')
      .select('*')
      .eq('visibility', 'PUBLIC')
      .neq('owner_id', excludeOwner)
      .gt('exercise_count', 0)
      .order('updated_at', { ascending: false })
      .limit(limit);
  },

  publicProfiles(ids: string[]) {
    return supabase.rpc('get_public_profiles', { p_ids: ids });
  },

  streak() {
    return supabase.rpc('get_streak', { p_tz: Intl.DateTimeFormat().resolvedOptions().timeZone });
  },
};
