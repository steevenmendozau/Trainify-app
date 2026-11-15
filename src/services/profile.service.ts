// UserProfileService — perfil, onboarding, edición del perfil y baja de cuenta (RF-02, RNF-06).
// Las opciones del onboarding se traducen aquí a los valores que guarda user_profiles.
import { strings } from '@/i18n';
import { authRepository } from '@/repositories/auth.repository';
import { profileRepository, type UserProfile, type UserProfileUpdate } from '@/repositories/profile.repository';
import type { ExerciseMediaFile } from '@/services/exercise.service';

// Los valores son los que guarda user_profiles; las etiquetas salen del diccionario del idioma activo.
const withLabels = <T extends string | number>(values: readonly T[], label: (v: T) => string) =>
  values.map((value) => ({ value, label: label(value) }));

// Paso 1 — objetivo (selección múltiple) → user_profiles.goals
export const GOALS = ['HYPERTROPHY', 'STRENGTH', 'WEIGHT_LOSS', 'MOBILITY', 'ENDURANCE', 'GENERAL_FITNESS'] as const;
export type Goal = (typeof GOALS)[number];
export const goalOptions = () => withLabels(GOALS, (v) => strings().profileOptions.goals[v]);

// Paso 2 — experiencia → user_profiles.level (misma escala que exercises.difficulty)
export const LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
export type Level = (typeof LEVELS)[number];
export const levelOptions = () =>
  LEVELS.map((value) => {
    const [label, description] = strings().profileOptions.levels[value];
    return { value, label, description };
  });

// Paso 3 — días por semana → user_profiles.training_days_per_week
export const DAYS_OPTIONS = [1, 2, 3, 4, 5, 6, 7] as const;

// Paso 4 — minutos por sesión → user_profiles.session_minutes
export const DURATIONS = [15, 30, 45, 60, 90] as const;
export type SessionMinutes = (typeof DURATIONS)[number];
export const durationOptions = () =>
  DURATIONS.map((value) => {
    const [label, description] = strings().profileOptions.durations[value];
    return { value, label, description };
  });

// Paso 5 — equipamiento → user_profiles.equipment (valores del banco free-exercise-db).
// "body only" no se guarda: los ejercicios sin equipo siempre cuentan como disponibles.
const EQUIPMENT = {
  gym: ['barbell', 'dumbbell', 'cable', 'machine', 'kettlebells', 'e-z curl bar', 'bands', 'medicine ball', 'exercise ball', 'foam roll'],
  dumbbells: ['dumbbell'],
  barbell: ['barbell', 'e-z curl bar'],
  machines: ['machine', 'cable'],
  kettlebells: ['kettlebells'],
  bands: ['bands'],
  bodyweight: [],
} as const;
export type EquipmentChoice = keyof typeof EQUIPMENT;
const EQUIPMENT_CHOICES = Object.keys(EQUIPMENT) as EquipmentChoice[];
export const equipmentOptions = () => withLabels(EQUIPMENT_CHOICES, (v) => strings().profileOptions.equipment[v]);

// Paso 6 — salud (opcional) → user_profiles.injuries / health_conditions.
// Las recomendaciones bajan las rutinas que cargan la zona lesionada y, con una condición de
// precaución, no sugieren subir de nivel (ver muscles_to_protect y recommend_playlists).
export const INJURIES = ['KNEE', 'LOWER_BACK', 'SHOULDER', 'WRIST', 'ANKLE', 'HIP', 'NECK'] as const;
export type Injury = (typeof INJURIES)[number];
export const injuryOptions = () => withLabels(INJURIES, (v) => strings().profileOptions.injuries[v]);

export const CONDITIONS = ['HYPERTENSION', 'HEART', 'ASTHMA', 'DIABETES', 'PREGNANCY', 'RECENT_SURGERY'] as const;
export type Condition = (typeof CONDITIONS)[number];
export const conditionOptions = () => withLabels(CONDITIONS, (v) => strings().profileOptions.conditions[v]);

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

export const injuryLabel = (v: string) => strings().profileOptions.injuries[v as Injury] ?? v;
export const conditionLabel = (v: string) => strings().profileOptions.conditions[v as Condition] ?? v;

// Paso 7 — datos físicos (opcionales)
export const SEXES = ['MALE', 'FEMALE', 'OTHER'] as const;
export type Sex = (typeof SEXES)[number];
export const sexOptions = () => withLabels(SEXES, (v) => strings().profileOptions.sex[v]);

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
  if (body.age.trim() && (age === null || age < 10 || age > 100)) errors.age = strings().profileErrors.age;
  if (body.heightCm.trim() && (height === null || height < 80 || height > 260)) errors.heightCm = strings().profileErrors.height;
  if (body.weightKg.trim() && (weight === null || weight < 20 || weight > 400)) errors.weightKg = strings().profileErrors.weight;
  return errors;
}

function toProfileUpdate(a: OnboardingAnswers): UserProfileUpdate {
  const age = toNumber(a.body.age);
  const equipment = new Set<string>(a.equipment.flatMap((choice) => EQUIPMENT[choice]));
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
  if (input.displayName.trim().length > DISPLAY_NAME_MAX) errors.displayName = strings().profileErrors.displayName(DISPLAY_NAME_MAX);
  if (input.bio.trim().length > BIO_MAX) errors.bio = strings().profileErrors.bio(BIO_MAX);
  const body = validateBody({ age: '', sex: null, heightCm: input.heightCm, weightKg: input.weightKg });
  if (body.heightCm) errors.heightCm = body.heightCm;
  if (body.weightKg) errors.weightKg = body.weightKg;
  if (input.goals.length === 0) errors.goals = strings().profileErrors.goals;
  if (photo && !AVATAR_EXTENSIONS[photo.mimeType]) errors.photo = strings().profileErrors.photoType;
  else if (photo && photo.size > AVATAR_MAX_BYTES) errors.photo = strings().profileErrors.photoSize;
  return errors;
}

export const levelLabel = (level: string | null) =>
  level && level in strings().profileOptions.levels ? strings().profileOptions.levels[level as Level][0] : '—';
export const goalLabel = (goal: string) => strings().profileOptions.goals[goal as Goal] ?? goal;

export const profileService = {
  async getMine() {
    const { data, error } = await profileRepository.getMine();
    if (error) throw new Error(strings().profileErrors.load);
    return data;
  },

  async completeOnboarding(userId: string, answers: OnboardingAnswers) {
    if (answers.goals.length === 0) throw new Error(strings().profileErrors.goals);
    if (Object.keys(validateBody(answers.body)).length) throw new Error(strings().profileErrors.body);
    const { data, error } = await profileRepository.updateMine(userId, toProfileUpdate(answers));
    if (error) throw new Error(strings().profileErrors.saveAnswers);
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
      if (error || !data) throw new Error(strings().profileErrors.uploadPhoto);
      changes.photo_url = data.publicUrl;
    }

    const { data, error } = await profileRepository.updateMine(userId, changes);
    if (error) throw new Error(strings().profileErrors.saveChanges);
    return data;
  },

  /** Borra la cuenta con todos sus datos y archivos (RNF-06). */
  async deleteAccount() {
    const { error } = await profileRepository.deleteAccount();
    if (error) throw new Error(strings().profileErrors.deleteAccount);
    // La cuenta ya no existe en el servidor: solo queda borrar la sesión guardada en el dispositivo
    await authRepository.signOut('local');
  },
};
