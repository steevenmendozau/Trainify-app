// Sesión completada — Figma 102:2349 (RF-13 registro de completado, RF-16 historial).
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Share, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { notify } from '@/lib/notify';
import { sessionRepository, type WorkoutSession } from '@/repositories/session.repository';
import { sessionService } from '@/services/session.service';
import { playlistRepository } from '@/repositories/playlist.repository';
import { fontFamilies, radii, spacing, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';
import { strings, useI18n } from '@/i18n';

type Record = { exercise: string; exercise_es?: string | null; weight_kg: number; previous_kg: number | null; delta_kg: number };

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

  const onShare = () => {
    const lines = [
      t.session.summary.shareFinished(data.session?.playlist_name ?? t.session.summary.myWorkout),
      t.session.summary.shareStats(minutes, data.sets, volume),
      record ? t.session.summary.shareRecord(recordName, record.weight_kg) : '',
    ].filter(Boolean);
    Share.share({ message: lines.join('\n') }).catch(() => {});
  };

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
            <Image source={require('@/assets/figma/icon-check.svg')} style={styles.checkIcon} />
          </View>
          <Text style={styles.overline}>{t.session.summary.completed}</Text>
          <Text style={styles.title} accessibilityRole="header">
            {data.session?.playlist_name ?? t.session.workout}
          </Text>
          <Text style={styles.subtitle}>
            {data.streak > 0 ? t.session.summary.streak(data.streak) : t.session.summary.goodJob}
          </Text>
        </View>

        <View style={styles.stats}>
          <StatCard value={`${minutes} min`} label={t.session.summary.duration} />
          <StatCard value={String(data.sets)} label={t.session.summary.sets} />
          <StatCard value={volume} label={t.session.summary.volume} />
        </View>

        {record && (
          <LinearGradient colors={['#FF144E', '#7A0A25']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.record}>
            <Text style={styles.recordOverline}>{t.session.summary.newRecord}</Text>
            <Text style={styles.recordTitle}>
              {recordName} · {record.weight_kg} kg
            </Text>
            <Text style={styles.recordDelta}>
              {t.session.summary.recordDelta(Number(record.delta_kg))}
            </Text>
          </LinearGradient>
        )}

        <View style={styles.actions}>
          <Button title={t.session.summary.share} onPress={onShare} />
          <Button title={t.session.summary.done} variant="ghost" onPress={() => router.replace('/home')} />
        </View>
      </View>
    </View>
  );
}

function StatCard({ value, label }: { value: string; label: string }) {
  const { t } = useI18n();
  const styles = useStyles();
  return (
    <View style={styles.statCard} accessible accessibilityLabel={t.session.summary.stat(value, label)}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.neutral900 },
  center: { alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: 605, opacity: 0.18 },
  content: { flex: 1, paddingHorizontal: spacing.screenX, gap: 24 },
  headerBlock: { alignItems: 'center', gap: 8 },
  checkCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary500,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  checkIcon: { width: 34, height: 34 },
  overline: { ...typography.bodySmMedium, letterSpacing: 0.26, color: colors.primary500 },
  title: { ...typography.titleXL, color: colors.neutral50, textAlign: 'center' },
  subtitle: { ...typography.bodyMdRegular, color: colors.neutral400 },
  stats: { flexDirection: 'row', gap: 12 },
  statCard: {
    flex: 1,
    backgroundColor: colors.neutral800,
    borderRadius: radii.sm,
    paddingVertical: 20,
    alignItems: 'center',
    gap: 4,
  },
  statValue: { fontFamily: fontFamilies.clashSemibold, fontSize: 22, letterSpacing: -0.22, color: colors.neutral50 },
  statLabel: { ...typography.bodySmRegular, color: colors.neutral500 },
  record: { borderRadius: radii.lg, padding: 20, gap: 4 },
  recordOverline: { ...typography.bodySmMedium, letterSpacing: 0.26, color: 'rgba(250,250,250,0.72)' },
  recordTitle: { fontFamily: fontFamilies.clashSemibold, fontSize: 18, lineHeight: 22, color: colors.neutral50 },
  recordDelta: { ...typography.bodySmRegular, color: 'rgba(250,250,250,0.72)' },
  actions: { marginTop: 'auto', gap: 12 },
}));
