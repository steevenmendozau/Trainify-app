// UserProfileService — perfil y onboarding (RF-02).
// Las opciones del onboarding se traducen aquí a los valores que guarda user_profiles.
import { profileRepository, type UserProfileUpdate } from '@/repositories/profile.repository';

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

// Paso 6 — datos físicos (opcionales)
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
  body: { age: string; sex: Sex | null; heightCm: string; weightKg: string };
};

export const EMPTY_ANSWERS: OnboardingAnswers = {
  goals: [],
  level: null,
  daysPerWeek: null,
  sessionMinutes: null,
  equipment: [],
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
    birth_year: age === null ? null : new Date().getFullYear() - Math.round(age),
    sex: a.body.sex,
    height_cm: toNumber(a.body.heightCm),
    weight_kg: toNumber(a.body.weightKg),
    onboarding_completed_at: new Date().toISOString(),
  };
}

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
};
