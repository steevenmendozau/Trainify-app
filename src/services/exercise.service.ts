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

export const PAGE_SIZE = 20;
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

function validateMedia(file: ExerciseMediaFile) {
  if (!MEDIA_EXTENSIONS[file.mimeType]) throw new Error('La imagen debe ser WebP, GIF, JPG o PNG.');
  if (file.size > MAX_MEDIA_BYTES) throw new Error('La imagen no puede pesar más de 2 MB.');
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

  /** Valida, sube la imagen (si hay) y crea el ejercicio. Devuelve el ejercicio creado. */
  async createCustomExercise(userId: string, input: CustomExerciseInput, file?: ExerciseMediaFile) {
    const name = input.name.trim();
    if (!name) throw new Error('Escribe el nombre del ejercicio.');
    if (!input.muscle_group) throw new Error('Elige el grupo muscular.');
    if (!MUSCLE_LABELS[input.muscle_group]) throw new Error('El grupo muscular no es válido.');
    if (input.difficulty && !DIFFICULTY_LABELS[input.difficulty]) throw new Error('La dificultad no es válida.');
    if (file) validateMedia(file);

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
