// LibraryRepository — lecturas de la Biblioteca (RF-07, RF-19): guardadas y sesiones recientes.
// Las rutinas creadas salen de get_my_routines (playlistRepository). RLS limita todo al usuario.
import { supabase } from '@/lib/supabase';

export const libraryRepository = {
  /** Rutinas marcadas con ❤, de la más nueva a la más vieja. */
  savedIds() {
    return supabase.from('saved_playlists').select('playlist_id, created_at').order('created_at', { ascending: false });
  },

  /** Últimas sesiones de entrenamiento; puede repetir rutina (se deduplica en el servicio). */
  recentSessions(limit = 60) {
    return supabase
      .from('workout_sessions')
      .select('playlist_id, started_at, status')
      .not('playlist_id', 'is', null)
      .order('started_at', { ascending: false })
      .limit(limit);
  },

  /** Resumen de varias rutinas a la vez (las privadas ajenas no vuelven por RLS). */
  summariesByIds(ids: string[]) {
    return supabase.from('playlist_summaries').select('*').in('id', ids);
  },
};
