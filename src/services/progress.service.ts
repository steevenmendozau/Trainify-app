// ProgressService — pantalla "Tu progreso": resumen de la semana, historial, racha, récords y logros.
// Los logros se calculan aquí a partir de los totales de get_progress, así cada uno puede mostrar
// cuánto falta ("7 de 10") sin guardar nada extra en la base.
import { progressRepository } from '@/repositories/progress.repository';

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
  records: { exercise_id: string; name: string; weight_kg: number; previous_kg: number; day: string }[];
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

type Definition = Omit<Achievement, 'current' | 'unlocked'> & { value: (p: ProgressData) => number };

const DEFINITIONS: Definition[] = [
  { id: 'first', title: 'Primer paso', description: 'Completa tu primer entrenamiento', target: 1, value: (p) => p.totals.sessions },
  { id: 'sessions10', title: 'Constancia', description: 'Completa 10 entrenamientos', target: 10, value: (p) => p.totals.sessions },
  { id: 'sessions50', title: 'Imparable', description: 'Completa 50 entrenamientos', target: 50, value: (p) => p.totals.sessions },
  { id: 'streak3', title: 'En racha', description: 'Entrena 3 días seguidos', target: 3, value: (p) => p.streak.best },
  { id: 'streak7', title: 'Semana perfecta', description: 'Entrena 7 días seguidos', target: 7, value: (p) => p.streak.best },
  { id: 'goalWeek', title: 'Meta cumplida', description: 'Cumple tu meta de días en una semana', target: 1, value: (p) => p.totals.goal_weeks_streak },
  { id: 'goalMonth', title: 'Un mes en forma', description: 'Cumple tu meta 4 semanas seguidas', target: 4, value: (p) => p.totals.goal_weeks_streak },
  { id: 'ton', title: 'Una tonelada', description: 'Levanta 1.000 kg en total', target: 1000, value: (p) => p.totals.volume_kg },
  { id: 'record', title: 'Récord personal', description: 'Supera tu mejor peso en un ejercicio', target: 1, value: (p) => p.totals.personal_records },
  { id: 'creator', title: 'Creador', description: 'Crea tu primera rutina', target: 1, value: (p) => p.totals.routines_created },
  { id: 'rpe', title: 'Escuchas a tu cuerpo', description: 'Valora el esfuerzo de 5 sesiones', target: 5, value: (p) => p.totals.rated_sessions },
  { id: 'hours10', title: '10 horas', description: 'Suma 10 horas de entrenamiento', target: 600, value: (p) => p.totals.minutes },
];

export function achievements(p: ProgressData): Achievement[] {
  return DEFINITIONS.map(({ value, ...d }) => {
    const current = value(p);
    return { ...d, current: Math.min(current, d.target), unlocked: current >= d.target };
  });
}

/** "4 de 12 logros" para el acceso desde el perfil. */
export const unlockedCount = (list: Achievement[]) => list.filter((a) => a.unlocked).length;

/** "8 oct" a partir de una fecha YYYY-MM-DD, sin que la zona horaria la corra un día. */
export function shortDay(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short' }).format(new Date(y!, m! - 1, d!));
}

export const progressService = {
  async load(): Promise<ProgressData> {
    const { data, error } = await progressRepository.get();
    if (error || !data) throw new Error('No se pudo cargar tu progreso.');
    return data as unknown as ProgressData;
  },
};
