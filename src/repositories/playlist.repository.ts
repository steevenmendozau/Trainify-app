// PlaylistRepository — lecturas de playlists para el Home (RF-07, RF-18 en su versión MVP).
// playlist_summaries es una vista con security_invoker: RLS limita a propias + públicas.
import type { Database } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

export type PlaylistSummary = Database['public']['Views']['playlist_summaries']['Row'];
export type MyRoutine = Database['public']['Functions']['get_my_routines']['Returns'][number];
export type RecommendedPlaylist = Database['public']['Functions']['recommend_playlists']['Returns'][number];
export type PublicProfile = Database['public']['Functions']['get_public_profiles']['Returns'][number];
export type PlaylistStats = Database['public']['Functions']['get_playlist_stats']['Returns'][number];

// Bloque de la playlist con los datos del ejercicio (si es un bloque EXERCISE)
const ITEM_SELECT =
  'id, position, kind, sets, reps, duration_sec, rest_sec, weight_kg, notes, exercise:exercises(id, name, muscle_group, thumbnail_url, media_url)';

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

  getSummary(id: string) {
    return supabase.from('playlist_summaries').select('*').eq('id', id).maybeSingle();
  },

  getItems(playlistId: string) {
    return supabase.from('playlist_items').select(ITEM_SELECT).eq('playlist_id', playlistId).order('position');
  },

  stats(playlistId: string) {
    return supabase.rpc('get_playlist_stats', { p_playlist_id: playlistId });
  },

  save(playlistId: string) {
    return supabase.from('saved_playlists').insert({ playlist_id: playlistId });
  },

  unsave(playlistId: string, userId: string) {
    return supabase.from('saved_playlists').delete().eq('playlist_id', playlistId).eq('user_id', userId);
  },

  duplicate(playlistId: string) {
    return supabase.rpc('duplicate_playlist', { p_source_id: playlistId });
  },

  streak() {
    return supabase.rpc('get_streak', { p_tz: Intl.DateTimeFormat().resolvedOptions().timeZone });
  },
};
