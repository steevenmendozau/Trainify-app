// HomeService — arma las secciones del Home (Figma 210:255) en una sola carga paralela.
//   Tus Rutinas      → playlists propias, con progreso si hay una sesión en curso
//   <Categoría>      → playlists públicas del primer objetivo del usuario que tenga contenido
//   Exclusivo para ti → recommend_playlists: perfil completo del onboarding (objetivos, nivel, edad, IMC,
//                       lesiones, condiciones de salud, días por semana, equipamiento) + historial
//                       (músculos descansados, rutinas que le gustaron, esfuerzo de las últimas sesiones).
//                       Los motivos no van en cada tarjeta: se agrupan en un bloque arriba del carrusel
//                       (insights), junto con los datos del perfil que se tuvieron en cuenta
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
  insights: Insights;
  community: PlaylistCardData[];
  owners: Record<string, PublicProfile>;
};

export type Insights = {
  muscles: string[];
  notes: string[];
  /** Datos del perfil que pesan en la recomendación: edad, lesiones, condiciones, días por semana */
  considered: string[];
  /** El usuario declaró alguna condición de salud: se muestra el aviso médico */
  medical: boolean;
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
    case 'SAFE': {
      // reason_ref es una lesión (KNEE…) o una condición de salud (HYPERTENSION…)
      const { injuries, conditions } = strings().profileOptions;
      if (reason_ref && injuries[reason_ref as keyof typeof injuries])
        return strings().home.reasons.safeInjury(injuries[reason_ref as keyof typeof injuries].toLowerCase());
      if (reason_ref && conditions[reason_ref as keyof typeof conditions])
        return strings().home.reasons.safeCondition(conditions[reason_ref as keyof typeof conditions].toLowerCase());
      return strings().home.reasons.profile;
    }
    case 'ADAPTED':
      return strings().home.reasons.adapted;
    case 'LOW_IMPACT':
      return strings().home.reasons.lowImpact[reason_ref ?? ''] ?? strings().home.reasons.profile;
    case 'SCHEDULE':
      return strings().home.reasons.schedule[reason_ref ?? ''] ?? strings().home.reasons.profile;
    default:
      return strings().home.reasons.profile;
  }
}

// Lo que el recomendador usa del perfil, para que el usuario vea que sus respuestas del onboarding
// cuentan. El nivel va junto a la edad porque la compensa (un avanzado de 62 no se trata como un
// principiante). El peso y la altura no se muestran: el IMC solo aparece si explica un motivo (LOW_IMPACT).
function consideredFromProfile(profile: UserProfile) {
  const { injuries, conditions } = strings().profileOptions;
  const t = strings().home.insights;
  const age = profile.birth_year ? new Date().getFullYear() - profile.birth_year : null;
  return [
    ...(age ? [t.age(age)] : []),
    ...(profile.level ? [levelLabel(profile.level)] : []),
    ...profile.health_conditions.map((c) => conditions[c as keyof typeof conditions] ?? c),
    ...profile.injuries.map((i) => injuries[i as keyof typeof injuries] ?? i),
    ...(profile.training_days_per_week ? [t.perWeek(profile.training_days_per_week)] : []),
  ];
}

// Músculos sin entrenar esta semana como etiquetas; el resto de motivos, sin repetir y como mucho tres.
// Los que tienen que ver con la salud y la edad (SAFE, ADAPTED, LOW_IMPACT) van primero.
function summarizeReasons(items: RecommendedPlaylist[], profile: UserProfile): Insights {
  const rested = items.filter((p) => p.reason_kind === 'RESTED' && p.reason_ref);
  const muscles = [...new Set(rested.map((p) => muscleLabel(p.reason_ref!)))];
  const healthKinds = ['SAFE', 'ADAPTED', 'LOW_IMPACT'];
  const health = (p: RecommendedPlaylist) => (healthKinds.includes(p.reason_kind) ? 0 : 1);
  const others = items.filter((p) => p.reason_kind !== 'RESTED').sort((a, b) => health(a) - health(b));
  const notes = [...new Set(others.map(recommendationReason))].slice(0, 3);
  return {
    muscles,
    notes,
    considered: items.length ? consideredFromProfile(profile) : [],
    medical: profile.health_conditions.length > 0,
  };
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
      insights: summarizeReasons(forYou, profile),
      community,
      owners: Object.fromEntries(owners.map((o) => [o.user_id, o])),
    };
  },
};
