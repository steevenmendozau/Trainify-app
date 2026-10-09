// ExerciseRepository — banco de ejercicios (RF-04, RF-05) y ejercicios personalizados (RF-06).
// RLS: el banco general lo ve cualquiera; los CUSTOM solo su dueño. Storage solo deja escribir en <user_id>/.
import type { Database } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

export type Exercise = Database['public']['Tables']['exercises']['Row'];
export type ExerciseInsert = Database['public']['Tables']['exercises']['Insert'];
export type ExerciseSearchArgs = Database['public']['Functions']['search_exercises']['Args'];
export type ExerciseFilterOptions = Database['public']['Functions']['exercise_filter_options']['Returns'][number];

/** Payload de un ejercicio propio: owner_id y source los fija el repositorio. */
export type CustomExerciseInsert = Omit<ExerciseInsert, 'owner_id' | 'source'>;

const MEDIA_BUCKET = 'exercise-media';

export const exerciseRepository = {
  search(params: ExerciseSearchArgs) {
    return supabase.rpc('search_exercises', params);
  },

  filterOptions() {
    return supabase.rpc('exercise_filter_options');
  },

  getById(id: string) {
    return supabase.from('exercises').select('*').eq('id', id).maybeSingle();
  },

  create(userId: string, payload: CustomExerciseInsert) {
    return supabase
      .from('exercises')
      .insert({ ...payload, owner_id: userId, source: 'CUSTOM' })
      .select('*')
      .single();
  },

  /** Series registradas por el usuario en este ejercicio, de la más reciente a la más antigua (RF-21). */
  getMySetLogs(userId: string, exerciseId: string, limit = 300) {
    return supabase
      .from('session_set_logs')
      .select('session_id, reps_done, weight_kg, duration_sec, completed_at, session:workout_sessions!inner(user_id)')
      .eq('exercise_id', exerciseId)
      .eq('session.user_id', userId)
      .order('completed_at', { ascending: false })
      .limit(limit);
  },

  /** Sube a exercise-media/<userId>/<fileName> y devuelve la URL pública. */
  async uploadMedia(userId: string, fileName: string, body: ArrayBuffer | Blob, contentType: string) {
    const path = `${userId}/${fileName}`;
    const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, body, { contentType });
    if (error) return { data: null, error };
    const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path);
    return { data: { path, publicUrl: data.publicUrl }, error: null };
  },
};
