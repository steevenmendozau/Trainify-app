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
import { unwrap } from '@/lib/unwrap';
import { currentLocale, strings } from '@/i18n';

export type LibraryTab = 'saved' | 'created' | 'recent';

const TABS: LibraryTab[] = ['saved', 'created', 'recent'];
export const libraryTabs = () => TABS.map((value) => ({ value, label: strings().library.tabs[value] }));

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
  /** Hay una sesión a medias: la nota se resalta */
  inProgress?: boolean;
};

export type LibraryData = Record<LibraryTab, LibraryItem[]>;

const fromSummary = (s: PlaylistSummary, owners: Record<string, PublicProfile>, note?: string): LibraryItem => ({
  id: s.id!,
  name: s.name ?? strings().common.playlist,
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
    ? strings().library.inProgress(Math.min(r.exercises_done + 1, r.exercise_count), r.exercise_count)
    : undefined,
  inProgress: !!r.session_id,
});

/** "Hoy", "Ayer", "Hace 3 días", "Hace 2 semanas" o la fecha corta si pasó más de un mes. */
export function relativeDay(iso: string, now = new Date()) {
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(now) - startOfDay(new Date(iso))) / 86_400_000);
  const t = strings().library;
  if (days <= 0) return t.today;
  if (days === 1) return t.yesterday;
  if (days < 7) return t.daysAgo(days);
  if (days < 30) return t.weeksAgo(Math.floor(days / 7));
  return new Intl.DateTimeFormat(currentLocale(), { day: 'numeric', month: 'short' }).format(new Date(iso));
}

export const libraryService = {
  async load(userId: string): Promise<LibraryData> {
    const [saved, routines, sessions] = await Promise.all([
      libraryRepository.savedIds().then((r) => unwrap(r, 'saved') ?? []),
      playlistRepository.getMyRoutines(50).then((r) => unwrap(r, 'routines') ?? []),
      libraryRepository.recentSessions().then((r) => unwrap(r, 'recent') ?? []),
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
    const summaries = ids.length ? unwrap(await libraryRepository.summariesByIds(ids), 'playlists') ?? [] : [];
    const byId = new Map(summaries.map((s) => [s.id!, s]));

    // Autores de las rutinas ajenas
    const ownerIds = [...new Set(summaries.map((s) => s.owner_id!).filter((id) => id && id !== userId))];
    const ownerRows = ownerIds.length ? unwrap(await playlistRepository.publicProfiles(ownerIds), 'authors') ?? [] : [];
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
