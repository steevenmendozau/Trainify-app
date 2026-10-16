// UserProfileService — perfil, onboarding, edición del perfil y baja de cuenta (RF-02, RNF-06).
// Las opciones del onboarding se traducen aquí a los valores que guarda user_profiles.
import { authRepository } from '@/repositories/auth.repository';
import { profileRepository, type UserProfile, type UserProfileUpdate } from '@/repositories/profile.repository';
import type { ExerciseMediaFile } from '@/services/exercise.service';

// Paso 1 — objetivo (selección múltiple) → user_profiles.goals
export const GOAL_OPTIONS = [
  { value: 'HYPERTROPHY', label: 'Hipertrofia' },
  { value: 'STRENGTH', label: 'Fuerza' },
  { value: 'WEIGHT_LOSS', label: 'Perder grasa' },
  { value: 'MOBILITY', label: 'Movilidad' },
  { value: 'ENDURANCE', label: 'Resistencia' },
  { value: 'GENERAL_FITNESS', label: 'Salud general' },
] as const;
export type Goal = (typeof GOAL_OPTIONS)[number]['value'];

// Paso 2 — experiencia → user_profiles.level (misma escala que exercises.difficulty)
export const LEVEL_OPTIONS = [
  { value: 'beginner', label: 'Principiante', description: 'Menos de 6 meses entrenando' },
  { value: 'intermediate', label: 'Intermedio', description: 'De 6 meses a 2 años, conozco la técnica básica' },
  { value: 'advanced', label: 'Avanzado', description: 'Más de 2 años, entreno con cargas altas' },
] as const;
export type Level = (typeof LEVEL_OPTIONS)[number]['value'];

// Paso 3 — días por semana → user_profiles.training_days_per_week
export const DAYS_OPTIONS = [1, 2, 3, 4, 5, 6, 7] as const;

// Paso 4 — minutos por sesión → user_profiles.session_minutes
export const DURATION_OPTIONS = [
  { value: 15, label: '15 min', description: 'Rápido' },
  { value: 30, label: '30 min', description: 'Express' },
  { value: 45, label: '45 min', description: 'Equilibrado' },
  { value: 60, label: '60 min', description: 'Completo' },
  { value: 90, label: '90 min o más', description: 'Sin prisa' },
] as const;
export type SessionMinutes = (typeof DURATION_OPTIONS)[number]['value'];

// Paso 5 — equipamiento → user_profiles.equipment (valores del banco free-exercise-db).
// "body only" no se guarda: los ejercicios sin equipo siempre cuentan como disponibles.
export const EQUIPMENT_OPTIONS = [
  {
    value: 'gym',
    label: 'Gimnasio completo',
    equipment: ['barbell', 'dumbbell', 'cable', 'machine', 'kettlebells', 'e-z curl bar', 'bands', 'medicine ball', 'exercise ball', 'foam roll'],
  },
  { value: 'dumbbells', label: 'Mancuernas', equipment: ['dumbbell'] },
  { value: 'barbell', label: 'Barra y discos', equipment: ['barbell', 'e-z curl bar'] },
  { value: 'machines', label: 'Máquinas y poleas', equipment: ['machine', 'cable'] },
  { value: 'kettlebells', label: 'Kettlebells', equipment: ['kettlebells'] },
  { value: 'bands', label: 'Bandas elásticas', equipment: ['bands'] },
  { value: 'bodyweight', label: 'Solo peso corporal', equipment: [] },
] as const;
export type EquipmentChoice = (typeof EQUIPMENT_OPTIONS)[number]['value'];

// Paso 6 — salud (opcional) → user_profiles.injuries / health_conditions.
// Las recomendaciones bajan las rutinas que cargan la zona lesionada y, con una condición de
// precaución, no sugieren subir de nivel (ver muscles_to_protect y recommend_playlists).
export const INJURY_OPTIONS = [
  { value: 'KNEE', label: 'Rodilla' },
  { value: 'LOWER_BACK', label: 'Espalda baja' },
  { value: 'SHOULDER', label: 'Hombro' },
  { value: 'WRIST', label: 'Muñeca' },
  { value: 'ANKLE', label: 'Tobillo' },
  { value: 'HIP', label: 'Cadera' },
  { value: 'NECK', label: 'Cuello' },
] as const;
export type Injury = (typeof INJURY_OPTIONS)[number]['value'];

export const CONDITION_OPTIONS = [
  { value: 'HYPERTENSION', label: 'Hipertensión' },
  { value: 'HEART', label: 'Condición cardíaca' },
  { value: 'ASTHMA', label: 'Asma' },
  { value: 'DIABETES', label: 'Diabetes' },
  { value: 'PREGNANCY', label: 'Embarazo' },
  { value: 'RECENT_SURGERY', label: 'Cirugía reciente' },
] as const;
export type Condition = (typeof CONDITION_OPTIONS)[number]['value'];

