// ExerciseService — banco de ejercicios con buscador y filtros (RF-04, RF-05),
// detalle de ejercicio (RF-04) y ejercicios personalizados (RF-06).
import { MUSCLE_LABELS, muscleList } from '@/lib/labels';
import { exerciseRepository, type ExerciseFilterOptions } from '@/repositories/exercise.repository';

type RawExercise = NonNullable<Awaited<ReturnType<typeof exerciseRepository.search>>['data']>[number];

export type ExerciseFilters = {
  query?: string;
  muscle?: string;
  equipment?: string;
  difficulty?: string;
  onlyCustom?: boolean;
};

export type ExerciseCard = RawExercise & {
  muscleLabel: string;
  difficultyLabel: string;
  isCustom: boolean;
};

export type ExerciseDetail = ExerciseCard & {
  secondaryLabel: string;
  equipmentLabel: string | null;
  /** Instrucciones separadas en pasos (free-exercise-db las guarda una por línea). */
  steps: string[];
};

export type ExercisePage = {
  items: ExerciseCard[];
  nextOffset: number;
  hasMore: boolean;
};

/** Imagen ya leída por la pantalla (expo-image-picker, <input type="file">…). */
export type ExerciseMediaFile = {
  body: ArrayBuffer | Blob;
  mimeType: string;
  size: number;
};

export type CustomExerciseInput = {
  name: string;
  description?: string;
  muscle_group: string;
  equipment?: string;
  difficulty?: string;
};

/** Errores por campo para la validación en vivo del formulario. */
export type CustomExerciseErrors = Partial<Record<'name' | 'muscle_group' | 'difficulty' | 'media', string>>;

/** Una sesión en la que el usuario hizo este ejercicio ("Hoy · 4×8 · 80 kg"). */
export type ExerciseSessionEntry = {
  sessionId: string;
  when: string;
  /** "4×8" o "3×45s" */
  volume: string;
  topWeight: number | null;
  topReps: number | null;
};

/** Historial del usuario en un ejercicio: récord, gráfica y últimas sesiones. */
export type ExerciseProgress = {
  /** Mejor marca: peso si alguna vez registró peso; si no, repeticiones (ejercicios sin carga). */
  record: { value: number; unit: 'kg' | 'reps' } | null;
  /** Diferencia entre la primera y la última sesión de la gráfica (+25 kg) */
  delta: number | null;
  /** Mejor marca por sesión, de la más antigua a la más reciente */
  chart: number[];
  sessions: ExerciseSessionEntry[];
};

export const PAGE_SIZE = 20;
const CHART_SESSIONS = 10;
const HISTORY_SESSIONS = 3;
const MAX_MEDIA_BYTES = 2 * 1024 * 1024;
const MEDIA_EXTENSIONS: Record<string, string> = {
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/jpeg': 'jpg',
  'image/png': 'png',
};

export const DIFFICULTY_LABELS: Record<string, string> = {
  beginner: 'Principiante',
  intermediate: 'Intermedio',
  advanced: 'Avanzado',
};

// Valores de free-exercise-db; lo que no esté aquí se muestra tal cual
export const EQUIPMENT_LABELS: Record<string, string> = {
  barbell: 'Barra',
  dumbbell: 'Mancuernas',
  cable: 'Polea',
  machine: 'Máquina',
  kettlebells: 'Kettlebells',
  bands: 'Bandas',
  'body only': 'Peso corporal',
  'medicine ball': 'Balón medicinal',
  'exercise ball': 'Fitball',
  'foam roll': 'Foam roller',
  'e-z curl bar': 'Barra Z',
  other: 'Otro',
};

export type FilterOption = { value: string; label: string };

export type ExerciseFilterChips = {
  muscles: FilterOption[];
  equipment: FilterOption[];
  difficulties: FilterOption[];
};

const toOptions = (values: string[], labels: Record<string, string>): FilterOption[] =>
  values.map((value) => ({ value, label: labels[value] ?? value }));

const unwrap = <T>({ data, error }: { data: T | null; error: { message: string } | null }, what: string): T => {
  if (error) throw new Error(`No se pudo cargar ${what}.`);
  return data as T;
};

