// Traducciones de valores de la base de datos para mostrar en la UI.

export const MUSCLE_LABELS: Record<string, string> = {
  chest: 'Pecho',
  back: 'Espalda',
  legs: 'Piernas',
  shoulders: 'Hombros',
  arms: 'Brazos',
  core: 'Core',
  neck: 'Cuello',
  full_body: 'Cuerpo completo',
};

// Nombre de la categoría del Home según el objetivo (playlists.goal / user_profiles.goals)
export const GOAL_CATEGORY_LABELS: Record<string, string> = {
  HYPERTROPHY: 'Hipertrofia',
  STRENGTH: 'Fuerza',
  WEIGHT_LOSS: 'Quemar grasa',
  MOBILITY: 'Movilidad',
  ENDURANCE: 'Resistencia',
  GENERAL_FITNESS: 'Salud general',
};

export const muscleList = (groups: string[] | null | undefined) =>
  (groups ?? []).map((g) => MUSCLE_LABELS[g] ?? g).join(' · ');

/** "Vie, 18 Septiembre" */
export function formatToday(date = new Date()) {
  const weekday = new Intl.DateTimeFormat('es', { weekday: 'short' }).format(date).replace('.', '');
  const month = new Intl.DateTimeFormat('es', { month: 'long' }).format(date);
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  return `${cap(weekday)}, ${date.getDate()} ${cap(month)}`;
}

export const initials = (name: string) =>
  name
    .split(/[\s._]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');