/** Mismo mapeo que muscles_to_protect en la base: qué grupos musculares cuidar por cada lesión. */
const PROTECTED_MUSCLES: Record<Injury, string[]> = {
  KNEE: ['legs'],
  ANKLE: ['legs'],
  HIP: ['legs'],
  LOWER_BACK: ['back'],
  SHOULDER: ['shoulders', 'chest'],
  WRIST: ['arms'],
  NECK: ['neck', 'shoulders'],
};

/** Lesiones del usuario que afectan a un grupo muscular (para avisar en el reproductor). */
export const injuriesAffecting = (injuries: readonly string[], muscleGroup: string) =>
  (injuries as Injury[]).filter((i) => PROTECTED_MUSCLES[i]?.includes(muscleGroup));

export const injuryLabel = (v: string) => INJURY_OPTIONS.find((o) => o.value === v)?.label ?? v;
export const conditionLabel = (v: string) => CONDITION_OPTIONS.find((o) => o.value === v)?.label ?? v;

// Paso 7 — datos físicos (opcionales)
export const SEX_OPTIONS = [
  { value: 'MALE', label: 'Hombre' },
  { value: 'FEMALE', label: 'Mujer' },
  { value: 'OTHER', label: 'Prefiero no decirlo' },
] as const;
export type Sex = (typeof SEX_OPTIONS)[number]['value'];

export type OnboardingAnswers = {
  goals: Goal[];
  level: Level | null;
  daysPerWeek: number | null;
  sessionMinutes: SessionMinutes | null;
  equipment: EquipmentChoice[];
  health: { injuries: Injury[]; conditions: Condition[] };
  body: { age: string; sex: Sex | null; heightCm: string; weightKg: string };
};

export const EMPTY_ANSWERS: OnboardingAnswers = {
  goals: [],
  level: null,
  daysPerWeek: null,
  sessionMinutes: null,
  equipment: [],
  health: { injuries: [], conditions: [] },
  body: { age: '', sex: null, heightCm: '', weightKg: '' },
};

export type BodyErrors = Partial<Record<'age' | 'heightCm' | 'weightKg', string>>;

const toNumber = (raw: string) => {
  const n = Number(raw.replace(',', '.').trim());
  return raw.trim() === '' || Number.isNaN(n) ? null : n;
};

/** Valida los datos físicos; los campos vacíos son válidos (todo el paso es opcional). */
export function validateBody(body: OnboardingAnswers['body']): BodyErrors {
  const errors: BodyErrors = {};
  const age = toNumber(body.age);
  const height = toNumber(body.heightCm);
  const weight = toNumber(body.weightKg);
  if (body.age.trim() && (age === null || age < 10 || age > 100)) errors.age = 'Ingresa una edad entre 10 y 100 años.';
  if (body.heightCm.trim() && (height === null || height < 80 || height > 260)) errors.heightCm = 'Ingresa una altura entre 80 y 260 cm.';
  if (body.weightKg.trim() && (weight === null || weight < 20 || weight > 400)) errors.weightKg = 'Ingresa un peso entre 20 y 400 kg.';
  return errors;
}

function toProfileUpdate(a: OnboardingAnswers): UserProfileUpdate {
  const age = toNumber(a.body.age);
  const equipment = new Set<string>(
    EQUIPMENT_OPTIONS.filter((o) => a.equipment.includes(o.value)).flatMap((o) => o.equipment),
  );
  return {
    goals: a.goals,
    level: a.level ?? 'beginner',
    training_days_per_week: a.daysPerWeek,
    session_minutes: a.sessionMinutes,
    equipment: [...equipment],
    injuries: a.health.injuries,
    health_conditions: a.health.conditions,
    birth_year: age === null ? null : new Date().getFullYear() - Math.round(age),
    sex: a.body.sex,
    height_cm: toNumber(a.body.heightCm),
    weight_kg: toNumber(a.body.weightKg),
    onboarding_completed_at: new Date().toISOString(),
  };
}

// ---------- Edición del perfil ----------

export const BIO_MAX = 160;
export const DISPLAY_NAME_MAX = 50;
const AVATAR_MAX_BYTES = 2 * 1024 * 1024; // límite del bucket avatars
const AVATAR_EXTENSIONS: Record<string, string> = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' };

/** Lo que se edita en el formulario. Los números van como texto, igual que en el onboarding. */
export type ProfileEditInput = {
  displayName: string;
  bio: string;
  weightKg: string;
  heightCm: string;
  goals: Goal[];
  level: Level;
  daysPerWeek: number | null;
  sessionMinutes: SessionMinutes | null;
  injuries: Injury[];
  conditions: Condition[];
};