/** '' y espacios cuentan como "sin filtro". */
const clean = (v: string | undefined) => v?.trim() || undefined;

function toCard(e: RawExercise): ExerciseCard {
  return {
    ...e,
    muscleLabel: MUSCLE_LABELS[e.muscle_group] ?? e.muscle_group,
    difficultyLabel: DIFFICULTY_LABELS[e.difficulty] ?? e.difficulty,
    isCustom: e.source === 'CUSTOM',
  };
}

/** Valida el formulario de ejercicio propio. Objeto vacío = todo bien. */
export function validateCustomExercise(input: CustomExerciseInput, file?: ExerciseMediaFile): CustomExerciseErrors {
  const errors: CustomExerciseErrors = {};
  if (!input.name.trim()) errors.name = 'Escribe el nombre del ejercicio.';
  else if (input.name.trim().length > 80) errors.name = 'El nombre no puede pasar de 80 caracteres.';
  if (!input.muscle_group) errors.muscle_group = 'Elige el grupo muscular.';
  else if (!MUSCLE_LABELS[input.muscle_group]) errors.muscle_group = 'El grupo muscular no es válido.';
  if (input.difficulty && !DIFFICULTY_LABELS[input.difficulty]) errors.difficulty = 'La dificultad no es válida.';
  if (file && !MEDIA_EXTENSIONS[file.mimeType]) errors.media = 'La imagen debe ser WebP, GIF, JPG o PNG.';
  else if (file && file.size > MAX_MEDIA_BYTES) errors.media = 'La imagen no puede pesar más de 2 MB.';
  return errors;
}

/** "Hoy", "Ayer", "Hace 4 días", "Hace 1 sem", "12 ago" */
function relativeDay(iso: string, now = new Date()) {
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(now) - startOfDay(new Date(iso))) / 86_400_000);
  if (days <= 0) return 'Hoy';
  if (days === 1) return 'Ayer';
  if (days < 7) return `Hace ${days} días`;
  if (days < 35) return `Hace ${Math.floor(days / 7)} sem`;
  return new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short' }).format(new Date(iso)).replace('.', '');
}

type RawSetLog = NonNullable<Awaited<ReturnType<typeof exerciseRepository.getMySetLogs>>['data']>[number];

/** Agrupa las series por sesión (llegan de la más reciente a la más antigua). */
function groupBySession(logs: RawSetLog[]) {
  const sessions = new Map<string, RawSetLog[]>();
  for (const log of logs) sessions.set(log.session_id, [...(sessions.get(log.session_id) ?? []), log]);

  return [...sessions.entries()].map(([sessionId, sets]): ExerciseSessionEntry => {
    const weights = sets.map((s) => Number(s.weight_kg ?? 0));
    const reps = sets.map((s) => s.reps_done ?? 0);
    const topWeight = Math.max(...weights);
    const topReps = Math.max(...reps);
    const duration = Math.max(...sets.map((s) => s.duration_sec ?? 0));
    return {
      sessionId,
      when: relativeDay(sets[0]!.completed_at),
      volume: topReps > 0 ? `${sets.length}×${topReps}` : `${sets.length}×${duration}s`,
      topWeight: topWeight > 0 ? topWeight : null,
      topReps: topReps > 0 ? topReps : null,
    };
  });
}

