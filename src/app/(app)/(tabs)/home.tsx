// Home — Figma 210:255 (versión rediseñada).
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/home/avatar';
import { EmptyRoutineCard } from '@/components/home/empty-routine-card';
import { PlaylistCard } from '@/components/home/playlist-card';
import { PlaylistRow } from '@/components/home/playlist-row';
import { RecommendationsBlock } from '@/components/home/recommendations-block';
import { RoutineCard } from '@/components/home/routine-card';
import { SectionHeader } from '@/components/home/section-header';
import { StreakPill } from '@/components/home/streak-pill';
import { TAB_BAR_HEIGHT } from '@/components/home/tab-bar';
import { Button } from '@/components/ui/button';
import { formatToday } from '@/lib/labels';
import { useAuth } from '@/providers/auth-provider';
import { homeService, type HomeData } from '@/services/home.service';
import { fontFamilies, spacing, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';
import { strings, useI18n } from '@/i18n';

const openPlaylist = (id: string | null) => id && router.push(`/playlist/${id}`);
// "Ver categorías" y "Ver todo" abren la lista completa de esa sección
const explore = (section: string) => () => router.push({ pathname: '/explore', params: { section } });

export default function HomeScreen() {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const [data, setData] = useState<HomeData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!profile) return;
    try {
      setError(null);
      setData(await homeService.load(profile));
    } catch (err) {
      setError(err instanceof Error ? err.message : strings().loadErrors.home);
    }
  }, [profile]);

  // Recarga cada vez que se vuelve al Home (p. ej. después de crear o entrenar una rutina)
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

  const name = profile?.display_name || profile?.username || '';

  return (
    <View style={styles.root}>
      <Background />
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 18, paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 40 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.neutral400} />}>
        {/* Encabezado: fecha, racha y avatar */}
        <View style={styles.header}>
          <View>
            <Text style={styles.today}>{t.home.today}</Text>
            <Text style={styles.date}>{formatToday()}</Text>
          </View>
          <View style={styles.headerRight}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.search.open}
              hitSlop={6}
              onPress={() => router.push('/search')}
              style={({ pressed }) => [styles.searchButton, pressed && styles.pressed]}>
              <Image source={require('@/assets/figma/icon-search.svg')} style={styles.searchIcon} tintColor={colors.neutral50} />
            </Pressable>
            <StreakPill days={data?.streak ?? 0} onPress={() => router.push('/progress')} />
            <Avatar name={name} photoUrl={profile?.photo_url} size={42} />
          </View>
        </View>

        {!data && !error && <ActivityIndicator color={colors.primary500} style={styles.loader} />}
        {error && (
          <View style={styles.error}>
            <Text style={styles.errorText}>{error}</Text>
            <Button title={t.common.retry} variant="ghost" onPress={load} />
          </View>
        )}

        {data && (
          <View style={styles.sections}>
            <Section title={t.home.yourRoutines}>
              <Carousel gap={21}>
                {data.routines.length === 0 ? (
                  <EmptyRoutineCard onPress={() => router.navigate('/create')} />
                ) : (
                  data.routines.map((r) => <RoutineCard key={r.playlist_id} routine={r} onPress={() => openPlaylist(r.playlist_id)} />)
                )}
              </Carousel>
            </Section>

            {data.category && (
              <Section title={data.category.label} action={t.home.seeCategories} onAction={explore(data.category.goal)}>
                <Carousel gap={16}>
                  {data.category.items.map((p) => (
                    <PlaylistCard key={p.id} playlist={p} owner={data.owners[p.owner_id!]} onPress={() => openPlaylist(p.id)} />
                  ))}
                </Carousel>
              </Section>
            )}

            {data.forYou.length > 0 && (
              <Section title={t.home.forYou} action={t.home.seeAll} onAction={explore('for-you')}>
                <RecommendationsBlock insights={data.insights} />
                <Carousel gap={14}>
                  {data.forYou.map((p) => (
                    <PlaylistCard
                      key={p.id}
                      variant="wide"
                      playlist={p}
                      owner={data.owners[p.owner_id!]}
                      onPress={() => openPlaylist(p.id)}
                    />
                  ))}
                </Carousel>
              </Section>
            )}

            {data.community.length > 0 && (
              <Section title={t.home.community} action={t.home.seeAll} onAction={explore('community')}>
                <View style={styles.list}>
                  {data.community.map((p) => (
                    <PlaylistRow
                      key={p.id}
                      playlist={p}
                      owner={data.owners[p.owner_id!]}
                      onPress={() => openPlaylist(p.id)}
                      onPlay={() => openPlaylist(p.id)}
                    />
                  ))}
                </View>
              </Section>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function Section({ title, action, onAction, children }: { title: string; action?: string; onAction?: () => void; children: React.ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.section}>
      <SectionHeader title={title} action={action} onAction={onAction} />
      {children}
    </View>
  );
}

function Carousel({ gap, children }: { gap: number; children: React.ReactNode }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: spacing.screenX, gap }}>
      {children}
    </ScrollView>
  );
}

// Fondo: degradado rojo superior (Figma 210:256, 495 px, 18 %, 214.4°) + vinilo difuminado (210:261)
function Background() {
  const styles = useStyles();
  const { colors, scheme } = useTheme();
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient
        colors={[colors.glow, colors.neutral900]}
        locations={[0.16, 0.83]}
        start={{ x: 0.967, y: -0.017 }}
        end={{ x: 0.033, y: 1.017 }}
        style={styles.glow}
      />
      {/* El vinilo es una foto oscura difuminada: sobre fondo claro se ve como una mancha gris */}
      {scheme === 'dark' && (
        <Image source={require('@/assets/figma/home-vinyl.webp')} style={styles.vinyl} blurRadius={22} />
      )}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.neutral900 },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: 495, opacity: 0.18 },
  vinyl: {
    position: 'absolute',
    left: 86 + 594 * 0.1321,
    top: -268 + 594 * 0.1153,
    width: 594,
    height: 594,
    opacity: 0.16,
    transform: [{ scaleX: -1 }],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 24,
    paddingRight: spacing.screenX,
  },
  today: { fontFamily: fontFamilies.interBold, fontSize: 18, color: colors.neutral50 },
  date: { fontFamily: fontFamilies.interRegular, fontSize: 15, color: colors.neutral50 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  searchButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  searchIcon: { width: 20, height: 20 },
  pressed: { opacity: 0.8 },
  loader: { marginTop: 80 },
  error: { margin: spacing.screenX, marginTop: 60, gap: 16, alignItems: 'center' },
  errorText: { ...typography.bodyMdMedium, color: colors.primary300, textAlign: 'center' },
  sections: { marginTop: 28, gap: 32 },
  section: { gap: 20 },
  list: { gap: 24 },
}));
