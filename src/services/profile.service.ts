// UserProfileService — perfil y onboarding (RF-02).
import { profileRepository } from '@/repositories/profile.repository';

// Opciones de la pantalla "¿Cuál es tu objetivo?" → valores válidos de user_profiles.goals
export const GOAL_OPTIONS = [
  { value: 'HYPERTROPHY', label: 'Hipertrofia' },
  { value: 'STRENGTH', label: 'Fuerza' },
  { value: 'WEIGHT_LOSS', label: 'Perder grasa' },
  { value: 'MOBILITY', label: 'Movilidad' },
  { value: 'ENDURANCE', label: 'Resistencia' },
  { value: 'GENERAL_FITNESS', label: 'Salud general' },
] as const;

export type Goal = (typeof GOAL_OPTIONS)[number]['value'];

export const profileService = {
  async getMine() {
    const { data, error } = await profileRepository.getMine();
    if (error) throw new Error('No se pudo cargar tu perfil.');
    return data;
  },

  async completeOnboarding(userId: string, goals: Goal[]) {
    if (goals.length === 0) throw new Error('Elige al menos un objetivo.');
    const { data, error } = await profileRepository.updateMine(userId, {
      goals,
      onboarding_completed_at: new Date().toISOString(),
    });
    if (error) throw new Error('No se pudieron guardar tus objetivos.');
    return data;
  },
};
