// ExerciseService — banco de ejercicios con buscador y filtros (RF-04, RF-05),
// detalle de ejercicio (RF-04) y ejercicios personalizados (RF-06).
import { muscleLabel, muscleLabels, muscleList } from '@/lib/labels';
import { exerciseRepository, type ExerciseFilterOptions } from '@/repositories/exercise.repository';
import { unwrap } from '@/lib/unwrap';
import { currentLanguage, currentLocale, localizeExercise, strings } from '@/i18n';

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

/**
 * Demostración de un ejercicio propio:
 *   image    → una foto o GIF (media_url)
 *   sequence → 2 a 10 fotos que la app reproduce en orden como un GIF (media_urls)
 *   video    → MP4/MOV de hasta 15 s que se reproduce en bucle y sin sonido (media_url),
 *              con una miniatura del primer cuadro para las tarjetas (thumbnail_url)
 */
export type ExerciseMediaInput =
  | { kind: 'image'; file: ExerciseMediaFile }
  | { kind: 'sequence'; files: ExerciseMediaFile[] }
  | { kind: 'video'; file: ExerciseMediaFile; durationSec: number | null; thumbnail: ExerciseMediaFile | null };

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
const MAX_VIDEO_BYTES = 15 * 1024 * 1024;
export const MAX_VIDEO_SECONDS = 15;
export const SEQUENCE_MIN = 2;
export const SEQUENCE_MAX = 10;
const MEDIA_EXTENSIONS: Record<string, string> = {
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/jpeg': 'jpg',
  'image/png': 'png',
};
const VIDEO_EXTENSIONS: Record<string, string> = { 'video/mp4': 'mp4', 'video/quicktime': 'mov' };

function imageError(file: ExerciseMediaFile) {
  if (!MEDIA_EXTENSIONS[file.mimeType]) return strings().exercises.errors.mediaType;
  if (file.size > MAX_MEDIA_BYTES) return strings().exercises.errors.mediaSize;
  return undefined;
}

function mediaError(media: ExerciseMediaInput): string | undefined {
  const e = strings().exercises.errors;
  switch (media.kind) {
    case 'image':
      return imageError(media.file);
    case 'sequence':
      if (media.files.length < SEQUENCE_MIN || media.files.length > SEQUENCE_MAX) return e.sequenceCount;
      return media.files.map(imageError).find(Boolean);
    case 'video':
      if (!VIDEO_EXTENSIONS[media.file.mimeType]) return e.videoType;
      if (media.file.size > MAX_VIDEO_BYTES) return e.videoSize;
      // Medio segundo de margen: los videos recortados a 15 s a veces miden 15.03
      if (media.durationSec != null && media.durationSec > MAX_VIDEO_SECONDS + 0.5) return e.videoDuration;
      return undefined;
  }
}

const uniqueBase = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export const difficultyLabels = () => strings().exercises.difficulty;
export const equipmentLabels = () => strings().exercises.equipment;
const difficultyLabel = (v: string) => difficultyLabels()[v] ?? v;
const equipmentLabel = (v: string) => equipmentLabels()[v] ?? v;

export type FilterOption = { value: string; label: string };

export type ExerciseFilterChips = {
  muscles: FilterOption[];
  equipment: FilterOption[];
  difficulties: FilterOption[];
};

const toOptions = (values: string[], labels: Record<string, string>): FilterOption[] =>
  values.map((value) => ({ value, label: labels[value] ?? value }));

/** '' y espacios cuentan como "sin filtro". */
const clean = (v: string | undefined) => v?.trim() || undefined;

function toCard(e: RawExercise): ExerciseCard {
  return {
    ...localizeExercise(e),
    muscleLabel: muscleLabel(e.muscle_group),
    difficultyLabel: difficultyLabel(e.difficulty),
    isCustom: e.source === 'CUSTOM',
  };
}

/** Valida el formulario de ejercicio propio. Objeto vacío = todo bien. */
export function validateCustomExercise(input: CustomExerciseInput, media?: ExerciseMediaInput | null): CustomExerciseErrors {
  const errors: CustomExerciseErrors = {};
  if (!input.name.trim()) errors.name = strings().exercises.errors.nameRequired;
  else if (input.name.trim().length > 80) errors.name = strings().exercises.errors.nameTooLong;
  if (!input.muscle_group) errors.muscle_group = strings().exercises.errors.muscleRequired;
  else if (!(input.muscle_group in muscleLabels())) errors.muscle_group = strings().exercises.errors.muscleInvalid;
  if (input.difficulty && !difficultyLabels()[input.difficulty]) errors.difficulty = strings().exercises.errors.difficultyInvalid;
  const media_ = media ? mediaError(media) : undefined;
  if (media_) errors.media = media_;
  return errors;
}

