// HomeService — arma las secciones del Home (Figma 210:255) en una sola carga paralela.
//   Tus Rutinas      → playlists propias, con progreso si hay una sesión en curso
//   <Categoría>      → playlists públicas del primer objetivo del usuario que tenga contenido
//   Exclusivo para ti → recommend_playlists (objetivo, nivel, duración y equipamiento)
//   De la comunidad  → playlists públicas recientes (reemplaza "De quien sigues": seguir usuarios es v2)
import { GOAL_CATEGORY_LABELS } from '@/lib/labels';
import {
  playlistRepository,
  type MyRoutine,
  type PlaylistSummary,
  type PublicProfile,
  type RecommendedPlaylist,
} from '@/repositories/playlist.repository';
import type { UserProfile } from '@/repositories/profile.repository';

export type PlaylistCardData = Pick<
  PlaylistSummary,
  'id' | 'owner_id' | 'name' | 'cover_url' | 'cover_thumb_url' | 'exercise_count' | 'est_minutes' | 'muscle_groups'
>;

export type HomeData = {
  streak: number;
  routines: MyRoutine[];
  category: { goal: string; label: string; items: PlaylistCardData[] } | null;
  forYou: PlaylistCardData[];
  community: PlaylistCardData[];
  owners: Record<string, PublicProfile>;
};

const unwrap = <T>({ data, error }: { data: T | null; error: { message: string } | null }, what: string): T => {
  if (error) throw new Error(`No se pudo cargar ${what}.`);
  return data as T;
};

async function loadCategory(profile: UserProfile) {
  const fallback = ['STRENGTH', 'HYPERTROPHY', 'GENERAL_FITNESS'];
  const goals = [...profile.goals, ...fallback.filter((g) => !profile.goals.includes(g))];
  for (const goal of goals) {
    const items = unwrap(await playlistRepository.publicByGoal(goal, profile.user_id, 8), 'la categoría');
    if (items.length) return { goal, label: GOAL_CATEGORY_LABELS[goal] ?? goal, items };
  }
  return null;
}

export const homeService = {
  async load(profile: UserProfile): Promise<HomeData> {
    const [streak, routines, category, forYou, community] = await Promise.all([
      playlistRepository.streak().then((r) => unwrap(r, 'tu racha') ?? 0),
      playlistRepository.getMyRoutines(10).then((r) => unwrap(r, 'tus rutinas') ?? []),
      loadCategory(profile),
      playlistRepository.recommend(8).then((r) => unwrap<RecommendedPlaylist[]>(r, 'tus recomendaciones') ?? []),
      playlistRepository.recentPublic(profile.user_id, 4).then((r) => unwrap(r, 'la comunidad') ?? []),
    ]);

    // Autores de todas las tarjetas públicas, en una sola consulta
    const ownerIds = [...new Set([...(category?.items ?? []), ...forYou, ...community].map((p) => p.owner_id!))];
    const owners = ownerIds.length ? unwrap(await playlistRepository.publicProfiles(ownerIds), 'los autores') ?? [] : [];

    return {
      streak,
      routines,
      category,
      forYou,
      community,
      owners: Object.fromEntries(owners.map((o) => [o.user_id, o])),
    };
  },
};
