// CalendarService — agenda mensual y semanal (RF-14, RF-16) y asignación de rutinas (RF-15, CU-12).
// Las fechas viajan como texto YYYY-MM-DD en la hora local del dispositivo: así un entrenamiento
// de las 11 de la noche no se corre al día siguiente al pasar a UTC.
import { calendarRepository, type CalendarRow } from '@/repositories/calendar.repository';
import { feelingForRpe, formatVolume, type FeelingKey } from '@/services/session.service';
import { unwrap } from '@/lib/unwrap';
import { currentLocale, strings } from '@/i18n';

/** Días de la semana ISO (1 = lunes … 7 = domingo), como los guarda recurrence_weekdays. */
export const weekdays = () =>
  strings().agenda.weekdays.map(([short, label], i) => ({ value: i + 1, short, label }));

/** Hasta cuándo se repite una asignación. null = sin fin. */
export const untilOptions = () =>
  ([4, 8, 12, null] as const).map((weeks) => ({
    weeks,
    label: weeks === null ? strings().agenda.forever : strings().agenda.weeks(weeks),
  }));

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

/** Resultado de una sesión completada, para "Cómo te fue" al tocar un día. */
export type SessionResult = {
  sessionId: string;
  playlistName: string;
  minutes: number;
  sets: number;
  volume: string;
  /** null si la sesión se cerró sin valorar */
  feeling: FeelingKey | null;
};

/** Resultados agrupados por día (YYYY-MM-DD, hora local). */
export type DayResults = Record<string, SessionResult[]>;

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
export const monthTitle = (d: Date) =>
  cap(new Intl.DateTimeFormat(currentLocale(), { month: 'long', year: 'numeric' }).format(d)).replace(' de ', ' ');

/** "Jueves 8 de octubre" */
export const longDay = (d: Date) =>
  cap(new Intl.DateTimeFormat(currentLocale(), { weekday: 'long', day: 'numeric', month: 'long' }).format(d));

/** "12 – 18 oct" o "28 sept – 4 oct" */
export function weekTitle(monday: Date) {
  const sunday = addDays(monday, 6);
  const fmt = (d: Date) => new Intl.DateTimeFormat(currentLocale(), { day: 'numeric', month: 'short' }).format(d).replace('.', '');
  return monday.getMonth() === sunday.getMonth() ? `${monday.getDate()} – ${fmt(sunday)}` : `${fmt(monday)} – ${fmt(sunday)}`;
}

/** "Lun, Mié y Vie" / "Mon, Wed and Fri" */
export function weekdayList(days: number[]) {
  const names = [...days].sort().map((v) => strings().agenda.weekdays[v - 1]![1].slice(0, 3));
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} ${strings().agenda.and} ${names.at(-1)}` : (names[0] ?? '');
}

// ---------- Servicio ----------

const deviceTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export type AssignInput = {
  playlistIds: string[];
  date: string;
  /** null o vacío = una sola vez */
  weekdays: number[] | null;
  untilWeeks: number | null;
};

export function validateAssign(input: AssignInput) {
  if (input.playlistIds.length === 0) return strings().agenda.errors.pickRoutine;
  if (input.weekdays && input.weekdays.length === 0) return strings().agenda.errors.pickDays;
  return null;
}

export const calendarService = {
  /** Días con rutinas entre from y to, ya expandidas las recurrencias. */
  async load(from: Date, to: Date): Promise<CalendarDays> {
    const [rows, scheduled] = await Promise.all([
      calendarRepository
        .getCalendar(toISODate(from), toISODate(to), deviceTimeZone())
        .then((r) => unwrap<CalendarRow[]>(r, 'agenda') ?? []),
      calendarRepository.scheduled().then((r) => unwrap(r, 'assignments') ?? []),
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

  /** Sesiones completadas entre from y to (ambos incluidos), agrupadas por el día local en que empezaron. */
  async results(from: Date, to: Date): Promise<DayResults> {
    const rows =
      unwrap(await calendarRepository.completedSessions(from.toISOString(), addDays(to, 1).toISOString()), 'agenda') ?? [];
    const results: DayResults = {};
    for (const r of rows) {
      const logs = r.session_set_logs ?? [];
      const volume = logs.reduce((sum, l) => sum + (l.weight_kg ?? 0) * (l.reps_done ?? 0), 0);
      (results[toISODate(new Date(r.started_at))] ??= []).push({
        sessionId: r.id,
        playlistName: r.playlist_name ?? strings().session.workout,
        minutes: Math.max(1, Math.round((r.total_duration_sec ?? 0) / 60)),
        sets: logs.length,
        volume: formatVolume(volume),
        feeling: r.rpe != null ? feelingForRpe(r.rpe) : null,
      });
    }
    return results;
  },

  /** Rutinas propias y guardadas para el selector de "Asignar rutina". */
  async routineOptions(userId: string): Promise<RoutineOption[]> {
    const saved = unwrap(await calendarRepository.savedIds(), 'saved') ?? [];
    const rows = unwrap(await calendarRepository.routineOptions(userId, saved.map((s) => s.playlist_id)), 'routines') ?? [];
    return rows.map((r) => ({
      id: r.id!,
      name: r.name ?? strings().common.playlist,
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
    if (error) throw new Error(strings().agenda.errors.assign);
  },

  /** Quita la asignación completa (si se repite, se quitan todas sus repeticiones). */
  async unassign(scheduledWorkoutId: string) {
    const { error } = await calendarRepository.unschedule(scheduledWorkoutId);
    if (error) throw new Error(strings().agenda.errors.unassign);
  },
};
