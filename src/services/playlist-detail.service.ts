// PlaylistDetailService — detalle de rutina (Figma 210:529): cabecera, bloques, contadores,
// guardar (❤), duplicar (RF-10/RF-19) y "También te puede gustar".
import {
  playlistRepository,
  type PlaylistStats,
  type PlaylistSummary,
  type PublicProfile,
} from '@/repositories/playlist.repository';
import type { PlaylistCardData } from '@/services/home.service';

type RawItem = NonNullable<Awaited<ReturnType<typeof playlistRepository.getItems>>['data']>[number];
export type PlaylistBlock = RawItem;

export type PlaylistDetail = {
  summary: PlaylistSummary;
  blocks: PlaylistBlock[];
  totalSets: number;
  stats: PlaylistStats;
  isOwn: boolean;
  related: PlaylistCardData[];
  owners: Record<string, PublicProfile>;
};

// Etiquetas de los bloques especiales (RF-09)
export const SPECIAL_BLOCK_LABELS: Record<string, string> = {
  WARMUP: 'Calentamiento',
  STRETCH: 'Estiramiento',
  REST: 'Descanso',
  HYDRATION: 'Hidratación',
};

/** "4×8 · 80kg", "3×40s", "5 min" */
export function blockPrescription(b: PlaylistBlock) {
  if (b.kind !== 'EXERCISE') {
    const secs = b.duration_sec ?? b.rest_sec;
    if (!secs) return '';
    return secs >= 60 ? `${Math.round(secs / 60)} min` : `${secs} s`;
  }
  const volume = b.reps ? `${b.sets}×${b.reps}` : `${b.sets}×${b.duration_sec}s`;
  return b.weight_kg ? `${volume} · ${Number(b.weight_kg)}kg` : volume;
}

const unwrap = <T>({ data, error }: { data: T | null; error: { message: string } | null }, what: string): T => {
  if (error) throw new Error(`No se pudo cargar ${what}.`);
  return data as T;
};

async function loadRelated(summary: PlaylistSummary, userId: string) {
  const byGoal = summary.goal
    ? unwrap(await playlistRepository.publicByGoal(summary.goal, userId, 7), 'las sugerencias')
    : [];
  let related: PlaylistCardData[] = byGoal.filter((p) => p.id !== summary.id);
  if (related.length < 2) {
    const recs = unwrap(await playlistRepository.recommend(6), 'las sugerencias') ?? [];
    related = [...related, ...recs.filter((p) => p.id !== summary.id && !related.some((r) => r.id === p.id))];
  }
  return related.slice(0, 6);
}

export const playlistDetailService = {
  async load(playlistId: string, userId: string): Promise<PlaylistDetail> {
    const summary = unwrap(await playlistRepository.getSummary(playlistId), 'la rutina');
    if (!summary) throw new Error('Esta rutina no existe o es privada.');

    const [blocks, statsRows, related] = await Promise.all([
      playlistRepository.getItems(playlistId).then((r) => unwrap(r, 'los ejercicios') ?? []),
      playlistRepository.stats(playlistId).then((r) => unwrap(r, 'los contadores') ?? []),
      loadRelated(summary, userId),
    ]);

    const ownerIds = [...new Set([summary.owner_id!, ...related.map((p) => p.owner_id!)])];
    const owners = unwrap(await playlistRepository.publicProfiles(ownerIds), 'los autores') ?? [];

    return {
      summary,
      blocks,
      totalSets: blocks.reduce((n, b) => n + (b.kind === 'EXERCISE' ? (b.sets ?? 0) : 0), 0),
      stats: statsRows[0] ?? { saves: 0, copies: 0, saved_by_me: false },
      isOwn: summary.owner_id === userId,
      related,
      owners: Object.fromEntries(owners.map((o) => [o.user_id, o])),
    };
  },

  /** Guarda o quita de "Guardadas". Devuelve el nuevo estado. */
  async toggleSave(playlistId: string, userId: string, saved: boolean) {
    const { error } = saved
      ? await playlistRepository.unsave(playlistId, userId)
      : await playlistRepository.save(playlistId);
    if (error) throw new Error(saved ? 'No se pudo quitar de guardadas.' : 'No se pudo guardar la rutina.');
    return !saved;
  },

  /** Crea una copia independiente en la biblioteca del usuario y devuelve su id. */
  async duplicate(playlistId: string) {
    const { data, error } = await playlistRepository.duplicate(playlistId);
    if (error || !data) throw new Error('No se pudo duplicar la rutina.');
    return data;
  },
};
