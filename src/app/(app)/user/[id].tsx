// Perfil público de otro usuario: foto, nombre, bio, cuántas rutinas publicó, cuántas veces se las
// guardaron, y la lista de sus rutinas públicas. Se llega desde el buscador o tocando el autor de una
// rutina. Solo muestra lo que el usuario ya hizo público: nada de datos de salud ni del cuerpo.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/home/avatar';
import { PlaylistRow } from '@/components/home/playlist-row';
import { BackButton } from '@/components/ui/back-button';
import { Button } from '@/components/ui/button';
import type { PlaylistSummary, UserProfileHeader } from '@/repositories/playlist.repository';
import { searchService } from '@/services/search.service';
import { radii, spacing, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';
import { strings, useI18n } from '@/i18n';

type Data = { header: UserProfileHeader; playlists: PlaylistSummary[] };

export default function UserProfileScreen() {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  // attempt sube con "Reintentar"; el resultado lleva su clave para no mostrar el de otro perfil
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; data: Data | null; error: string | null } | null>(null);
  const key = `${id}|${attempt}`;

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    searchService
      .userProfile(id)
      .then((data) => !cancelled && setResult({ key, data, error: null }))
      .catch(
        (err) =>
          !cancelled &&
          setResult({ key, data: null, error: err instanceof Error ? err.message : strings().user.loadError }),
      );
    return () => {
      cancelled = true;
    };
  }, [id, key]);

  const current = result?.key === key ? result : null;
  const error = current?.error ?? null;
  // undefined = cargando, null = no existe o no es público
  const data = current ? current.data : undefined;
  const load = () => setAttempt((n) => n + 1);

  const header = data?.header;
  const name = header ? header.display_name || header.username : '';
  // El autor de todas las filas es el mismo usuario: se arma una sola vez para OwnerTag
  const owner = header && {
    user_id: header.user_id,
    username: header.username,
    display_name: header.display_name,
    photo_url: header.photo_url,
  };

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 40 }}>
        <View style={styles.topBar}>
          <BackButton onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} />
        </View>

        {data === undefined && !error && <ActivityIndicator color={colors.primary500} style={styles.loader} />}
        {error && (
          <View style={styles.message}>
            <Text style={styles.errorText}>{error}</Text>
            <Button title={t.common.retry} variant="ghost" onPress={load} />
          </View>
        )}
        {data === null && !error && (
          <View style={styles.message}>
            <Text style={styles.muted}>{t.user.notFound}</Text>
          </View>
        )}

        {header && owner && (
          <>
            <View style={styles.hero}>
              <Avatar name={name} photoUrl={header.photo_url} size={88} />
              <Text style={styles.name} accessibilityRole="header">
                {name}
              </Text>
              <Text style={styles.handle}>@{header.username}</Text>
              {!!header.bio && <Text style={styles.bio}>{header.bio}</Text>}
            </View>

            <View style={styles.stats}>
              <Stat value={header.public_playlists} label={t.user.statRoutines} />
              <View style={styles.statDivider} />
              <Stat value={header.saves_received} label={t.user.statSaves} />
            </View>

            <Text style={styles.section}>{t.user.routines}</Text>
            {data.playlists.length === 0 ? (
              <Text style={[styles.muted, styles.noRoutines]}>{t.user.noRoutines}</Text>
            ) : (
              <View style={styles.list}>
                {data.playlists.map((p) => (
                  <PlaylistRow
                    key={p.id}
                    playlist={p}
                    owner={owner}
                    onPress={() => router.push(`/playlist/${p.id}`)}
                    onPlay={() => router.push(`/playlist/${p.id}`)}
                  />
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  const styles = useStyles();
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.neutral900 },
  topBar: { paddingHorizontal: spacing.screenX },
  loader: { marginTop: 80 },
  message: { marginTop: 60, gap: 16, alignItems: 'center', paddingHorizontal: spacing.screenX },
  errorText: { ...typography.bodyMdMedium, color: colors.primary300, textAlign: 'center' },
  muted: { ...typography.bodyMdRegular, color: colors.neutral400, textAlign: 'center' },
  hero: { alignItems: 'center', gap: 6, paddingHorizontal: spacing.screenX, marginTop: 8 },
  name: { ...typography.titleXL, color: colors.neutral50, marginTop: 10, textAlign: 'center' },
  handle: { ...typography.bodyMdMedium, color: colors.neutral400 },
  bio: { ...typography.bodyMdRegular, color: colors.neutral200, textAlign: 'center', marginTop: 6, maxWidth: 320 },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.screenX,
    marginTop: 24,
    paddingVertical: 14,
    borderRadius: radii.lg,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statValue: { ...typography.titleXL, fontSize: 22, color: colors.neutral50 },
  statLabel: { ...typography.meta, color: colors.neutral400 },
  statDivider: { width: 1, alignSelf: 'stretch', backgroundColor: colors.borderSubtle },
  section: { ...typography.bodyMdBold, color: colors.neutral50, paddingHorizontal: spacing.screenX, marginTop: 28, marginBottom: 18 },
  noRoutines: { paddingHorizontal: spacing.screenX },
  list: { gap: 20 },
}));
