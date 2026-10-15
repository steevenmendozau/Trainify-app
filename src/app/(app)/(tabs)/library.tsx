// Biblioteca (RF-07, RF-19) — Figma 77:2564. Tres pestañas: Guardadas, Creadas y Recientes.
// Mismo fondo y márgenes que el Home; se recarga cada vez que se vuelve a la pestaña.
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TAB_BAR_HEIGHT } from '@/components/home/tab-bar';
import { LibraryEmpty } from '@/components/library/library-empty';
import { LibraryRow } from '@/components/library/library-row';
import { LibraryTabs } from '@/components/library/library-tabs';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/providers/auth-provider';
import { LIBRARY_TABS, libraryService, type LibraryData, type LibraryTab } from '@/services/library.service';
import { spacing, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';

const explore = () => router.navigate('/home');
const create = () => router.push('/playlist/edit');

const EMPTY: Record<LibraryTab, { icon: number; title: string; body: string; action: string; onAction: () => void }> = {
  saved: {
    icon: require('@/assets/figma/icon-heart.svg'),
    title: 'Aún no guardas rutinas',
    body: 'Toca el corazón en cualquier rutina de la comunidad y aparecerá aquí.',
    action: 'Explorar rutinas',
    onAction: explore,
  },
  created: {
    icon: require('@/assets/figma/tab-plus.svg'),
    title: 'Aún no creas rutinas',
    body: 'Arma tu propia playlist de ejercicios con bloques, series y descansos.',
    action: 'Crear rutina',
    onAction: create,
  },
  recent: {
    icon: require('@/assets/figma/icon-clock.svg'),
    title: 'Aún no entrenas',
    body: 'Las rutinas que entrenes se irán guardando aquí para repetirlas rápido.',
    action: 'Explorar rutinas',
    onAction: explore,
  },
};

export default function LibraryScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const [tab, setTab] = useState<LibraryTab>('saved');
  const [data, setData] = useState<LibraryData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!profile) return;
    try {
      setError(null);
      setData(await libraryService.load(profile.user_id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar tu biblioteca.');
    }
  }, [profile]);

  // Al volver (p. ej. después de guardar, crear o entrenar una rutina) la lista ya está al día
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const items = data?.[tab] ?? [];
  const counts = data && { saved: data.saved.length, created: data.created.length, recent: data.recent.length };

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={[colors.glow, colors.neutral900]}
        // Termina a la mitad de la diagonal: así la esquina inferior derecha ya es fondo y no se ve el corte
        locations={[0.1, 0.5]}
        start={{ x: 0.967, y: -0.017 }}
        end={{ x: 0.033, y: 1.017 }}
        style={styles.glow}
        pointerEvents="none"
      />
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 18, paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 40 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.neutral400} />}>
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">
            Tu Biblioteca
          </Text>
          <Text style={styles.subtitle}>Tus rutinas guardadas, creadas y las últimas que entrenaste.</Text>
        </View>

        <LibraryTabs tabs={LIBRARY_TABS} active={tab} counts={counts ?? undefined} onChange={setTab} />

        {!data && !error && <ActivityIndicator color={colors.primary500} style={styles.loader} />}
        {error && (
          <View style={styles.error}>
            <Text style={styles.errorText}>{error}</Text>
            <Button title="Reintentar" variant="ghost" onPress={load} />
          </View>
        )}

        {data &&
          (items.length === 0 ? (
            <LibraryEmpty {...EMPTY[tab]} />
          ) : (
            <View style={styles.list}>
              {items.map((item) => (
                <LibraryRow key={item.id} item={item} onPress={() => router.push(`/playlist/${item.id}`)} />
              ))}
            </View>
          ))}
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.neutral900 },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: 495, opacity: 0.18 },
  header: { gap: 6, paddingHorizontal: spacing.screenX, marginBottom: 20 },
  title: { ...typography.titleXL, color: colors.neutral50 },
  subtitle: { ...typography.bodyMdRegular, color: colors.neutral400 },
  loader: { marginTop: 80 },
  error: { margin: spacing.screenX, marginTop: 60, gap: 16, alignItems: 'center' },
  errorText: { ...typography.bodyMdMedium, color: colors.primary300, textAlign: 'center' },
  list: { marginTop: 24, gap: 20 },
}));
