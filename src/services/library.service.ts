// LibraryService — arma las tres pestañas de la Biblioteca (RF-07, RF-19) en una sola carga paralela.
//   Guardadas → rutinas marcadas con ❤ en el detalle, en el orden en que se guardaron
//   Creadas   → rutinas propias (get_my_routines), con el avance si hay una sesión a medias
//   Recientes → rutinas entrenadas, una vez cada una, de la sesión más nueva a la más vieja
import { libraryRepository } from '@/repositories/library.repository';
import {
  playlistRepository,
  type MyRoutine,
  type PlaylistSummary,
  type PublicProfile,
} from '@/repositories/playlist.repository';

export type LibraryTab = 'saved' | 'created' | 'recent';

export const LIBRARY_TABS: { value: LibraryTab; label: string }[] = [
  { value: 'saved', label: 'Guardadas' },
  { value: 'created', label: 'Creadas' },
  { value: 'recent', label: 'Recientes' },
];

/** Fila de la Biblioteca: lo mismo para las tres pestañas, venga de la vista o del RPC. */
export type LibraryItem = {
  id: string;
  name: string;
  coverUrl: string | null;
  muscleGroups: string[];
  estMinutes: number;
  exerciseCount: number;
  /** Autor, solo si la rutina es de otra persona */
  owner?: PublicProfile;
  /** Texto corto extra: "En curso · 2 de 6" o "Hace 3 días" */
  note?: string;
};

export type LibraryData = Record<LibraryTab, LibraryItem[]>;

const unwrap = <T>({ data, error }: { data: T | null; error: { message: string } | null }, what: string): T => {
  if (error) throw new Error(`No se pudo cargar ${what}.`);
  return data as T;
};

const fromSummary = (s: PlaylistSummary, owners: Record<string, PublicProfile>, note?: string): LibraryItem => ({
  id: s.id!,
  name: s.name ?? 'Rutina',
  coverUrl: s.cover_thumb_url ?? s.cover_url,
  muscleGroups: s.muscle_groups ?? [],
  estMinutes: s.est_minutes ?? 0,
  exerciseCount: s.exercise_count ?? 0,
  owner: s.owner_id ? owners[s.owner_id] : undefined,
  note,
});

// get_my_routines solo trae la portada subida a mano; la vista también da la miniatura del primer ejercicio
const fromRoutine = (r: MyRoutine, summary?: PlaylistSummary): LibraryItem => ({
  id: r.playlist_id,
  name: r.name,
  coverUrl: r.cover_url ?? summary?.cover_thumb_url ?? summary?.cover_url ?? null,
  muscleGroups: r.muscle_groups ?? [],
  estMinutes: r.est_minutes,
  exerciseCount: r.exercise_count,
  note: r.session_id
    ? `En curso · ${Math.min(r.exercises_done + 1, r.exercise_count)} de ${r.exercise_count}`
    : undefined,
});

/** "Hoy", "Ayer", "Hace 3 días", "Hace 2 semanas" o la fecha corta si pasó más de un mes. */
export function relativeDay(iso: string, now = new Date()) {
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(now) - startOfDay(new Date(iso))) / 86_400_000);
  if (days <= 0) return 'Hoy';
  if (days === 1) return 'Ayer';
  if (days < 7) return `Hace ${days} días`;
  if (days < 30) {
    const weeks = Math.floor(days / 7);
    return weeks === 1 ? 'Hace 1 semana' : `Hace ${weeks} semanas`;
  }
  return new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short' }).format(new Date(iso));
}

export const libraryService = {
  async load(userId: string): Promise<LibraryData> {
    const [saved, routines, sessions] = await Promise.all([
      libraryRepository.savedIds().then((r) => unwrap(r, 'tus guardadas') ?? []),
      playlistRepository.getMyRoutines(50).then((r) => unwrap(r, 'tus rutinas') ?? []),
      libraryRepository.recentSessions().then((r) => unwrap(r, 'tus recientes') ?? []),
    ]);

    // Una entrada por rutina en Recientes: la sesión más nueva manda
    const lastTrained = new Map<string, string>();
    for (const s of sessions) {
      if (s.playlist_id && !lastTrained.has(s.playlist_id)) lastTrained.set(s.playlist_id, s.started_at);
    }
    const recentIds = [...lastTrained.keys()].slice(0, 20);
    const savedIds = saved.map((s) => s.playlist_id);

    // Datos de las tres pestañas en una sola consulta
    const ids = [...new Set([...savedIds, ...recentIds, ...routines.map((r) => r.playlist_id)])];
    const summaries = ids.length ? unwrap(await libraryRepository.summariesByIds(ids), 'las rutinas') ?? [] : [];
    const byId = new Map(summaries.map((s) => [s.id!, s]));

    // Autores de las rutinas ajenas
    const ownerIds = [...new Set(summaries.map((s) => s.owner_id!).filter((id) => id && id !== userId))];
    const ownerRows = ownerIds.length ? unwrap(await playlistRepository.publicProfiles(ownerIds), 'los autores') ?? [] : [];
    const owners = Object.fromEntries(ownerRows.map((o) => [o.user_id, o]));

    // Se respeta el orden original; las rutinas borradas o que pasaron a privadas no vuelven y se omiten
    const pick = (list: string[], note?: (id: string) => string) =>
      list.flatMap((id) => {
        const s = byId.get(id);
        return s ? [fromSummary(s, owners, note?.(id))] : [];
      });

    return {
      saved: pick(savedIds),
      created: routines.map((r) => fromRoutine(r, byId.get(r.playlist_id))),
      recent: pick(recentIds, (id) => relativeDay(lastTrained.get(id)!)),
    };
  },
};