/** "Hoy", "Ayer", "Hace 4 días", "Hace 1 sem", "12 ago" */
function relativeDay(iso: string, now = new Date()) {
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(now) - startOfDay(new Date(iso))) / 86_400_000);
  const t = strings().exercises;
  if (days <= 0) return t.today;
  if (days === 1) return t.yesterday;
  if (days < 7) return t.daysAgo(days);
  if (days < 35) return t.weeksAgo(Math.floor(days / 7));
  return new Intl.DateTimeFormat(currentLocale(), { day: 'numeric', month: 'short' }).format(new Date(iso)).replace('.', '');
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
          p_lang: currentLanguage(),
        }),
        'exercises',
      ) ?? [];

    const items = rows.slice(0, PAGE_SIZE).map(toCard);
    return { items, nextOffset: offset + items.length, hasMore: rows.length > PAGE_SIZE };
  },

  /** Valores para los chips de grupo muscular, equipamiento y dificultad, ya traducidos. */
  async getFilterOptions(): Promise<ExerciseFilterChips> {
    const rows = unwrap(await exerciseRepository.filterOptions(), 'filters') ?? [];
    const raw: ExerciseFilterOptions = rows[0] ?? { muscle_groups: [], equipment: [], difficulties: [] };
    // Dificultad en orden de progresión, no alfabético
    const levels = Object.keys(difficultyLabels());
    const difficulties = [...raw.difficulties].sort((a, b) => levels.indexOf(a) - levels.indexOf(b));
    return {
      muscles: toOptions(raw.muscle_groups, muscleLabels()),
      equipment: toOptions(raw.equipment, equipmentLabels()),
      difficulties: toOptions(difficulties, difficultyLabels()),
    };
  },

  async getExerciseById(id: string): Promise<ExerciseDetail> {
    const exercise = unwrap(await exerciseRepository.getById(id), 'exercise');
    if (!exercise) throw new Error(strings().exercises.errors.notFound);
    return {
      ...toCard(exercise),
      secondaryLabel: muscleList(exercise.secondary_muscles),
      equipmentLabel: exercise.equipment ? equipmentLabel(exercise.equipment) : null,
      steps: (exercise.description ?? '')
        .split(/\n+/)
        .map((s) => s.trim())
        .filter(Boolean),
    };
  },

  /** Historial propio en este ejercicio, armado desde session_set_logs (no hay RPC de progreso). */
  async getExerciseProgress(userId: string, exerciseId: string): Promise<ExerciseProgress> {
    const logs = unwrap(await exerciseRepository.getMySetLogs(userId, exerciseId), 'progress') ?? [];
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

  /** Valida, sube la demostración (si hay) y crea el ejercicio. Devuelve el ejercicio creado (con su id). */
  async createCustomExercise(userId: string, input: CustomExerciseInput, media?: ExerciseMediaInput | null) {
    const firstError = Object.values(validateCustomExercise(input, media))[0];
    if (firstError) throw new Error(firstError);
    const name = input.name.trim();

    // Nombre único: Storage cachea un año, nunca se sobrescribe un archivo
    const upload = async (file: ExerciseMediaFile, fileName: string) => {
      const { data, error } = await exerciseRepository.uploadMedia(userId, fileName, file.body, file.mimeType);
      if (error || !data) throw new Error(strings().exercises.errors.upload);
      return data.publicUrl;
    };

    let mediaUrl: string | null = null;
    let mediaUrls: string[] = [];
    let thumbnailUrl: string | null = null;
    if (media?.kind === 'image') {
      mediaUrl = thumbnailUrl = await upload(media.file, `${uniqueBase()}.${MEDIA_EXTENSIONS[media.file.mimeType]}`);
    } else if (media?.kind === 'sequence') {
      // En orden, para que los nombres (…-0, …-1) sigan la secuencia aunque alguien los liste en Storage
      const base = uniqueBase();
      for (const [i, file] of media.files.entries()) {
        mediaUrls.push(await upload(file, `${base}-${i}.${MEDIA_EXTENSIONS[file.mimeType]}`));
      }
      thumbnailUrl = mediaUrls[0] ?? null;
    } else if (media?.kind === 'video') {
      const base = uniqueBase();
      mediaUrl = await upload(media.file, `${base}.${VIDEO_EXTENSIONS[media.file.mimeType]}`);
      if (media.thumbnail) {
        thumbnailUrl = await upload(media.thumbnail, `${base}-thumb.jpg`);
        mediaUrls = [thumbnailUrl];
      }
    }

    const { data, error } = await exerciseRepository.create(userId, {
      name,
      description: clean(input.description) ?? null,
      muscle_group: input.muscle_group,
      equipment: clean(input.equipment) ?? null,
      difficulty: input.difficulty,
      media_url: mediaUrl,
      media_urls: mediaUrls,
      thumbnail_url: thumbnailUrl,
    });
    if (error || !data) throw new Error(strings().exercises.errors.create);
    return toCard(data);
  },
};