export type ProfileEditErrors = Partial<Record<'displayName' | 'bio' | 'weightKg' | 'heightCm' | 'goals' | 'photo', string>>;

export function toEditInput(p: UserProfile): ProfileEditInput {
  return {
    displayName: p.display_name ?? '',
    bio: p.bio ?? '',
    weightKg: p.weight_kg != null ? String(p.weight_kg) : '',
    heightCm: p.height_cm != null ? String(p.height_cm) : '',
    goals: (p.goals ?? []) as Goal[],
    level: (p.level ?? 'beginner') as Level,
    daysPerWeek: p.training_days_per_week,
    sessionMinutes: p.session_minutes as SessionMinutes | null,
    injuries: (p.injuries ?? []) as Injury[],
    conditions: (p.health_conditions ?? []) as Condition[],
  };
}

/** Altura 80–260 cm, peso 20–400 kg, bio hasta 160 caracteres; peso y altura pueden quedar vacíos. */
export function validateProfileEdit(input: ProfileEditInput, photo?: ExerciseMediaFile): ProfileEditErrors {
  const errors: ProfileEditErrors = {};
  if (input.displayName.trim().length > DISPLAY_NAME_MAX) errors.displayName = `Usa hasta ${DISPLAY_NAME_MAX} caracteres.`;
  if (input.bio.trim().length > BIO_MAX) errors.bio = `La bio puede tener hasta ${BIO_MAX} caracteres.`;
  const body = validateBody({ age: '', sex: null, heightCm: input.heightCm, weightKg: input.weightKg });
  if (body.heightCm) errors.heightCm = body.heightCm;
  if (body.weightKg) errors.weightKg = body.weightKg;
  if (input.goals.length === 0) errors.goals = 'Elige al menos un objetivo.';
  if (photo && !AVATAR_EXTENSIONS[photo.mimeType]) errors.photo = 'La foto debe ser JPG, PNG o WebP.';
  else if (photo && photo.size > AVATAR_MAX_BYTES) errors.photo = 'La foto no puede pesar más de 2 MB.';
  return errors;
}

export const levelLabel = (level: string | null) => LEVEL_OPTIONS.find((o) => o.value === level)?.label ?? '—';
export const goalLabel = (goal: string) => GOAL_OPTIONS.find((o) => o.value === goal)?.label ?? goal;

export const profileService = {
  async getMine() {
    const { data, error } = await profileRepository.getMine();
    if (error) throw new Error('No se pudo cargar tu perfil.');
    return data;
  },

  async completeOnboarding(userId: string, answers: OnboardingAnswers) {
    if (answers.goals.length === 0) throw new Error('Elige al menos un objetivo.');
    if (Object.keys(validateBody(answers.body)).length) throw new Error('Revisa tus datos físicos.');
    const { data, error } = await profileRepository.updateMine(userId, toProfileUpdate(answers));
    if (error) throw new Error('No se pudieron guardar tus respuestas.');
    return data;
  },

  /** Valida, sube la foto nueva (si hay) y guarda los cambios. Devuelve el perfil actualizado. */
  async updateProfile(userId: string, input: ProfileEditInput, photo?: ExerciseMediaFile) {
    const firstError = Object.values(validateProfileEdit(input, photo))[0];
    if (firstError) throw new Error(firstError);

    const changes: UserProfileUpdate = {
      display_name: input.displayName.trim() || null,
      bio: input.bio.trim() || null,
      weight_kg: toNumber(input.weightKg),
      height_cm: toNumber(input.heightCm),
      goals: input.goals,
      level: input.level,
      training_days_per_week: input.daysPerWeek,
      session_minutes: input.sessionMinutes,
      injuries: input.injuries,
      health_conditions: input.conditions,
    };

    if (photo) {
      // Nombre único: el bucket no deja sobrescribir (ni borrar) y así la foto vieja no se queda en caché
      const fileName = `avatar-${Date.now()}.${AVATAR_EXTENSIONS[photo.mimeType]}`;
      const { data, error } = await profileRepository.uploadAvatar(userId, fileName, photo.body, photo.mimeType);
      if (error || !data) throw new Error('No se pudo subir la foto.');
      changes.photo_url = data.publicUrl;
    }

    const { data, error } = await profileRepository.updateMine(userId, changes);
    if (error) throw new Error('No se pudieron guardar los cambios.');
    return data;
  },

  /** Borra la cuenta con todos sus datos y archivos (RNF-06). */
  async deleteAccount() {
    const { error } = await profileRepository.deleteAccount();
    if (error) throw new Error('No se pudo eliminar la cuenta. Intenta de nuevo.');
    // La cuenta ya no existe en el servidor: solo queda borrar la sesión guardada en el dispositivo
    await authRepository.signOut('local');
  },
};
