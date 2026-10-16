// WorkoutSessionService — lógica del modo reproducción (patrón State del SRS §7.5).
// Prepara los ejercicios con sus series planificadas, los valores de la sesión anterior,
// el descanso sugerido y la sugerencia de carga; registra cada serie y cierra la sesión.
import { playlistRepository } from '@/repositories/playlist.repository';
import { sessionRepository, type SessionSummary } from '@/repositories/session.repository';
import type { PlaylistBlock } from '@/services/playlist-detail.service';

export type PlannedSet = {
  setNumber: number;
  weightKg: number | null;
  reps: number | null;
  durationSec: number | null;
  done: boolean;
  /** Valores de la última vez que hizo este ejercicio ("ant. 77.5kg") */
  previous: { weightKg: number | null; reps: number | null } | null;
};

/**
 * Sugerencia de carga para hoy (RF-26). Con peso se ajustan los kilos; en ejercicios de peso
 * corporal, las repeticiones. Solo existe cuando conviene subir o bajar: "mantener" no se muestra.
 */
export type LoadSuggestion = {
  kind: 'weight' | 'reps';
  action: 'INCREASE' | 'DECREASE';
  current: number;
  suggested: number;
  reason: string;
};

export type SessionExercise = {
  itemId: string;
  exerciseId: string;
  name: string;
  muscleGroup: string;
  mediaUrl: string | null;
  restSec: number;
  /** Descanso que suele tomar el usuario en este ejercicio (RF-22) */
  suggestedRestSec: number | null;
  suggestion: LoadSuggestion | null;
  sets: PlannedSet[];
};

export type ActiveSession = {
  sessionId: string;
  playlistId: string;
  playlistName: string;
  exercises: SessionExercise[];
};

// Valoración de esfuerzo percibido al terminar (RF-25)
export const RPE_NOTE_MAX = 280;

const RPE_LABELS: [number, string][] = [
  [2, 'Muy fácil'],
  [4, 'Fácil'],
  [6, 'Moderado'],
  [8, 'Difícil'],
  [9, 'Muy difícil'],
  [10, 'Esfuerzo máximo'],
];

export const rpeLabel = (rpe: number) => RPE_LABELS.find(([max]) => rpe <= max)?.[1] ?? '';

export type SessionFeedback = { rpe: number; note: string };

const unwrap = <T>({ data, error }: { data: T | null; error: { message: string } | null }, what: string): T => {
  if (error) throw new Error(`No se pudo ${what}.`);
  return data as T;
};

// Si la sugerencia falla la sesión arranca igual, solo que sin ella
async function loadSuggestion(exerciseId: string): Promise<LoadSuggestion | null> {
  const { data, error } = await sessionRepository.suggestLoad(exerciseId);
  const row = data?.[0];
  if (error || !row || (row.action !== 'INCREASE' && row.action !== 'DECREASE')) return null;
  if (row.suggested_weight_kg != null && row.last_weight_kg != null) {
    return {
      kind: 'weight',
      action: row.action,
      current: Number(row.last_weight_kg),
      suggested: Number(row.suggested_weight_kg),
      reason: row.reason,
    };
  }
  if (row.suggested_reps != null && row.last_reps != null) {
    return { kind: 'reps', action: row.action, current: row.last_reps, suggested: row.suggested_reps, reason: row.reason };
  }
  return null;
}

