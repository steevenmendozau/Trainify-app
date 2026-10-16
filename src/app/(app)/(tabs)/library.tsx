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
import { libraryService, libraryTabs, type LibraryData, type LibraryTab } from '@/services/library.service';
import { spacing, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';
import { strings, useI18n } from '@/i18n';

const explore = () => router.navigate('/home');
const create = () => router.push('/playlist/edit');

const EMPTY: Record<LibraryTab, { icon: number; action: 'explore' | 'create'; onAction: () => void }> = {
  saved: { icon: require('@/assets/figma/icon-heart.svg'), action: 'explore', onAction: explore },
  created: { icon: require('@/assets/figma/tab-plus.svg'), action: 'create', onAction: create },
  recent: { icon: require('@/assets/figma/icon-clock.svg'), action: 'explore', onAction: explore },
};

export default function LibraryScreen() {
  const { t } = useI18n();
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
      setError(err instanceof Error ? err.message : strings().library.loadError);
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
            {t.library.title}
          </Text>
          <Text style={styles.subtitle}>{t.library.subtitle}</Text>
        </View>

        <LibraryTabs tabs={libraryTabs()} active={tab} counts={counts ?? undefined} onChange={setTab} />

        {!data && !error && <ActivityIndicator color={colors.primary500} style={styles.loader} />}
        {error && (
          <View style={styles.error}>
            <Text style={styles.errorText}>{error}</Text>
            <Button title={t.common.retry} variant="ghost" onPress={load} />
          </View>
        )}

        {data &&
          (items.length === 0 ? (
            <LibraryEmpty
                icon={EMPTY[tab].icon}
                title={t.library.empty[tab][0]}
                body={t.library.empty[tab][1]}
                action={t.library[EMPTY[tab].action]}
                onAction={EMPTY[tab].onAction}
              />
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
