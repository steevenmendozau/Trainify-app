// CalendarRepository — agenda de entrenamientos (RF-14, RF-15, RF-16).
// get_calendar expande las recurrencias del rango pedido y marca los días entrenados.
import type { Database } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

export type CalendarRow = Database['public']['Functions']['get_calendar']['Returns'][number];
export type ScheduledWorkout = Database['public']['Tables']['scheduled_workouts']['Row'];
export type ScheduledWorkoutInsert = Database['public']['Tables']['scheduled_workouts']['Insert'];

export const calendarRepository = {
  /** Días entre from y to (YYYY-MM-DD, máximo 366) en la zona horaria del dispositivo. */
  getCalendar(from: string, to: string, tz: string) {
    return supabase.rpc('get_calendar', { p_from: from, p_to: to, p_tz: tz });
  },

  /** Sesiones completadas entre dos instantes (ISO), con sus series para sumar volumen. */
  completedSessions(fromIso: string, toIso: string) {
    return supabase
      .from('workout_sessions')
      .select('id, playlist_name, started_at, total_duration_sec, rpe, session_set_logs(reps_done, weight_kg)')
      .eq('status', 'COMPLETED')
      .gte('started_at', fromIso)
      .lt('started_at', toIso)
      .order('started_at');
  },

  /** Asignaciones del usuario: sirven para saber si una rutina del día se repite. */
  scheduled() {
    return supabase.from('scheduled_workouts').select('*');
  },

  schedule(rows: ScheduledWorkoutInsert[]) {
    return supabase.from('scheduled_workouts').insert(rows);
  },

  unschedule(id: string) {
    return supabase.from('scheduled_workouts').delete().eq('id', id);
  },

  /** Ids de las rutinas guardadas con ❤ (para ofrecerlas al asignar). */
  savedIds() {
    return supabase.from('saved_playlists').select('playlist_id').order('created_at', { ascending: false });
  },

  /** Rutinas que se pueden asignar: las propias y las guardadas (RLS deja ver propias + públicas). */
  routineOptions(userId: string, savedIds: string[]) {
    const filter = savedIds.length ? `owner_id.eq.${userId},id.in.(${savedIds.join(',')})` : `owner_id.eq.${userId}`;
    return supabase
      .from('playlist_summaries')
      .select('id, owner_id, name, cover_url, cover_thumb_url, est_minutes, exercise_count, muscle_groups')
      .or(filter)
      .gt('exercise_count', 0)
      .order('updated_at', { ascending: false });
  },
};
