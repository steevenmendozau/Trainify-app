// WorkoutSessionService — lógica del modo reproducción (patrón State del SRS §7.5).
// Prepara los ejercicios con sus series planificadas, los valores de la sesión anterior,
// el descanso sugerido y la sugerencia de carga; registra cada serie y cierra la sesión.
import { randomUUID } from 'expo-crypto';

import { playlistRepository } from '@/repositories/playlist.repository';
import { sessionRepository, type SessionSummary } from '@/repositories/session.repository';
import { exerciseService } from '@/services/exercise.service';
import type { PlaylistBlock } from '@/services/playlist-detail.service';
import { unwrap } from '@/lib/unwrap';
import { currentLanguage, localizeBlocks, strings } from '@/i18n';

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
  /** Demostración (GIF, video o, si es null, la secuencia de frames) — ver ExerciseDemo */
  mediaUrl: string | null;
  frames: string[];
  poster: string | null;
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

// Escala de sensación que ve el usuario. Cada nivel se guarda como un RPE de 1 a 10 porque
// suggest_load lo promedia: hasta 7 sube la carga, desde 9 la baja. Exigente (7) es el último
// nivel que todavía permite subir y Al límite (10) siempre pide bajar.
export const FEELINGS = [
  { key: 'veryEasy', rpe: 3 },
  { key: 'easy', rpe: 5 },
  { key: 'challenging', rpe: 7 },
  { key: 'veryHard', rpe: 8 },
  { key: 'max', rpe: 10 },
] as const;

export type FeelingKey = (typeof FEELINGS)[number]['key'];

/** Sensación de un RPE guardado: el nivel más bajo que lo cubre (también sirve para las valoraciones viejas de 1 a 10). */
export const feelingForRpe = (rpe: number): FeelingKey => (FEELINGS.find((f) => rpe <= f.rpe) ?? FEELINGS.at(-1)!).key;

export type SessionFeedback = { rpe: number; note: string };

type SummaryRecord = {
  exercise_id: string;
  exercise: string;
  exercise_es?: string | null;
  weight_kg: number;
  previous_kg: number | null;
  delta_kg: number;
};

/** Lo que muestra la tarjeta de "Compartir logro" (Figma 210:725). */
export type Achievement = {
  playlistName: string;
  startedAt: string | null;
  minutes: number;
  sets: number;
  /** "7.6t" o "540kg", como en el resumen */
  volume: string;
  /** Mayor mejora de la sesión; null si no hubo récord */
  record: { exercise: string; weightKg: number; deltaKg: number } | null;
  /** Mejor peso del ejercicio del récord en sus últimas sesiones, de la más vieja a la más nueva */
  chart: number[];
};

export const formatVolume = (kg: number) => (kg >= 1000 ? `${(kg / 1000).toFixed(1)}t` : `${Math.round(kg)}kg`);

/** Motivo de suggest_load (reason_code) → frase en el idioma activo */
function suggestionReason(code: string) {
  const r = strings().session.suggestionReasons;
  return code === 'MISSED_REPS' ? r.DECREASE_REPS : code === 'HIGH_RPE' ? r.DECREASE_RPE : r.INCREASE;
}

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
      reason: suggestionReason(row.reason_code),
    };
  }
  if (row.suggested_reps != null && row.last_reps != null) {
    return {
      kind: 'reps',
      action: row.action,
      current: row.last_reps,
      suggested: row.suggested_reps,
      reason: suggestionReason(row.reason_code),
    };
  }
  return null;
}

