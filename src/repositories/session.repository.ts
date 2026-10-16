// WorkoutSessionRepository — sesiones de entrenamiento (RF-11, RF-12, RF-13, RF-21, RF-22).
import type { Database } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

export type WorkoutSession = Database['public']['Tables']['workout_sessions']['Row'];
export type SetLogInsert = Database['public']['Tables']['session_set_logs']['Insert'];
export type PreviousSet = Database['public']['Functions']['get_previous_sets']['Returns'][number];
export type SessionSummary = Database['public']['Functions']['get_session_summary']['Returns'][number];

export const sessionRepository = {
  /** El cliente genera el UUID para que funcione sin conexión (RNF-01). */
  start(playlistId: string, sessionId: string) {
    return supabase.rpc('start_session', { p_playlist_id: playlistId, p_session_id: sessionId });
  },

  /** Sesión en curso de esa playlist, si el usuario la dejó a medias. */
  findInProgress(playlistId: string) {
    return supabase
      .from('workout_sessions')
      .select('*')
      .eq('playlist_id', playlistId)
      .eq('status', 'IN_PROGRESS')
      .order('started_at', { ascending: false })
      .limit(1)
      .maybeSingle();
  },

  getById(sessionId: string) {
    return supabase.from('workout_sessions').select('*').eq('id', sessionId).maybeSingle();
  },

  /** Series ya registradas (al retomar una sesión). */
  getLogs(sessionId: string) {
    return supabase.from('session_set_logs').select('*').eq('session_id', sessionId).order('set_number');
  },

  logSet(log: SetLogInsert) {
    return supabase.from('session_set_logs').upsert(log, { onConflict: 'session_id,playlist_item_id,set_number' });
  },

  deleteSet(sessionId: string, playlistItemId: string, setNumber: number) {
    return supabase
      .from('session_set_logs')
      .delete()
      .eq('session_id', sessionId)
      .eq('playlist_item_id', playlistItemId)
      .eq('set_number', setNumber);
  },

  /** Descanso real entre series: alimenta el descanso adaptativo (RF-22). */
  logRest(sessionId: string, playlistItemId: string, seconds: number) {
    return supabase
      .from('session_pauses')
      .insert({ session_id: sessionId, playlist_item_id: playlistItemId, duration_sec: seconds, reason: 'REST_BLOCK' });
  },

  previousSets(exerciseId: string) {
    return supabase.rpc('get_previous_sets', { p_exercise_id: exerciseId });
  },

  /** Sobrecarga progresiva (RF-26): kilos o repeticiones sugeridos según las últimas 3 sesiones. */
  suggestLoad(exerciseId: string) {
    return supabase.rpc('suggest_load', { p_exercise_id: exerciseId });
  },

  finish(sessionId: string, status: 'COMPLETED' | 'ABANDONED', rpe?: number | null, note?: string | null) {
    return supabase.rpc('finish_session', {
      p_session_id: sessionId,
      p_status: status,
      p_rpe: rpe ?? undefined,
      p_note: note ?? undefined,
    });
  },

  summary(sessionId: string) {
    return supabase.rpc('get_session_summary', { p_session_id: sessionId });
  },

  adaptiveRest(playlistId: string) {
    return supabase.rpc('get_adaptive_rest', { p_playlist_id: playlistId });
  },
};
