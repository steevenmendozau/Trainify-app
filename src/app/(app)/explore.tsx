// Lista completa de una sección del Home ("Ver categorías" / "Ver todo"). Arriba, chips para pasar
// de una lista a otra: Para ti, Comunidad y cada categoría por objetivo. En "Para ti" las rutinas
// llevan su motivo (el mismo que resume el bloque de recomendaciones del Home) como encabezado.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/components/exercise/filter-chips';
import { PlaylistRow } from '@/components/home/playlist-row';
import { BackButton } from '@/components/ui/back-button';
import { Button } from '@/components/ui/button';
import { goalCategoryLabel } from '@/lib/labels';
import { useAuth } from '@/providers/auth-provider';
import { exploreService, GOALS, isExploreSection, type ExploreData, type ExploreSection } from '@/services/explore.service';
import { spacing, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';
import { strings, useI18n } from '@/i18n';

export default function ExploreScreen() {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const params = useLocalSearchParams<{ section?: string }>();
  const [section, setSection] = useState<ExploreSection>(isExploreSection(params.section) ? params.section : 'for-you');
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; data: ExploreData | null; error: string | null } | null>(null);
  const userId = profile?.user_id;
  const key = `${section}|${attempt}`;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    exploreService
      .load(section, userId)
      .then((data) => !cancelled && setResult({ key, data, error: null }))
      .catch(
        (err) =>
          !cancelled &&
          setResult({ key, data: null, error: err instanceof Error ? err.message : strings().loadErrors.playlists }),
      );
    return () => {
      cancelled = true;
    };
  }, [section, userId, key]);

  const current = result?.key === key ? result : null;
  const title = section === 'for-you' ? t.home.forYou : section === 'community' ? t.home.community : goalCategoryLabel(section);
  const sections: { value: ExploreSection; label: string }[] = [
    { value: 'for-you', label: t.explore.forYou },
    { value: 'community', label: t.explore.community },
    ...GOALS.map((g) => ({ value: g, label: goalCategoryLabel(g) })),
  ];

  return (
    <View style={[styles.root, { paddingTop: insets.top + 12 }]}>
      <View style={styles.header}>
        <BackButton onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} />
        <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
          {title}
        </Text>
      </View>

      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {sections.map((s) => (
            <Chip key={s.value} label={s.label} active={s.value === section} onPress={() => setSection(s.value)} />
          ))}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={{ paddingTop: 20, paddingBottom: insets.bottom + 40 }}>
        {!current && <ActivityIndicator color={colors.primary500} style={styles.loader} />}

        {current?.error && (
          <View style={styles.message}>
            <Text style={styles.errorText}>{current.error}</Text>
            <Button title={t.common.retry} variant="ghost" onPress={() => setAttempt((n) => n + 1)} />
          </View>
        )}

        {current?.data && current.data.items.length === 0 && (
          <View style={styles.message}>
            <Text style={styles.muted}>{t.explore.empty}</Text>
          </View>
        )}

        {current?.data && current.data.items.length > 0 && (
          <View style={styles.list}>
            {current.data.items.map((p, i, all) => (
              <View key={p.id} style={styles.item}>
                {/* El motivo va como encabezado: solo cuando cambia respecto de la rutina anterior */}
                {!!p.reason && p.reason !== all[i - 1]?.reason && <Text style={styles.reason}>{p.reason}</Text>}
                <PlaylistRow
                  playlist={p}
                  owner={current.data!.owners[p.owner_id!]}
                  onPress={() => router.push(`/playlist/${p.id}`)}
                  onPlay={() => router.push(`/playlist/${p.id}`)}
                />
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.neutral900 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: spacing.screenX },
  title: { ...typography.titleXL, color: colors.neutral50, flexShrink: 1 },
  chips: { gap: 8, paddingHorizontal: spacing.screenX, paddingTop: 18 },
  loader: { marginTop: 48 },
  message: { marginTop: 48, gap: 16, alignItems: 'center', paddingHorizontal: spacing.screenX },
  errorText: { ...typography.bodyMdMedium, color: colors.primary300, textAlign: 'center' },
  muted: { ...typography.bodyMdRegular, color: colors.neutral400, textAlign: 'center' },
  list: { gap: 22 },
  item: { gap: 8 },
  reason: { ...typography.meta, color: colors.primary300, paddingHorizontal: spacing.screenX },
}));