export const exerciseService = {
  /** Página de resultados; la pantalla pide la siguiente con nextOffset (scroll infinito). */
  async searchExercises(filters: ExerciseFilters = {}, offset = 0): Promise<ExercisePage> {
    // Se pide uno de más para saber si hay otra página sin hacer un count aparte
    const rows =
      unwrap(
        await exerciseRepository.search({
          p_query: clean(filters.query),
          p_muscle: clean(filters.muscle),
          p_equipment: clean(filters.equipment),
          p_difficulty: clean(filters.difficulty),
          p_only_custom: filters.onlyCustom ?? false,
          p_limit: PAGE_SIZE + 1,
          p_offset: offset,
        }),
        'los ejercicios',
      ) ?? [];

    const items = rows.slice(0, PAGE_SIZE).map(toCard);
    return { items, nextOffset: offset + items.length, hasMore: rows.length > PAGE_SIZE };
  },

  /** Valores para los chips de grupo muscular, equipamiento y dificultad, ya traducidos. */
  async getFilterOptions(): Promise<ExerciseFilterChips> {
    const rows = unwrap(await exerciseRepository.filterOptions(), 'los filtros') ?? [];
    const raw: ExerciseFilterOptions = rows[0] ?? { muscle_groups: [], equipment: [], difficulties: [] };
    // Dificultad en orden de progresión, no alfabético
    const levels = Object.keys(DIFFICULTY_LABELS);
    const difficulties = [...raw.difficulties].sort((a, b) => levels.indexOf(a) - levels.indexOf(b));
    return {
      muscles: toOptions(raw.muscle_groups, MUSCLE_LABELS),
      equipment: toOptions(raw.equipment, EQUIPMENT_LABELS),
      difficulties: toOptions(difficulties, DIFFICULTY_LABELS),
    };
  },

  async getExerciseById(id: string): Promise<ExerciseDetail> {
    const exercise = unwrap(await exerciseRepository.getById(id), 'el ejercicio');
    if (!exercise) throw new Error('Este ejercicio no existe o no tienes acceso.');
    return {
      ...toCard(exercise),
      secondaryLabel: muscleList(exercise.secondary_muscles),
      equipmentLabel: exercise.equipment ? (EQUIPMENT_LABELS[exercise.equipment] ?? exercise.equipment) : null,
      steps: (exercise.description ?? '')
        .split(/\n+/)
        .map((s) => s.trim())
        .filter(Boolean),
    };
  },

  /** Historial propio en este ejercicio, armado desde session_set_logs (no hay RPC de progreso). */
  async getExerciseProgress(userId: string, exerciseId: string): Promise<ExerciseProgress> {
    const logs = unwrap(await exerciseRepository.getMySetLogs(userId, exerciseId), 'tu progreso') ?? [];
    const sessions = groupBySession(logs);
    if (sessions.length === 0) return { record: null, delta: null, chart: [], sessions: [] };

    // Ejercicios con carga se miden en kg; los de peso corporal, en repeticiones
    const unit = sessions.some((s) => s.topWeight !== null) ? 'kg' : 'reps';
    const mark = (s: ExerciseSessionEntry) => (unit === 'kg' ? s.topWeight : s.topReps) ?? 0;
    const chart = sessions.slice(0, CHART_SESSIONS).map(mark).reverse();
    const best = Math.max(...sessions.map(mark));

    return {
      record: best > 0 ? { value: best, unit } : null,
      delta: chart.length >= 2 ? chart[chart.length - 1]! - chart[0]! : null,
      chart,
      sessions: sessions.slice(0, HISTORY_SESSIONS),
    };
  },

  /** Valida, sube la imagen (si hay) y crea el ejercicio. Devuelve el ejercicio creado (con su id). */
  async createCustomExercise(userId: string, input: CustomExerciseInput, file?: ExerciseMediaFile) {
    const firstError = Object.values(validateCustomExercise(input, file))[0];
    if (firstError) throw new Error(firstError);
    const name = input.name.trim();

    let mediaUrl: string | null = null;
    if (file) {
      // Nombre único: Storage cachea un año, nunca se sobrescribe un archivo
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${MEDIA_EXTENSIONS[file.mimeType]}`;
      const { data, error } = await exerciseRepository.uploadMedia(userId, fileName, file.body, file.mimeType);
      if (error || !data) throw new Error('No se pudo subir la imagen.');
      mediaUrl = data.publicUrl;
    }

    const { data, error } = await exerciseRepository.create(userId, {
      name,
      description: clean(input.description) ?? null,
      muscle_group: input.muscle_group,
      equipment: clean(input.equipment) ?? null,
      difficulty: input.difficulty,
      media_url: mediaUrl,
      thumbnail_url: mediaUrl,
    });
    if (error || !data) throw new Error('No se pudo crear el ejercicio.');
    return toCard(data);
  },
};
