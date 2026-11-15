// HomeService — arma las secciones del Home (Figma 210:255) en una sola carga paralela.
//   Tus Rutinas      → playlists propias, con progreso si hay una sesión en curso
//   <Categoría>      → playlists públicas del primer objetivo del usuario que tenga contenido
//   Exclusivo para ti → recommend_playlists: perfil + historial (músculos descansados, rutinas que le
//                       gustaron, esfuerzo de las últimas sesiones). Los motivos no van en cada tarjeta:
//                       se agrupan en un bloque de recomendaciones arriba del carrusel (insights)
//   De la comunidad  → playlists públicas recientes (reemplaza "De quien sigues": seguir usuarios es v2)
import { goalCategoryLabel, muscleLabel } from '@/lib/labels';
import {
  playlistRepository,
  type MyRoutine,
  type PlaylistSummary,
  type PublicProfile,
  type RecommendedPlaylist,
} from '@/repositories/playlist.repository';
import type { UserProfile } from '@/repositories/profile.repository';
import { levelLabel } from '@/services/profile.service';
import { unwrap } from '@/lib/unwrap';
import { strings } from '@/i18n';

export type PlaylistCardData = Pick<
  PlaylistSummary,
  'id' | 'owner_id' | 'name' | 'cover_url' | 'cover_thumb_url' | 'exercise_count' | 'est_minutes' | 'muscle_groups'
>;

export type HomeData = {
  streak: number;
  routines: MyRoutine[];
  category: { goal: string; label: string; items: PlaylistCardData[] } | null;
  forYou: PlaylistCardData[];
  /** Resumen de los motivos de "Exclusivo para ti" */
  insights: { muscles: string[]; notes: string[] };
  community: PlaylistCardData[];
  owners: Record<string, PublicProfile>;
};

/** Frase corta que explica por qué se recomienda la rutina (reason_kind / reason_ref de recommend_playlists). */
export function recommendationReason({ reason_kind, reason_ref }: Pick<RecommendedPlaylist, 'reason_kind' | 'reason_ref'>) {
  switch (reason_kind) {
    case 'LEVEL_UP':
      return strings().home.reasons.levelUp(levelLabel(reason_ref).toLowerCase());
    case 'LEVEL_DOWN':
      return strings().home.reasons.levelDown;
    case 'RESTED':
      return strings().home.reasons.rested(muscleLabel(reason_ref).toLowerCase());
    case 'SIMILAR':
      return strings().home.reasons.similar(reason_ref);
    case 'GOAL':
      return strings().home.reasons.goal(goalCategoryLabel(reason_ref).toLowerCase());
    default:
      return strings().home.reasons.profile;
  }
}

// Músculos sin entrenar esta semana como etiquetas; el resto de motivos, sin repetir y como mucho dos
function summarizeReasons(items: RecommendedPlaylist[]): HomeData['insights'] {
  const rested = items.filter((p) => p.reason_kind === 'RESTED' && p.reason_ref);
  const muscles = [...new Set(rested.map((p) => muscleLabel(p.reason_ref!)))];
  const notes = [...new Set(items.filter((p) => p.reason_kind !== 'RESTED').map(recommendationReason))].slice(0, 2);
  return { muscles, notes };
}

async function loadCategory(profile: UserProfile) {
  const fallback = ['STRENGTH', 'HYPERTROPHY', 'GENERAL_FITNESS'];
  const goals = [...profile.goals, ...fallback.filter((g) => !profile.goals.includes(g))];
  for (const goal of goals) {
    const items = unwrap(await playlistRepository.publicByGoal(goal, profile.user_id, 8), 'category');
    if (items.length) return { goal, label: goalCategoryLabel(goal), items };
  }
  return null;
}

export const homeService = {
  async load(profile: UserProfile): Promise<HomeData> {
    const [streak, routines, category, forYou, community] = await Promise.all([
      playlistRepository.streak().then((r) => unwrap(r, 'streak') ?? 0),
      playlistRepository.getMyRoutines(10).then((r) => unwrap(r, 'routines') ?? []),
      loadCategory(profile),
      playlistRepository.recommend(8).then((r) => unwrap<RecommendedPlaylist[]>(r, 'recommendations') ?? []),
      playlistRepository.recentPublic(profile.user_id, 4).then((r) => unwrap(r, 'community') ?? []),
    ]);

    // Autores de todas las tarjetas públicas, en una sola consulta
    const ownerIds = [...new Set([...(category?.items ?? []), ...forYou, ...community].map((p) => p.owner_id!))];
    const owners = ownerIds.length ? unwrap(await playlistRepository.publicProfiles(ownerIds), 'authors') ?? [] : [];

    return {
      streak,
      routines,
      category,
      forYou,
      insights: summarizeReasons(forYou),
      community,
      owners: Object.fromEntries(owners.map((o) => [o.user_id, o])),
    };
  },
};
