// Sesión completada — Figma 102:2349 (RF-13 registro de completado, RF-16 historial).
// Las tarjetas de récord van sobre un degradado rojo fijo: su texto es blanco en los dos temas.
import { Image, type ImageSource } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { notify } from '@/lib/notify';
import { sessionRepository, type WorkoutSession } from '@/repositories/session.repository';
import { sessionService } from '@/services/session.service';
import { playlistRepository } from '@/repositories/playlist.repository';
import { fontFamilies, radii, spacing, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';
import { strings, useI18n } from '@/i18n';

type Record = {
  exercise: string;
  exercise_es?: string | null;
  weight_kg: number;
  previous_kg: number | null;
  delta_kg: number;
};

export default function SessionSummaryScreen() {
  const { t, lang } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<{
    session: WorkoutSession | null;
    duration: number;
    sets: number;
    volume: number;
    records: Record[];
    streak: number;
  } | null>(null);

  useEffect(() => {
    (async () => {
      const [summary, sessionRow, streak] = await Promise.all([
        sessionService.summary(sessionId),
        sessionRepository.getById(sessionId).then((r) => r.data),
        playlistRepository.streak().then((r) => r.data ?? 0),
      ]);
      setData({
        session: sessionRow,
        duration: summary.duration_sec,
        sets: summary.total_sets,
        volume: Number(summary.volume_kg),
        records: (summary.records as Record[]) ?? [],
        streak,
      });
    })().catch(() => notify(strings().common.oops, strings().loadErrors.summary));
  }, [sessionId]);

  if (!data) {
    return (
      <View style={[styles.root, styles.center]}>
        <ActivityIndicator color={colors.primary500} />
      </View>
    );
  }

  const record = data.records[0];
  const recordName = record ? (lang === 'es' ? (record.exercise_es ?? record.exercise) : record.exercise) : '';
  const minutes = Math.max(1, Math.round(data.duration / 60));
  // Volumen total: en toneladas cuando pasa de 1000 kg, como en el diseño ("7.6t")
  const volume = data.volume >= 1000 ? `${(data.volume / 1000).toFixed(1)}t` : `${Math.round(data.volume)}kg`;

  const onShare = () => router.push(`/share/${sessionId}`);

  return (
    <View style={styles.root}>
      <LinearGradient
        pointerEvents="none"
        colors={[colors.primary500, colors.neutral900]}
        locations={[0.256, 0.999]}
        style={styles.glow}
      />
      <View style={[styles.content, { paddingTop: insets.top + 60, paddingBottom: Math.max(insets.bottom, 16) + 16 }]}>
        <View style={styles.headerBlock}>
          <View style={styles.checkCircle}>
            <Image source={require('@/assets/figma/icon-check-lg.svg')} style={styles.checkIcon} />
          </View>
          <Text style={styles.overline}>{t.session.summary.completed}</Text>
          <View style={styles.titleBlock}>
            <Text style={styles.title} accessibilityRole="header">
              {data.session?.playlist_name ?? t.session.workout}
            </Text>
            <Text style={styles.subtitle}>
              {data.streak > 0 ? t.session.summary.streak(data.streak) : t.session.summary.goodJob}
            </Text>
          </View>
        </View>

        <View style={styles.stats}>
          <StatCard
            icon={require('@/assets/figma/icon-stat-duration.svg')}
            value={`${minutes} min`}
            label={t.session.summary.duration}
          />
          <StatCard
            icon={require('@/assets/figma/icon-stat-sets.svg')}
            value={String(data.sets)}
            label={t.session.summary.sets}
          />
          <StatCard
            icon={require('@/assets/figma/icon-stat-volume.svg')}
            value={volume}
            label={t.session.summary.volume}
          />
        </View>

        {record && (
          <LinearGradient colors={RECORD_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.record}>
            <Image source={require('@/assets/figma/icon-trophy.svg')} style={styles.recordIcon} />
            <View style={styles.recordTexts}>
              <Text style={styles.recordOverline}>{t.session.summary.newRecord}</Text>
              <Text style={styles.recordTitle}>
                {recordName} · {record.weight_kg} kg
              </Text>
              <Text style={styles.recordDelta}>{t.session.summary.recordDelta(Number(record.delta_kg))}</Text>
            </View>
          </LinearGradient>
        )}

        <View style={styles.actions}>
          <Button
            title={t.session.summary.share}
            icon={require('@/assets/figma/icon-share-sm.svg')}
            onPress={onShare}
          />
          <Button title={t.session.summary.done} variant="secondary" onPress={() => router.replace('/home')} />
        </View>
      </View>
    </View>
  );
}

// Figma 93:242: #FF144E → #250009
const RECORD_GRADIENT = ['#FF144E', '#250009'] as const;

function StatCard({ icon, value, label }: { icon: ImageSource; value: string; label: string }) {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.statCard} accessible accessibilityLabel={t.session.summary.stat(value, label)}>
      <Image source={icon} style={styles.statIcon} tintColor={colors.neutral400} />
      <View style={styles.statTexts}>
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statLabel}>{label}</Text>
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.neutral900 },
  center: { alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: 605, opacity: 0.18 },
  content: { flex: 1, paddingHorizontal: spacing.screenX, gap: 24 },
  headerBlock: { alignItems: 'center', gap: 12 },
  checkCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.primary500,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkIcon: { width: 44, height: 44 },
  overline: { ...typography.bodySmMedium, fontFamily: fontFamilies.interBold, color: colors.primary500 },
  titleBlock: { alignItems: 'center', gap: 4 },
  title: { ...typography.displayXL, color: colors.neutral50, textAlign: 'center' },
  subtitle: {
    ...typography.bodyLgRegular,
    fontFamily: fontFamilies.interMedium,
    color: colors.neutral400,
    textAlign: 'center',
  },
  stats: { flexDirection: 'row', gap: 16 },
  statCard: {
    flex: 1,
    backgroundColor: colors.neutral800,
    borderRadius: radii.sm,
    padding: 16,
    alignItems: 'center',
    gap: 15,
  },
  statIcon: { width: 18, height: 18 },
  statTexts: { alignItems: 'center', gap: 2 },
  statValue: {
    fontFamily: fontFamilies.clashSemibold,
    fontSize: 20,
    lineHeight: 24,
    letterSpacing: -0.2,
    color: colors.neutral50,
  },
  statLabel: { ...typography.bodySmRegular, color: colors.neutral400 },
  record: { flexDirection: 'row', alignItems: 'flex-start', gap: 20, padding: 18, borderRadius: 18 },
  recordIcon: { width: 24, height: 24 },
  recordTexts: { flex: 1, gap: 2 },
  recordOverline: {
    ...typography.bodySmMedium,
    fontSize: 11,
    letterSpacing: 0.22,
    color: colors.onMedia,
    opacity: 0.6,
  },
  recordTitle: {
    fontFamily: fontFamilies.clashSemibold,
    fontSize: 20,
    lineHeight: 24,
    letterSpacing: -0.2,
    color: colors.onMedia,
  },
  recordDelta: { ...typography.bodySmRegular, color: 'rgba(255,255,255,0.85)' },
  actions: { marginTop: 'auto', gap: 12 },
}));
