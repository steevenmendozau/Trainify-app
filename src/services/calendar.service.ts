// CalendarService — agenda mensual y semanal (RF-14, RF-16) y asignación de rutinas (RF-15, CU-12).
// Las fechas viajan como texto YYYY-MM-DD en la hora local del dispositivo: así un entrenamiento
// de las 11 de la noche no se corre al día siguiente al pasar a UTC.
import { calendarRepository, type CalendarRow } from '@/repositories/calendar.repository';

/** Días de la semana ISO (1 = lunes … 7 = domingo), como los guarda recurrence_weekdays. */
export const WEEKDAYS = [
  { value: 1, short: 'L', label: 'Lunes' },
  { value: 2, short: 'M', label: 'Martes' },
  { value: 3, short: 'X', label: 'Miércoles' },
  { value: 4, short: 'J', label: 'Jueves' },
  { value: 5, short: 'V', label: 'Viernes' },
  { value: 6, short: 'S', label: 'Sábado' },
  { value: 7, short: 'D', label: 'Domingo' },
] as const;

/** Hasta cuándo se repite una asignación. null = sin fin. */
export const UNTIL_OPTIONS = [
  { weeks: 4, label: '4 semanas' },
  { weeks: 8, label: '8 semanas' },
  { weeks: 12, label: '12 semanas' },
  { weeks: null, label: 'Sin fin' },
] as const;

export type CalendarEntry = {
  kind: 'SCHEDULED' | 'UNSCHEDULED';
  playlistId: string;
  playlistName: string;
  completed: boolean;
  scheduledWorkoutId: string | null;
  /** Días de la semana en que se repite, si es una asignación recurrente */
  repeatsOn: number[] | null;
};

/** Entradas agrupadas por día (YYYY-MM-DD). */
export type CalendarDays = Record<string, CalendarEntry[]>;

export type RoutineOption = {
  id: string;
  name: string;
  coverUrl: string | null;
  estMinutes: number;
  exerciseCount: number;
  mine: boolean;
};

// ---------- Fechas ----------

const pad = (n: number) => String(n).padStart(2, '0');

/** Date local → "2026-10-08" (sin pasar por UTC). */
export const toISODate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** "2026-10-08" → Date a medianoche local. */
export const fromISODate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y!, m! - 1, d!);
};

export const addDays = (d: Date, days: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);

/** 1 = lunes … 7 = domingo */
export const isoWeekday = (d: Date) => ((d.getDay() + 6) % 7) + 1;

/** Lunes de la semana de la fecha. */
export const startOfWeek = (d: Date) => addDays(d, 1 - isoWeekday(d));

/** Semanas (de lunes a domingo) que cubren el mes, con los días de los meses vecinos en los bordes. */
export function monthWeeks(year: number, month: number): Date[][] {
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const weeks: Date[][] = [];
  for (let start = startOfWeek(first); start <= last; start = addDays(start, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(start, i)));
  }
  return weeks;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "Octubre 2026" */
export const monthTitle = (d: Date) => cap(new Intl.DateTimeFormat('es', { month: 'long', year: 'numeric' }).format(d)).replace(' de ', ' ');

/** "Jueves 8 de octubre" */
export const longDay = (d: Date) => cap(new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'long' }).format(d));

/** "12 – 18 oct" o "28 sept – 4 oct" */
export function weekTitle(monday: Date) {
  const sunday = addDays(monday, 6);
  const fmt = (d: Date) => new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short' }).format(d).replace('.', '');
  return monday.getMonth() === sunday.getMonth() ? `${monday.getDate()} – ${fmt(sunday)}` : `${fmt(monday)} – ${fmt(sunday)}`;
}

/** "Lun, Mié y Vie" */
export function weekdayList(days: number[]) {
  const names = [...days].sort().map((v) => WEEKDAYS.find((w) => w.value === v)!.label.slice(0, 3));
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} y ${names.at(-1)}` : (names[0] ?? '');
}

// ---------- Servicio ----------

const unwrap = <T>({ data, error }: { data: T | null; error: { message: string } | null }, what: string): T => {
  if (error) throw new Error(`No se pudo ${what}.`);
  return data as T;
};

const deviceTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export type AssignInput = {
  playlistIds: string[];
  date: string;
  /** null o vacío = una sola vez */
  weekdays: number[] | null;
  untilWeeks: number | null;
};

export function validateAssign(input: AssignInput) {
  if (input.playlistIds.length === 0) return 'Elige al menos una rutina.';
  if (input.weekdays && input.weekdays.length === 0) return 'Elige en qué días se repite.';
  return null;
}

export const calendarService = {
  /** Días con rutinas entre from y to, ya expandidas las recurrencias. */
  async load(from: Date, to: Date): Promise<CalendarDays> {
    const [rows, scheduled] = await Promise.all([
      calendarRepository
        .getCalendar(toISODate(from), toISODate(to), deviceTimeZone())
        .then((r) => unwrap<CalendarRow[]>(r, 'cargar tu agenda') ?? []),
      calendarRepository.scheduled().then((r) => unwrap(r, 'cargar tus asignaciones') ?? []),
    ]);
    const repeats = new Map(scheduled.map((s) => [s.id, s.recurrence_weekdays?.length ? s.recurrence_weekdays : null]));

    const days: CalendarDays = {};
    for (const r of rows) {
      (days[r.day] ??= []).push({
        kind: r.kind === 'SCHEDULED' ? 'SCHEDULED' : 'UNSCHEDULED',
        playlistId: r.playlist_id,
        playlistName: r.playlist_name,
        completed: r.completed,
        scheduledWorkoutId: r.scheduled_workout_id,
        repeatsOn: r.scheduled_workout_id ? (repeats.get(r.scheduled_workout_id) ?? null) : null,
      });
    }
    return days;
  },

  /** Rutinas propias y guardadas para el selector de "Asignar rutina". */
  async routineOptions(userId: string): Promise<RoutineOption[]> {
    const saved = unwrap(await calendarRepository.savedIds(), 'cargar tus guardadas') ?? [];
    const rows = unwrap(await calendarRepository.routineOptions(userId, saved.map((s) => s.playlist_id)), 'cargar tus rutinas') ?? [];
    return rows.map((r) => ({
      id: r.id!,
      name: r.name ?? 'Rutina',
      coverUrl: r.cover_thumb_url ?? r.cover_url,
      estMinutes: r.est_minutes ?? 0,
      exerciseCount: r.exercise_count ?? 0,
      mine: r.owner_id === userId,
    }));
  },

  /** Asigna una o varias rutinas al día elegido, opcionalmente repitiendo en días de la semana (RF-15). */
  async assign(input: AssignInput) {
    const problem = validateAssign(input);
    if (problem) throw new Error(problem);
    const recurring = !!input.weekdays?.length;
    const until =
      recurring && input.untilWeeks ? toISODate(addDays(fromISODate(input.date), input.untilWeeks * 7 - 1)) : null;
    const { error } = await calendarRepository.schedule(
      input.playlistIds.map((playlist_id) => ({
        playlist_id,
        scheduled_date: input.date,
        recurrence_weekdays: recurring ? [...input.weekdays!].sort() : null,
        until_date: until,
      })),
    );
    if (error) throw new Error('No se pudo asignar la rutina.');
  },

  /** Quita la asignación completa (si se repite, se quitan todas sus repeticiones). */
  async unassign(scheduledWorkoutId: string) {
    const { error } = await calendarRepository.unschedule(scheduledWorkoutId);
    if (error) throw new Error('No se pudo quitar la rutina de tu agenda.');
  },
};
