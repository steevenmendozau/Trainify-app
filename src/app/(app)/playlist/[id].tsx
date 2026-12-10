// Detalle de rutina — Figma 210:529 (CU-09/RF-10: duplicar; RF-19: guardar/copiar).
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/home/avatar';
import { BackButton } from '@/components/ui/back-button';
import { BlockRow } from '@/components/playlist/block-row';
import { CircleButton } from '@/components/playlist/circle-button';
import { OwnerTag } from '@/components/home/owner-tag';
import { Button } from '@/components/ui/button';
import { muscleList } from '@/lib/labels';
import { notify } from '@/lib/notify';
import { useAuth } from '@/providers/auth-provider';
import { playlistDetailService, type PlaylistDetail } from '@/services/playlist-detail.service';
import { fontFamilies, radii, spacing, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';
import { strings, useI18n } from '@/i18n';

const compact = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(n));

export default function PlaylistDetailScreen() {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const userId = session!.user.id;

  // Se guarda junto con el id que se pidió: al pasar a otra rutina desde "También te puede gustar"
  // el detalle anterior deja de mostrarse en el mismo render, sin esperar a que llegue el nuevo
  const [loaded, setLoaded] = useState<{ id: string; detail: PlaylistDetail } | null>(null);
  const detail = loaded?.id === id ? loaded.detail : null;
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'save' | 'copy' | null>(null);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  // "Reintentar" solo sube este contador para que el efecto vuelva a pedir la rutina
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // Si se abre otra rutina antes de que llegue la respuesta, la respuesta vieja se descarta
    let current = true;
    playlistDetailService
      .load(id, userId)
      .then((data) => {
        if (!current) return;
        setLoaded({ id, detail: data });
        setError(null);
      })
      .catch((err) => {
        if (current) setError(err instanceof Error ? err.message : strings().loadErrors.playlist);
      });
    return () => {
      current = false;
    };
  }, [id, userId, attempt]);

  // Al abrir otra rutina desde "También te puede gustar" (o en web, al venir del Home) empezar arriba
  useEffect(() => {
    if (detail) scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [detail?.summary.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const onToggleSave = async () => {
    if (!detail) return;
    setBusy('save');
    try {
      const saved = await playlistDetailService.toggleSave(id, userId, detail.stats.saved_by_me);
      setLoaded({
        id,
        detail: {
          ...detail,
          stats: { ...detail.stats, saved_by_me: saved, saves: detail.stats.saves + (saved ? 1 : -1) },
        },
      });
    } catch (err) {
      notify(t.common.oops, err instanceof Error ? err.message : t.common.genericError);
    } finally {
      setBusy(null);
    }
  };

  const onDuplicate = async () => {
    setBusy('copy');
    try {
      const newId = await playlistDetailService.duplicate(id);
      notify(t.playlist.duplicated, t.playlist.duplicatedBody, () =>
        router.replace(`/playlist/${newId}`),
      );
    } catch (err) {
      notify(t.common.oops, err instanceof Error ? err.message : t.common.genericError);
    } finally {
      setBusy(null);
    }
  };

  const onShare = () =>
    Share.share({
      message: t.playlist.shareMessage(detail?.summary.name ?? '', `trainify://playlist/${id}`),
    }).catch(() => {});

  const onStart = () => router.push(`/session/${id}`);

  if (!detail) {
    return (
      <View style={[styles.root, styles.center]}>
        <View style={[styles.back, { top: insets.top + 16 }]}>
          <BackButton onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} />
        </View>
        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
            <Button title={t.common.retry} variant="ghost" onPress={() => setAttempt((n) => n + 1)} />
          </View>
        ) : (
          <ActivityIndicator color={colors.primary500} />
        )}
      </View>
    );
  }

  const { summary, blocks, stats, owners } = detail;
  const owner = owners[summary.owner_id!];
  // Número que se muestra en cada ejercicio; los bloques especiales no cuentan
  const exerciseNumbers = blocks.map((b, i) =>
    b.kind === 'EXERCISE' ? blocks.slice(0, i + 1).filter((x) => x.kind === 'EXERCISE').length : 0,
  );

  return (
    <View style={styles.root}>
      <LinearGradient
        pointerEvents="none"
        colors={[colors.primary500, colors.neutral900]}
        locations={[0.256, 0.999]}
        style={styles.glow}
      />
      <ScrollView ref={scrollRef} contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 40 }}>
        <View style={styles.backRow}>
          <BackButton onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} />
        </View>

        {/* Portada, título y autor */}
        <View style={styles.hero}>
          <View style={styles.cover}>
            {summary.cover_url && (
              <Image source={{ uri: summary.cover_url }} style={StyleSheet.absoluteFill} contentFit="cover" />
            )}
          </View>
          <View style={styles.titleBlock}>
            <Text style={styles.title} accessibilityRole="header">
              {summary.name}
            </Text>
            {owner && (
              // Tocar al autor abre su perfil público
              <Pressable
                accessibilityRole="link"
                accessibilityLabel={`@${owner.username}`}
                hitSlop={8}
                onPress={() => router.push(`/user/${owner.user_id}`)}
                style={({ pressed }) => [styles.ownerRow, pressed && { opacity: 0.7 }]}>
                <Avatar name={owner.display_name || owner.username} photoUrl={owner.photo_url} size={20} />
                <Text style={styles.owner}>@{owner.username}</Text>
              </Pressable>
            )}
          </View>

          {/* Duración · ejercicios · veces guardada */}
          <View style={styles.stats}>
            <Stat icon={require('@/assets/figma/icon-clock.svg')} label={t.common.min(summary.est_minutes ?? 0)} />
            <Stat icon={require('@/assets/figma/icon-dumbbell.svg')} label={t.common.exercises(summary.exercise_count ?? 0)} />
            <Stat icon={require('@/assets/figma/icon-heart-sm.svg')} label={compact(stats.saves)} a11y={t.playlist.saves(stats.saves)} />
          </View>
        </View>

        {/* Acciones */}
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            onPress={onStart}
            style={({ pressed }) => [styles.start, pressed && styles.pressed]}>
            <Image source={require('@/assets/figma/icon-play-sm.svg')} style={styles.startIcon} />
            <Text style={styles.startText}>{t.playlist.start}</Text>
          </Pressable>
          {!detail.isOwn && (
            <CircleButton
              icon={require('@/assets/figma/icon-heart.svg')}
              label={stats.saved_by_me ? t.playlist.unsave : t.playlist.save}
              active={stats.saved_by_me}
              loading={busy === 'save'}
              onPress={onToggleSave}
            />
          )}
          {/* Bloque A (RF-07): solo el dueño edita; ocupa el lugar del ❤, que en rutinas propias no aparece */}
          {detail.isOwn && (
            <CircleButton
              icon={require('@/assets/figma/icon-edit.svg')}
              label={t.playlist.edit}
              onPress={() => router.push({ pathname: '/playlist/edit', params: { id } })}
            />
          )}
          <CircleButton
            icon={require('@/assets/figma/icon-copy.svg')}
            label={t.playlist.duplicate}
            loading={busy === 'copy'}
            onPress={onDuplicate}
          />
          <CircleButton icon={require('@/assets/figma/icon-share.svg')} label={t.playlist.share} onPress={onShare} />
        </View>

        {/* Bloques */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t.playlist.exercises}</Text>
            <Text style={styles.sectionMeta}>{t.playlist.totalSets(detail.totalSets)}</Text>
          </View>
          <View style={styles.blocks}>
            {blocks.map((b, i) => (
              <BlockRow
                key={b.id}
                block={b}
                index={exerciseNumbers[i]}
                onPress={b.exercise ? () => router.push(`/exercises/${b.exercise!.id}`) : undefined}
              />
            ))}
          </View>
        </View>

        {/* También te puede gustar */}
        {detail.related.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, styles.padded]}>{t.playlist.related}</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.relatedRow}>
              {detail.related.map((p) => (
                <Pressable
                  key={p.id}
                  accessibilityRole="button"
                  accessibilityLabel={p.name ?? t.common.playlist}
                  onPress={() => router.push(`/playlist/${p.id}`)}
                  style={({ pressed }) => [styles.related, pressed && styles.pressed]}>
                  <View style={styles.relatedImage}>
                    {(p.cover_thumb_url ?? p.cover_url) && (
                      <Image source={{ uri: p.cover_thumb_url ?? p.cover_url! }} style={StyleSheet.absoluteFill} contentFit="cover" />
                    )}
                  </View>
                  <View style={styles.relatedTexts}>
                    <View style={styles.relatedTitleBlock}>
                      <Text style={styles.relatedTitle} numberOfLines={1}>
                        {p.name}
                      </Text>
                      <Text style={styles.relatedSubtitle} numberOfLines={1}>
                        {muscleList(p.muscle_groups)}
                      </Text>
                    </View>
                    <OwnerTag owner={owners[p.owner_id!]} />
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function Stat({ icon, label, a11y }: { icon: number; label: string; a11y?: string }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.stat} accessible accessibilityLabel={a11y ?? label}>
      <Image source={icon} style={styles.statIcon} tintColor={colors.neutral400} />
      <Text style={styles.statText}>{label}</Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.neutral900 },
  center: { alignItems: 'center', justifyContent: 'center' },
  back: { position: 'absolute', left: spacing.screenX },
  // Figma 210:530: 605 px, 18 %, casi vertical (179.9°), #FF144E 25.6 % → #050505
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: 605, opacity: 0.18 },
  backRow: { paddingHorizontal: spacing.screenX, height: 32 },
  hero: { alignItems: 'center', marginTop: 9 },
  cover: { width: 202, height: 202, borderRadius: radii.sm, overflow: 'hidden', backgroundColor: '#FAFAFA' },
  titleBlock: { marginTop: 20, width: 260, gap: 8, alignItems: 'center' },
  title: { ...typography.displayXL, color: colors.neutral50, textAlign: 'center' },
  ownerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  owner: { ...typography.bodyMdMedium, color: colors.neutral400 },
  stats: { flexDirection: 'row', gap: 16, marginTop: 18 },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statIcon: { width: 14, height: 14 },
  statText: { ...typography.bodyMdRegular, color: colors.neutral50 },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 32,
    paddingHorizontal: spacing.screenX,
    alignItems: 'center',
  },
  start: {
    flex: 1,
    height: 44,
    borderRadius: 38,
    backgroundColor: colors.primary500,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  startIcon: { width: 14, height: 14 },
  startText: { fontFamily: fontFamilies.clashSemibold, fontSize: 16, lineHeight: 20, letterSpacing: -0.16, color: colors.onPrimary },
  pressed: { opacity: 0.85 },
  section: { marginTop: 32, gap: 24 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.screenX,
  },
  sectionTitle: { fontFamily: fontFamilies.clashSemibold, fontSize: 20, lineHeight: 24, letterSpacing: -0.2, color: colors.neutral50 },
  sectionMeta: { ...typography.bodySmRegular, color: colors.neutral500 },
  padded: { paddingHorizontal: spacing.screenX },
  blocks: { gap: 18, paddingHorizontal: spacing.screenX },
  relatedRow: { paddingHorizontal: spacing.screenX, gap: 16 },
  related: { width: 160, gap: 20 },
  relatedImage: { width: 160, height: 160, borderRadius: radii.xs, overflow: 'hidden', backgroundColor: '#FAFAFA' },
  relatedTexts: { gap: 12 },
  relatedTitleBlock: { gap: 2 },
  relatedTitle: { fontFamily: fontFamilies.clashSemibold, fontSize: 16, lineHeight: 20, letterSpacing: -0.16, color: colors.neutral50 },
  relatedSubtitle: { ...typography.bodySmRegular, color: colors.neutral400 },
  errorBox: { gap: 16, padding: spacing.screenX, alignItems: 'center' },
  errorText: { ...typography.bodyMdMedium, color: colors.primary300, textAlign: 'center' },
}));
