// SearchService — buscador de rutinas y usuarios, y perfil público de un usuario.
// Las búsquedas las resuelve la base (search_playlists / search_users): sin distinguir tildes ni
// mayúsculas, y con texto vacío devuelven sugerencias (rutinas más guardadas, creadores con más rutinas).
import { unwrap } from '@/lib/unwrap';
import {
  playlistRepository,
  type PlaylistSearchResult,
  type PlaylistSummary,
  type PublicProfile,
  type UserProfileHeader,
  type UserSearchResult,
} from '@/repositories/playlist.repository';

export type PlaylistResults = { items: PlaylistSearchResult[]; owners: Record<string, PublicProfile> };

async function ownersOf(ownerIds: string[]) {
  const ids = [...new Set(ownerIds)];
  if (!ids.length) return {};
  const owners = unwrap(await playlistRepository.publicProfiles(ids), 'authors') ?? [];
  return Object.fromEntries(owners.map((o) => [o.user_id, o]));
}

export const searchService = {
  async playlists(query: string): Promise<PlaylistResults> {
    const items = unwrap(await playlistRepository.searchPlaylists(query.trim()), 'search') ?? [];
    return { items, owners: await ownersOf(items.map((p) => p.owner_id)) };
  },

  async users(query: string): Promise<UserSearchResult[]> {
    return unwrap(await playlistRepository.searchUsers(query.trim()), 'search') ?? [];
  },

  /** null si el perfil no existe o no es visible (onboarding sin terminar). */
  async userProfile(userId: string): Promise<{ header: UserProfileHeader; playlists: PlaylistSummary[] } | null> {
    const [header, playlists] = await Promise.all([
      playlistRepository.userProfile(userId).then((r) => unwrap(r, 'userProfile')),
      playlistRepository.publicByOwner(userId).then((r) => unwrap(r, 'userProfile') ?? []),
    ]);
    return header ? { header, playlists } : null;
  },
};
