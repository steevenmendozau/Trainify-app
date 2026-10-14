// PlaylistEditorService — editor de rutinas (RF-07 crear/editar, RF-08 configurar bloques,
// RF-09 bloques especiales; CU-07, CU-08). El borrador vive en memoria; aquí están las funciones
// puras que lo convierten desde/hacia la base y lo validan con las mismas reglas que save_playlist.
import {
  playlistRepository,
  type PlaylistSummary,
  type SavePlaylistHeader,
  type SavePlaylistItem,
} from '@/repositories/playlist.repository';
import type { PlaylistBlock } from '@/services/playlist-detail.service';

export type SpecialKind = 'REST' | 'HYDRATION' | 'WARMUP' | 'STRETCH';
export type Visibility = 'PRIVATE' | 'PUBLIC';

/** Lo mínimo del ejercicio que el editor necesita para pintar la fila. */
export type EditorExercise = Pick<NonNullable<PlaylistBlock['exercise']>, 'id' | 'name' | 'muscle_group' | 'thumbnail_url'>;

export type DraftExercise = {
  /** Id local estable para la lista (los bloques nuevos aún no tienen id en la base) */
  key: string;
  /** Id en la base si el bloque ya existía (se envía por si save_playlist hace upsert) */
  id?: string;
  kind: 'EXERCISE';
  exercise: EditorExercise;
  sets: number | null;
  /** Toggle repeticiones / duración. Se guardan ambos valores, pero solo se envía el del modo activo. */
  mode: 'reps' | 'time';
  reps: number | null;
  duration_sec: number | null;
  rest_sec: number | null;
  weight_kg: number | null;
};

export type DraftSpecial = {
  key: string;
  id?: string;
  kind: SpecialKind;
  duration_sec: number | null;
  notes: string | null;
};

export type DraftBlock = DraftExercise | DraftSpecial;

export type PlaylistDraft = {
  /** undefined = rutina nueva */
  id?: string;
  name: string;
  description: string;
  visibility: Visibility;
  /** El orden del arreglo es el orden de la rutina */
  blocks: DraftBlock[];
};

type ExerciseField = 'sets' | 'reps' | 'duration_sec' | 'rest_sec' | 'weight_kg';
type SpecialField = 'duration_sec' | 'notes';

export type DraftErrors = {
  name?: string;
  description?: string;
  /** Errores que no son de un campo (p. ej. "agrega al menos un ejercicio") */
  general?: string;
  /** Por bloque (key) y por campo */
  blocks: Record<string, Partial<Record<ExerciseField | SpecialField, string>>>;
};

export const SPECIAL_KINDS: SpecialKind[] = ['WARMUP', 'REST', 'HYDRATION', 'STRETCH'];

/** Duración por defecto de cada bloque especial, en segundos */
export const SPECIAL_DEFAULTS: Record<SpecialKind, number> = {
  WARMUP: 300,
  REST: 120,
  HYDRATION: 30,
  STRETCH: 180,
};

const EXERCISE_DEFAULTS = { sets: 3, reps: 10, duration_sec: 45, rest_sec: 90 };

// Límites de cordura del formulario (la base solo exige los campos; esto evita errores de tipeo)
export const LIMITS = {
  name: 80,
  description: 500,
  notes: 80,
  sets: 20,
  reps: 100,
  duration_sec: 3600,
  rest_sec: 900,
  weight_kg: 500,
};

let keySeq = 0;
const newKey = () => `b${Date.now().toString(36)}${(keySeq++).toString(36)}`;

const isSpecial = (kind: string): kind is SpecialKind => (SPECIAL_KINDS as string[]).includes(kind);

// ─── Construcción del borrador ────────────────────────────────────────────────

export function emptyDraft(): PlaylistDraft {
  return { name: '', description: '', visibility: 'PRIVATE', blocks: [] };
}

