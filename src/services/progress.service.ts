// ProgressService — pantalla "Tu progreso": resumen de la semana, historial, racha, récords y logros.
// Los logros se calculan aquí a partir de los totales de get_progress, así cada uno puede mostrar
// cuánto falta ("7 de 10") sin guardar nada extra en la base.
import { progressRepository } from '@/repositories/progress.repository';
import { currentLocale, strings } from '@/i18n';

export type ProgressData = {
  week: { start: string; goal: number; sessions: number; minutes: number; sets: number; volume_kg: number };
  weeks: { start: string; sessions: number; minutes: number }[];
  streak: { current: number; best: number };
  totals: {
    sessions: number;
    minutes: number;
    volume_kg: number;
    rated_sessions: number;
    routines_created: number;
    personal_records: number;
    goal_weeks_streak: number;
  };
  records: { exercise_id: string; name: string; name_es?: string | null; weight_kg: number; previous_kg: number; day: string }[];
};

export type Achievement = {
  id: string;
  title: string;
  description: string;
  /** Valor actual y meta: desbloqueado cuando current >= target */
  current: number;
  target: number;
  unlocked: boolean;
};

// El título y la descripción de cada logro están en t.progress.list, con la misma clave
type Definition = { id: string; target: number; value: (p: ProgressData) => number };

const DEFINITIONS: Definition[] = [
  { id: 'first', target: 1, value: (p) => p.totals.sessions },
  { id: 'sessions10', target: 10, value: (p) => p.totals.sessions },
  { id: 'sessions50', target: 50, value: (p) => p.totals.sessions },
  { id: 'streak3', target: 3, value: (p) => p.streak.best },
  { id: 'streak7', target: 7, value: (p) => p.streak.best },
  { id: 'goalWeek', target: 1, value: (p) => p.totals.goal_weeks_streak },
  { id: 'goalMonth', target: 4, value: (p) => p.totals.goal_weeks_streak },
  { id: 'ton', target: 1000, value: (p) => p.totals.volume_kg },
  { id: 'record', target: 1, value: (p) => p.totals.personal_records },
  { id: 'creator', target: 1, value: (p) => p.totals.routines_created },
  { id: 'rpe', target: 5, value: (p) => p.totals.rated_sessions },
  { id: 'hours10', target: 600, value: (p) => p.totals.minutes },
];

export function achievements(p: ProgressData): Achievement[] {
  return DEFINITIONS.map(({ value, ...d }) => {
    const current = value(p);
    const [title, description] = strings().progress.list[d.id]!;
    return { ...d, title, description, current: Math.min(current, d.target), unlocked: current >= d.target };
  });
}

/** "4 de 12 logros" para el acceso desde el perfil. */
export const unlockedCount = (list: Achievement[]) => list.filter((a) => a.unlocked).length;

/** "8 oct" / "Oct 8" a partir de una fecha YYYY-MM-DD, sin que la zona horaria la corra un día. */
export function shortDay(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat(currentLocale(), { day: 'numeric', month: 'short' }).format(new Date(y!, m! - 1, d!));
}

export const progressService = {
  async load(): Promise<ProgressData> {
    const { data, error } = await progressRepository.get();
    if (error || !data) throw new Error(strings().loadErrors.progress);
    return data as unknown as ProgressData;
  },
};
