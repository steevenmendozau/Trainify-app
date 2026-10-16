// HomeService — arma las secciones del Home (Figma 210:255) en una sola carga paralela.
//   Tus Rutinas      → playlists propias, con progreso si hay una sesión en curso
//   <Categoría>      → playlists públicas del primer objetivo del usuario que tenga contenido
//   Exclusivo para ti → recommend_playlists: perfil + historial (músculos descansados, rutinas que le
//                       gustaron, esfuerzo de las últimas sesiones), con el motivo de cada una
//   De la comunidad  → playlists públicas recientes (reemplaza "De quien sigues": seguir usuarios es v2)
import { GOAL_CATEGORY_LABELS, MUSCLE_LABELS } from '@/lib/labels';
import {
  playlistRepository,
  type MyRoutine,
  type PlaylistSummary,
  type PublicProfile,
  type RecommendedPlaylist,
} from '@/repositories/playlist.repository';
import type { UserProfile } from '@/repositories/profile.repository';
import { levelLabel } from '@/services/profile.service';

export type PlaylistCardData = Pick<
  PlaylistSummary,
  'id' | 'owner_id' | 'name' | 'cover_url' | 'cover_thumb_url' | 'exercise_count' | 'est_minutes' | 'muscle_groups'
>;

export type HomeData = {
  streak: number;
  routines: MyRoutine[];
  category: { goal: string; label: string; items: PlaylistCardData[] } | null;
  forYou: (PlaylistCardData & { reason: string })[];
  community: PlaylistCardData[];
  owners: Record<string, PublicProfile>;
};

const unwrap = <T>({ data, error }: { data: T | null; error: { message: string } | null }, what: string): T => {
  if (error) throw new Error(`No se pudo cargar ${what}.`);
  return data as T;
};

/** Frase corta que explica por qué se recomienda la rutina (reason_kind / reason_ref de recommend_playlists). */
export function recommendationReason({ reason_kind, reason_ref }: Pick<RecommendedPlaylist, 'reason_kind' | 'reason_ref'>) {
  switch (reason_kind) {
    case 'LEVEL_UP':
      return `Para subir a ${levelLabel(reason_ref).toLowerCase()}: tus últimas sesiones fueron cómodas`;
    case 'LEVEL_DOWN':
      return 'Más liviana: tus últimas sesiones fueron muy exigentes';
    case 'RESTED':
      return `No entrenaste ${(MUSCLE_LABELS[reason_ref] ?? reason_ref).toLowerCase()} esta semana`;
    case 'SIMILAR':
      return `Parecida a ${reason_ref}`;
    case 'GOAL':
      return `Para tu objetivo: ${(GOAL_CATEGORY_LABELS[reason_ref] ?? reason_ref).toLowerCase()}`;
    default:
      return 'Acorde a tu nivel y equipamiento';
  }
}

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
      forYou: forYou.map((p) => ({ ...p, reason: recommendationReason(p) })),
      community,
      owners: Object.fromEntries(owners.map((o) => [o.user_id, o])),
    };
  },
};