export function makeExerciseBlock(exercise: EditorExercise): DraftExercise {
  return {
    key: newKey(),
    kind: 'EXERCISE',
    exercise: { id: exercise.id, name: exercise.name, muscle_group: exercise.muscle_group, thumbnail_url: exercise.thumbnail_url },
    sets: EXERCISE_DEFAULTS.sets,
    mode: 'reps',
    reps: EXERCISE_DEFAULTS.reps,
    duration_sec: null,
    rest_sec: EXERCISE_DEFAULTS.rest_sec,
    weight_kg: null,
  };
}

export function makeSpecialBlock(kind: SpecialKind): DraftSpecial {
  return { key: newKey(), kind, duration_sec: SPECIAL_DEFAULTS[kind], notes: null };
}

/** Cambia repeticiones ↔ duración. Si el modo nuevo no tenía valor, se le pone el predeterminado. */
export function toggleMode(block: DraftExercise): DraftExercise {
  return block.mode === 'reps'
    ? { ...block, mode: 'time', duration_sec: block.duration_sec ?? EXERCISE_DEFAULTS.duration_sec }
    : { ...block, mode: 'reps', reps: block.reps ?? EXERCISE_DEFAULTS.reps };
}

/** Convierte la rutina leída de la base en un borrador editable. */
export function fromLoaded(summary: PlaylistSummary, items: PlaylistBlock[]): PlaylistDraft {
  const blocks: DraftBlock[] = [];
  for (const item of items) {
    if (item.kind === 'EXERCISE') {
      // Un ejercicio que ya no se puede leer (p. ej. personalizado de otra cuenta) se omite
      if (!item.exercise) continue;
      blocks.push({
        key: newKey(),
        id: item.id,
        kind: 'EXERCISE',
        exercise: item.exercise,
        sets: item.sets,
        mode: item.reps === null && item.duration_sec !== null ? 'time' : 'reps',
        reps: item.reps,
        duration_sec: item.duration_sec,
        rest_sec: item.rest_sec,
        weight_kg: item.weight_kg === null ? null : Number(item.weight_kg),
      });
    } else if (isSpecial(item.kind)) {
      blocks.push({
        key: newKey(),
        id: item.id,
        kind: item.kind,
        // Datos antiguos podrían traer el tiempo del descanso en rest_sec
        duration_sec: item.duration_sec ?? item.rest_sec,
        notes: item.notes,
      });
    }
  }
  return {
    id: summary.id ?? undefined,
    name: summary.name ?? '',
    description: summary.description ?? '',
    visibility: summary.visibility === 'PUBLIC' ? 'PUBLIC' : 'PRIVATE',
    blocks,
  };
}

/**
 * ¿Quitar este bloque debe pedir confirmación? Sí si el usuario puso algo de su parte:
 * - Ejercicio: ya estaba guardado en la rutina, o cambió series, reps/duración, descanso o peso.
 * - Especial: tiene nota, o su duración ya no es la predeterminada.
 */
export function needsRemoveConfirmation(block: DraftBlock) {
  if (block.kind === 'EXERCISE') {
    if (block.id) return true;
    return (
      block.sets !== EXERCISE_DEFAULTS.sets ||
      block.mode !== 'reps' ||
      block.reps !== EXERCISE_DEFAULTS.reps ||
      block.rest_sec !== EXERCISE_DEFAULTS.rest_sec ||
      block.weight_kg !== null
    );
  }
  return !!block.notes?.trim() || block.duration_sec !== SPECIAL_DEFAULTS[block.kind];
}

// ─── Validación ───────────────────────────────────────────────────────────────

