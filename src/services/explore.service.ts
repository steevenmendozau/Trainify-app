// ExploreService — listas completas detrás de "Ver categorías" y "Ver todo" del Home.
//   for-you    → recommend_playlists completo, cada rutina con su motivo
//   community  → rutinas públicas recientes de otros usuarios
//   <objetivo> → rutinas públicas de esa categoría (STRENGTH, MOBILITY…)
import { unwrap } from '@/lib/unwrap';
import { playlistRepository, type PlaylistSummary, type PublicProfile } from '@/repositories/playlist.repository';
import { recommendationReason, type PlaylistCardData } from '@/services/home.service';

export const GOALS = ['HYPERTROPHY', 'STRENGTH', 'WEIGHT_LOSS', 'MOBILITY', 'ENDURANCE', 'GENERAL_FITNESS'] as const;
export type ExploreSection = 'for-you' | 'community' | (typeof GOALS)[number];

export const isExploreSection = (s: string | undefined): s is ExploreSection =>
  s === 'for-you' || s === 'community' || GOALS.includes(s as (typeof GOALS)[number]);

export type ExploreItem = PlaylistCardData & { reason?: string };
export type ExploreData = { items: ExploreItem[]; owners: Record<string, PublicProfile> };

const LIMIT = 30;

export const exploreService = {
  async load(section: ExploreSection, userId: string): Promise<ExploreData> {
    let items: ExploreItem[];
    if (section === 'for-you') {
      const recs = unwrap(await playlistRepository.recommend(LIMIT), 'recommendations') ?? [];
      items = recs.map((r) => ({ ...r, reason: recommendationReason(r) }));
    } else if (section === 'community') {
      items = unwrap<PlaylistSummary[]>(await playlistRepository.recentPublic(userId, LIMIT), 'community') ?? [];
    } else {
      items = unwrap<PlaylistSummary[]>(await playlistRepository.publicByGoal(section, userId, LIMIT), 'category') ?? [];
    }

    const ids = [...new Set(items.map((p) => p.owner_id).filter((id): id is string => !!id))];
    const owners = ids.length ? unwrap(await playlistRepository.publicProfiles(ids), 'authors') ?? [] : [];
    return { items, owners: Object.fromEntries(owners.map((o) => [o.user_id, o])) };
  },
};
