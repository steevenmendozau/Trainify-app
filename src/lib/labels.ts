// Traducciones de valores de la base de datos para mostrar en la UI, en el idioma activo.
import { currentLanguage, currentLocale, strings } from '@/i18n';

/** Grupos musculares → nombre visible (chest → Pecho / Chest) */
export const muscleLabels = () => strings().labels.muscles;
export const muscleLabel = (group: string) => muscleLabels()[group] ?? group;

/** Nombre de la categoría del Home según el objetivo */
export const goalCategoryLabel = (goal: string) => strings().labels.goalCategories[goal] ?? goal;

export const muscleList = (groups: string[] | null | undefined) => (groups ?? []).map(muscleLabel).join(' · ');

/** "Vie, 18 Septiembre" / "Fri, September 18" */
export function formatToday(date = new Date()) {
  const locale = currentLocale();
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(date).replace('.', '');
  const month = new Intl.DateTimeFormat(locale, { month: 'long' }).format(date);
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  return currentLanguage() === 'en'
    ? `${weekday}, ${month} ${date.getDate()}`
    : `${cap(weekday)}, ${date.getDate()} ${cap(month)}`;
}

export const initials = (name: string) =>
  name
    .split(/[\s._]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');