function checkInt(value: number | null, { min, max, label, required }: { min: number; max: number; label: string; required: boolean }) {
  // Concordancia: "las series deben…", "la duración debe…"
  const plural = /^l[ao]s /.test(label);
  const must = plural ? 'deben' : 'debe';
  const can = plural ? 'pueden' : 'puede';
  if (value === null) return required ? `Indica ${label}.` : undefined;
  if (!Number.isInteger(value)) return `${capitalize(label)} ${must} ser un número entero.`;
  if (value < min) return `${capitalize(label)} ${must} ser al menos ${min}.`;
  if (value > max) return `${capitalize(label)} no ${can} pasar de ${max}.`;
  return undefined;
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Mismas reglas que save_playlist (CU-07, CU-08), con mensajes en español. */
export function validateDraft(draft: PlaylistDraft): DraftErrors {
  const errors: DraftErrors = { blocks: {} };

  const name = draft.name.trim();
  if (!name) errors.name = 'Ponle un nombre a la rutina.';
  else if (name.length > LIMITS.name) errors.name = `El nombre no puede pasar de ${LIMITS.name} caracteres.`;
  if (draft.description.trim().length > LIMITS.description) {
    errors.description = `La descripción no puede pasar de ${LIMITS.description} caracteres.`;
  }

  // CU-07, flujo de excepción 1
  if (!draft.blocks.some((b) => b.kind === 'EXERCISE')) {
    errors.general = 'Agrega al menos un ejercicio para guardar la rutina.';
  }

  for (const block of draft.blocks) {
    const e: DraftErrors['blocks'][string] = {};
    if (block.kind === 'EXERCISE') {
      e.sets = checkInt(block.sets, { min: 1, max: LIMITS.sets, label: 'las series', required: true });
      // CU-08, flujo alternativo 1: repeticiones O duración, según el toggle
      if (block.mode === 'reps') {
        e.reps = checkInt(block.reps, { min: 1, max: LIMITS.reps, label: 'las repeticiones', required: true });
      } else {
        e.duration_sec = checkInt(block.duration_sec, { min: 1, max: LIMITS.duration_sec, label: 'la duración', required: true });
      }
      e.rest_sec = checkInt(block.rest_sec, { min: 0, max: LIMITS.rest_sec, label: 'el descanso', required: false });
      if (block.weight_kg !== null) {
        if (Number.isNaN(block.weight_kg) || block.weight_kg < 0) e.weight_kg = 'El peso no puede ser negativo.';
        else if (block.weight_kg > LIMITS.weight_kg) e.weight_kg = `El peso no puede pasar de ${LIMITS.weight_kg} kg.`;
      }
    } else {
      e.duration_sec = checkInt(block.duration_sec, { min: 1, max: LIMITS.duration_sec, label: 'la duración', required: true });
      if ((block.notes ?? '').length > LIMITS.notes) e.notes = `La nota no puede pasar de ${LIMITS.notes} caracteres.`;
    }
    const clean = Object.fromEntries(Object.entries(e).filter(([, msg]) => msg));
    if (Object.keys(clean).length > 0) errors.blocks[block.key] = clean;
  }

  return errors;
}

export const hasErrors = (e: DraftErrors) =>
  !!(e.name || e.description || e.general || Object.keys(e.blocks).length > 0);

/** Primer mensaje de error, para el aviso al intentar guardar. */
export function firstError(e: DraftErrors) {
  return e.name ?? e.description ?? e.general ?? Object.values(e.blocks).flatMap((b) => Object.values(b))[0];
}

// ─── Serialización ────────────────────────────────────────────────────────────

const orUndefined = <T>(v: T | null) => (v === null ? undefined : v);

/** p_items de save_playlist. Garantiza reps XOR duration_sec y que los especiales no lleven exercise_id. */
export function toSaveItems(draft: PlaylistDraft): SavePlaylistItem[] {
  return draft.blocks.map((block): SavePlaylistItem => {
    if (block.kind === 'EXERCISE') {
      return {
        id: block.id,
        kind: 'EXERCISE',
        exercise_id: block.exercise.id,
        sets: orUndefined(block.sets),
        // Solo el campo del modo activo; el otro se queda en memoria por si el usuario vuelve a cambiar
        reps: block.mode === 'reps' ? orUndefined(block.reps) : undefined,
        duration_sec: block.mode === 'time' ? orUndefined(block.duration_sec) : undefined,
        rest_sec: orUndefined(block.rest_sec),
        weight_kg: orUndefined(block.weight_kg),
      };
    }
    return {
      id: block.id,
      kind: block.kind,
      duration_sec: orUndefined(block.duration_sec),
      notes: block.notes?.trim() || undefined,
    };
  });
}

function toSaveHeader(draft: PlaylistDraft): SavePlaylistHeader {
  return {
    id: draft.id,
    name: draft.name.trim(),
    description: draft.description.trim() || null,
    visibility: draft.visibility,
  };
}

/** Huella de lo que se guardaría: si cambia respecto de la inicial, hay cambios sin guardar. */
export function draftSnapshot(draft: PlaylistDraft) {
  return JSON.stringify({ header: toSaveHeader(draft), items: toSaveItems(draft) });
}

// ─── Acceso a datos ───────────────────────────────────────────────────────────

/** Traduce los errores de la base a algo que el usuario entienda. */
function saveErrorMessage(error: { code?: string; message: string }) {
  // 42501: RLS (no es tu rutina o usaste un ejercicio personalizado de otra persona)
  if (error.code === '42501') return 'No tienes permiso para guardar esta rutina o alguno de sus ejercicios.';
  // 23503: un ejercicio ya no existe
  if (error.code === '23503') return 'Uno de los ejercicios ya no existe. Quítalo y vuelve a intentar.';
  // P0001 / 23514: reglas de save_playlist (exercise_id, sets, reps XOR duración, mínimo un ejercicio)
  if (error.code === 'P0001' || error.code === '23514') {
    return 'La rutina tiene un bloque incompleto. Revisa series, repeticiones o duración y vuelve a intentar.';
  }
  return 'No se pudo guardar la rutina. Revisa tu conexión y vuelve a intentar.';
}

export const playlistEditorService = {
  /** Rutina propia lista para editar. Lanza Error si no existe o es de otra persona. */
  async loadForEdit(playlistId: string, userId: string): Promise<PlaylistDraft> {
    const [summaryRes, itemsRes] = await Promise.all([
      playlistRepository.getSummary(playlistId),
      playlistRepository.getItems(playlistId),
    ]);
    if (summaryRes.error || itemsRes.error) throw new Error('No se pudo cargar la rutina.');
    const summary = summaryRes.data;
    if (!summary) throw new Error('Esta rutina no existe o es privada.');
    if (summary.owner_id !== userId) {
      throw new Error('Solo puedes editar tus propias rutinas. Duplícala para tener una copia editable.');
    }
    return fromLoaded(summary, itemsRes.data ?? []);
  },

  /** Valida, guarda cabecera y bloques en una transacción y devuelve el id de la rutina. */
  async savePlaylist(draft: PlaylistDraft): Promise<string> {
    const errors = validateDraft(draft);
    if (hasErrors(errors)) throw new Error(firstError(errors));

    const { data, error } = await playlistRepository.savePlaylist(toSaveHeader(draft), toSaveItems(draft));
    if (error || !data) throw new Error(error ? saveErrorMessage(error) : 'No se pudo guardar la rutina.');
    return data;
  },

  /** Reordenado rápido fuera del editor: itemIds debe traer TODOS los bloques. */
  async reorderItems(playlistId: string, itemIds: string[]) {
    if (itemIds.length === 0) throw new Error('La rutina no tiene bloques que ordenar.');
    if (new Set(itemIds).size !== itemIds.length) throw new Error('Hay bloques repetidos en el nuevo orden.');
    const { error } = await playlistRepository.reorderItems(playlistId, itemIds);
    if (error) throw new Error(error.code === '42501' ? 'Solo puedes ordenar tus propias rutinas.' : 'No se pudo guardar el nuevo orden.');
  },
};
