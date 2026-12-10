// PlaylistRepository — lecturas de playlists para el Home (RF-07, RF-18 en su versión MVP)
// y escritura desde el editor de rutinas (RF-07, RF-08, RF-09).
// playlist_summaries es una vista con security_invoker: RLS limita a propias + públicas.
import type { Database } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

export type PlaylistSummary = Database['public']['Views']['playlist_summaries']['Row'];
export type MyRoutine = Database['public']['Functions']['get_my_routines']['Returns'][number];
export type RecommendedPlaylist = Database['public']['Functions']['recommend_playlists']['Returns'][number];
export type PublicProfile = Database['public']['Functions']['get_public_profiles']['Returns'][number];
export type PlaylistStats = Database['public']['Functions']['get_playlist_stats']['Returns'][number];
export type PlaylistSearchResult = Database['public']['Functions']['search_playlists']['Returns'][number];
export type UserSearchResult = Database['public']['Functions']['search_users']['Returns'][number];
export type UserProfileHeader = Database['public']['Functions']['get_user_profile']['Returns'][number];

/** Cabecera que recibe save_playlist (sin id = rutina nueva). */
export type SavePlaylistHeader = {
  id?: string;
  name: string;
  description: string | null;
  visibility: 'PRIVATE' | 'PUBLIC';
  /** Portada propia. Omitida: se conserva la que había; null: se quita. */
  cover_url?: string | null;
};

/** Bloque que recibe save_playlist. Los campos que no aplican se omiten (undefined no viaja en el JSON). */
export type SavePlaylistItem = {
  id?: string;
  kind: 'EXERCISE' | 'REST' | 'HYDRATION' | 'WARMUP' | 'STRETCH';
  exercise_id?: string;
  sets?: number;
  reps?: number;
  duration_sec?: number;
  rest_sec?: number;
  weight_kg?: number;
  notes?: string;
};

// Bloque de la playlist con los datos del ejercicio (si es un bloque EXERCISE)
const COVER_BUCKET = 'playlist-covers';

const ITEM_SELECT =
  'id, position, kind, sets, reps, duration_sec, rest_sec, weight_kg, notes, exercise:exercises(id, name, name_es, muscle_group, thumbnail_url, media_url, media_urls)';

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

  /** Rutinas públicas por nombre, descripción o autor; sin texto, las más guardadas. */
  searchPlaylists(query: string, limit = 30) {
    return supabase.rpc('search_playlists', { p_query: query, p_limit: limit });
  },

  /** Usuarios por @usuario o nombre; sin texto, los que más rutinas públicas tienen. */
  searchUsers(query: string, limit = 30) {
    return supabase.rpc('search_users', { p_query: query, p_limit: limit });
  },

  /** Cabecera del perfil público de un usuario. */
  userProfile(userId: string) {
    return supabase.rpc('get_user_profile', { p_user_id: userId }).maybeSingle();
  },

  /** Rutinas públicas de un usuario, las más recientes primero. */
  publicByOwner(ownerId: string) {
    return supabase
      .from('playlist_summaries')
      .select('*')
      .eq('visibility', 'PUBLIC')
      .eq('owner_id', ownerId)
      .gt('exercise_count', 0)
      .order('updated_at', { ascending: false });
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

  /** Portada propia de la rutina (playlist_summaries.cover_url ya viene mezclada con la del primer ejercicio). */
  getOwnCover(playlistId: string) {
    return supabase.from('playlists').select('cover_url').eq('id', playlistId).maybeSingle();
  },

  /** Sube a playlist-covers/<userId>/<fileName> y devuelve la URL pública. */
  async uploadCover(userId: string, fileName: string, body: ArrayBuffer | Blob, contentType: string) {
    const path = `${userId}/${fileName}`;
    const { error } = await supabase.storage.from(COVER_BUCKET).upload(path, body, { contentType });
    if (error) return { data: null, error };
    return { data: supabase.storage.from(COVER_BUCKET).getPublicUrl(path).data.publicUrl, error: null };
  },

  /** Crea o actualiza la rutina completa (cabecera + bloques en este orden) en una transacción. Devuelve el id. */
  savePlaylist(playlist: SavePlaylistHeader, items: SavePlaylistItem[]) {
    return supabase.rpc('save_playlist', { p_playlist: playlist, p_items: items });
  },

  /** Nuevo orden de los bloques: itemIds debe traer TODOS los bloques de la rutina. */
  reorderItems(playlistId: string, itemIds: string[]) {
    return supabase.rpc('reorder_playlist_items', { p_playlist_id: playlistId, p_item_ids: itemIds });
  },

  streak() {
    return supabase.rpc('get_streak', { p_tz: Intl.DateTimeFormat().resolvedOptions().timeZone });
  },
};