export const sessionService = {
  /** Retoma la sesión en curso de la playlist o crea una nueva (CU-10). */
  async startOrResume(playlistId: string): Promise<ActiveSession> {
    const summary = unwrap(await playlistRepository.getSummary(playlistId), 'cargar la rutina');
    if (!summary) throw new Error('Esta rutina no existe o es privada.');

    const existing = unwrap(await sessionRepository.findInProgress(playlistId), 'buscar tu sesión');
    const sessionId =
      existing?.id ??
      unwrap(await sessionRepository.start(playlistId, globalThis.crypto.randomUUID()), 'empezar la sesión');

    const [blocks, logs, rests] = await Promise.all([
      playlistRepository.getItems(playlistId).then((r) => unwrap(r, 'cargar los ejercicios') ?? []),
      sessionRepository.getLogs(sessionId).then((r) => unwrap(r, 'cargar tu progreso') ?? []),
      sessionRepository.adaptiveRest(playlistId).then((r) => unwrap(r, 'calcular el descanso') ?? []),
    ]);

    const exerciseBlocks = blocks.filter((b): b is PlaylistBlock & { exercise: NonNullable<PlaylistBlock['exercise']> } =>
      Boolean(b.kind === 'EXERCISE' && b.exercise),
    );

    // Valores de la sesión anterior y sugerencia de carga, un pedido de cada uno por ejercicio (en paralelo)
    const exerciseIds = [...new Set(exerciseBlocks.map((b) => b.exercise.id))];
    const [previousRows, suggestions] = await Promise.all([
      Promise.all(
        exerciseIds.map(async (id) => unwrap(await sessionRepository.previousSets(id), 'cargar tu historial') ?? []),
      ),
      Promise.all(exerciseIds.map(loadSuggestion)),
    ]);
    const previousByExercise = Object.fromEntries(exerciseIds.map((id, i) => [id, previousRows[i]]));
    const suggestionByExercise = Object.fromEntries(exerciseIds.map((id, i) => [id, suggestions[i]]));

    const exercises: SessionExercise[] = exerciseBlocks.map((b) => {
      const previous = previousByExercise[b.exercise.id] ?? [];
      const rest = rests.find((r) => r.playlist_item_id === b.id);
      return {
        itemId: b.id,
        exerciseId: b.exercise.id,
        name: b.exercise.name,
        muscleGroup: b.exercise.muscle_group,
        mediaUrl: b.exercise.media_url ?? b.exercise.thumbnail_url,
        restSec: b.rest_sec ?? 60,
        suggestedRestSec: rest?.suggested_rest_sec ?? null,
        suggestion: suggestionByExercise[b.exercise.id] ?? null,
        sets: Array.from({ length: b.sets ?? 1 }, (_, i) => {
          const setNumber = i + 1;
          const logged = logs.find((l) => l.playlist_item_id === b.id && l.set_number === setNumber);
          const prev = previous.find((p) => p.set_number === setNumber) ?? previous.at(-1);
          return {
            setNumber,
            weightKg: logged?.weight_kg != null ? Number(logged.weight_kg) : (b.weight_kg != null ? Number(b.weight_kg) : (prev?.weight_kg != null ? Number(prev.weight_kg) : null)),
            reps: logged?.reps_done ?? b.reps ?? prev?.reps_done ?? null,
            durationSec: b.duration_sec,
            done: !!logged,
            previous: prev ? { weightKg: prev.weight_kg != null ? Number(prev.weight_kg) : null, reps: prev.reps_done } : null,
          };
        }),
      };
    });

    if (exercises.length === 0) throw new Error('Esta rutina no tiene ejercicios.');
    return { sessionId, playlistId, playlistName: summary.name ?? 'Entrenamiento', exercises };
  },

  /** Marca una serie como hecha con el peso y las repeticiones finales (RF-21). */
  async completeSet(sessionId: string, exercise: SessionExercise, set: PlannedSet) {
    const { error } = await sessionRepository.logSet({
      session_id: sessionId,
      playlist_item_id: exercise.itemId,
      exercise_id: exercise.exerciseId,
      set_number: set.setNumber,
      weight_kg: set.weightKg,
      reps_done: set.reps,
      duration_sec: set.durationSec,
    });
    if (error) throw new Error('No se pudo guardar la serie.');
  },

  async undoSet(sessionId: string, exercise: SessionExercise, set: PlannedSet) {
    const { error } = await sessionRepository.deleteSet(sessionId, exercise.itemId, set.setNumber);
    if (error) throw new Error('No se pudo deshacer la serie.');
  },

  /** Descanso real entre dos series; se ignoran los tiempos absurdos (RF-22). */
  async logRest(sessionId: string, exercise: SessionExercise, seconds: number) {
    if (seconds < 5 || seconds > 3600) return;
    await sessionRepository.logRest(sessionId, exercise.itemId, Math.round(seconds));
  },

  /** Cierra la sesión. Sin feedback (el usuario omitió la valoración) igual queda completada (CU-11 FA-1). */
  async finish(sessionId: string, status: 'COMPLETED' | 'ABANDONED' = 'COMPLETED', feedback?: SessionFeedback) {
    if (feedback && (!Number.isInteger(feedback.rpe) || feedback.rpe < 1 || feedback.rpe > 10)) {
      throw new Error('Elige un número del 1 al 10.');
    }
    const note = feedback?.note.trim().slice(0, RPE_NOTE_MAX) || null;
    const { error } = await sessionRepository.finish(sessionId, status, feedback?.rpe ?? null, note);
    if (error) throw new Error('No se pudo cerrar la sesión.');
  },

  async summary(sessionId: string): Promise<SessionSummary> {
    const rows = unwrap(await sessionRepository.summary(sessionId), 'cargar el resumen') ?? [];
    return rows[0] ?? { duration_sec: 0, total_sets: 0, volume_kg: 0, records: [] };
  },
};