export const sessionService = {
  /** Retoma la sesión en curso de la playlist o crea una nueva (CU-10). */
  async startOrResume(playlistId: string): Promise<ActiveSession> {
    const summary = unwrap(await playlistRepository.getSummary(playlistId), 'playlist');
    if (!summary) throw new Error(strings().session.errors.notFound);

    const existing = unwrap(await sessionRepository.findInProgress(playlistId), 'findSession');
    const sessionId = existing?.id ?? unwrap(await sessionRepository.start(playlistId, randomUUID()), 'startSession');

    const [blocks, logs, rests] = await Promise.all([
      playlistRepository.getItems(playlistId).then((r) => localizeBlocks(unwrap(r, 'exercises') ?? [])),
      sessionRepository.getLogs(sessionId).then((r) => unwrap(r, 'progress') ?? []),
      sessionRepository.adaptiveRest(playlistId).then((r) => unwrap(r, 'rest') ?? []),
    ]);

    const exerciseBlocks = blocks.filter(
      (b): b is PlaylistBlock & { exercise: NonNullable<PlaylistBlock['exercise']> } =>
        Boolean(b.kind === 'EXERCISE' && b.exercise),
    );

    // Valores de la sesión anterior y sugerencia de carga, un pedido de cada uno por ejercicio (en paralelo)
    const exerciseIds = [...new Set(exerciseBlocks.map((b) => b.exercise.id))];
    const [previousRows, suggestions] = await Promise.all([
      Promise.all(exerciseIds.map(async (id) => unwrap(await sessionRepository.previousSets(id), 'history') ?? [])),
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
        mediaUrl: b.exercise.media_url,
        frames: b.exercise.media_urls ?? [],
        poster: b.exercise.thumbnail_url ?? b.exercise.media_urls?.[0] ?? null,
        restSec: b.rest_sec ?? 60,
        suggestedRestSec: rest?.suggested_rest_sec ?? null,
        suggestion: suggestionByExercise[b.exercise.id] ?? null,
        sets: Array.from({ length: b.sets ?? 1 }, (_, i) => {
          const setNumber = i + 1;
          const logged = logs.find((l) => l.playlist_item_id === b.id && l.set_number === setNumber);
          const prev = previous.find((p) => p.set_number === setNumber) ?? previous.at(-1);
          return {
            setNumber,
            weightKg:
              logged?.weight_kg != null
                ? Number(logged.weight_kg)
                : b.weight_kg != null
                  ? Number(b.weight_kg)
                  : prev?.weight_kg != null
                    ? Number(prev.weight_kg)
                    : null,
            reps: logged?.reps_done ?? b.reps ?? prev?.reps_done ?? null,
            durationSec: b.duration_sec,
            done: !!logged,
            previous: prev
              ? { weightKg: prev.weight_kg != null ? Number(prev.weight_kg) : null, reps: prev.reps_done }
              : null,
          };
        }),
      };
    });

    if (exercises.length === 0) throw new Error(strings().session.errors.empty);
    return { sessionId, playlistId, playlistName: summary.name ?? strings().session.workout, exercises };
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
    if (error) throw new Error(strings().session.errors.saveSet);
  },

  async undoSet(sessionId: string, exercise: SessionExercise, set: PlannedSet) {
    const { error } = await sessionRepository.deleteSet(sessionId, exercise.itemId, set.setNumber);
    if (error) throw new Error(strings().session.errors.undoSet);
  },

  /** Descanso real entre dos series; se ignoran los tiempos absurdos (RF-22). */
  async logRest(sessionId: string, exercise: SessionExercise, seconds: number) {
    if (seconds < 5 || seconds > 3600) return;
    await sessionRepository.logRest(sessionId, exercise.itemId, Math.round(seconds));
  },

  /** Cierra la sesión. Sin feedback (el usuario omitió la valoración) igual queda completada (CU-11 FA-1). */
  async finish(sessionId: string, status: 'COMPLETED' | 'ABANDONED' = 'COMPLETED', feedback?: SessionFeedback) {
    if (feedback && (!Number.isInteger(feedback.rpe) || feedback.rpe < 1 || feedback.rpe > 10)) {
      throw new Error(strings().session.errors.rpeRange);
    }
    const note = feedback?.note.trim().slice(0, RPE_NOTE_MAX) || null;
    const { error } = await sessionRepository.finish(sessionId, status, feedback?.rpe ?? null, note);
    if (error) throw new Error(strings().session.errors.finish);
  },

  async summary(sessionId: string): Promise<SessionSummary> {
    const rows = unwrap(await sessionRepository.summary(sessionId), 'summary') ?? [];
    return rows[0] ?? { duration_sec: 0, total_sets: 0, volume_kg: 0, records: [] };
  },

  async achievement(sessionId: string, userId: string): Promise<Achievement> {
    const [summary, session] = await Promise.all([
      this.summary(sessionId),
      sessionRepository.getById(sessionId).then((r) => unwrap(r, 'summary')),
    ]);
    const top = ((summary.records as SummaryRecord[] | null) ?? [])[0];
    // La gráfica es opcional: si falla el historial, la tarjeta se muestra igual sin ella
    const chart = top
      ? await exerciseService
          .getExerciseProgress(userId, top.exercise_id)
          .then((p) => p.chart)
          .catch(() => [])
      : [];

    return {
      playlistName: session?.playlist_name ?? strings().session.workout,
      startedAt: session?.started_at ?? null,
      minutes: Math.max(1, Math.round(summary.duration_sec / 60)),
      sets: summary.total_sets,
      volume: formatVolume(Number(summary.volume_kg)),
      record: top
        ? {
            exercise: currentLanguage() === 'es' ? (top.exercise_es ?? top.exercise) : top.exercise,
            weightKg: Number(top.weight_kg),
            deltaKg: Number(top.delta_kg),
          }
        : null,
      chart,
    };
  },
};
