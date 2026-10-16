// "Tu progreso": semana actual frente a la meta, últimas 8 semanas, racha, récords personales y logros.
// Se abre desde el perfil y tocando la racha del Home.
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton } from '@/components/ui/back-button';
import { Button } from '@/components/ui/button';
import {
  achievements,
  progressService,
  shortDay,
  unlockedCount,
  type Achievement,
  type ProgressData,
} from '@/services/progress.service';
import { fontFamilies, makeStyles, spacing, typography, useTheme } from '@/theme';
import { radii } from '@/theme/tokens';
import { currentLocale, strings, useI18n } from '@/i18n';

const CHART_HEIGHT = 96;

const formatNumber = (n: number) => new Intl.NumberFormat(currentLocale()).format(Math.round(n));

export default function ProgressScreen() {
  const { t, lang } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<ProgressData | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Al volver de entrenar, los números ya están al día
  useFocusEffect(
    useCallback(() => {
      let current = true;
      progressService
        .load()
        .then((d) => {
          if (!current) return;
          setData(d);
          setError(null);
        })
        .catch((err) => current && setError(err instanceof Error ? err.message : strings().loadErrors.progress));
      return () => {
        current = false;
      };
    }, []),
  );

  if (!data) {
    return (
      <View style={[styles.root, styles.center, { paddingTop: insets.top }]}>
        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
            <Button title={t.common.back} variant="ghost" onPress={() => router.back()} />
          </View>
        ) : (
          <ActivityIndicator color={colors.primary500} />
        )}
      </View>
    );
  }

  const { week, weeks, streak, records } = data;
  const list = achievements(data);
  const weekProgress = Math.min(week.sessions / Math.max(week.goal, 1), 1);
  const maxWeek = Math.max(...weeks.map((w) => w.sessions), week.goal, 1);

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 40 }]}>
        <BackButton />
        <Text style={styles.title} accessibilityRole="header">
          {t.progress.title}
        </Text>

        {/* Semana actual frente a la meta del onboarding */}
        <View style={styles.card}>
          <Text style={styles.overline}>{t.progress.thisWeek}</Text>
          <Text style={styles.weekValue}>
            {week.sessions} <Text style={styles.weekGoal}>{t.progress.ofGoal(week.goal)}</Text>
          </Text>
          <View style={styles.bar} accessible accessibilityLabel={t.progress.goalPercent(Math.round(weekProgress * 100))}>
            <View style={[styles.barFill, { width: `${weekProgress * 100}%` }]} />
          </View>
          <Text style={styles.muted}>
            {week.sessions >= week.goal
              ? t.progress.goalMet
              : t.progress.missing(week.goal - week.sessions)}
          </Text>
          <View style={styles.stats}>
            <Stat value={formatNumber(week.minutes)} label={t.progress.minutes} />
            <Stat value={formatNumber(week.sets)} label={t.progress.sets} />
            <Stat value={formatNumber(week.volume_kg)} label={t.progress.kgLifted} />
          </View>
        </View>

        {/* Últimas 8 semanas; la línea marca la meta */}
        <View style={styles.card}>
          <Text style={styles.overline}>{t.progress.lastWeeks}</Text>
          <View style={styles.chart}>
            <View style={[styles.goalLine, { bottom: (week.goal / maxWeek) * CHART_HEIGHT }]} />
            {weeks.map((w, i) => {
              const isCurrent = i === weeks.length - 1;
              return (
                <View key={w.start} style={styles.chartCol} accessible accessibilityLabel={t.progress.weekBar(shortDay(w.start), w.sessions)}>
                  <View style={styles.chartTrack}>
                    <View
                      style={[
                        styles.chartBar,
                        { height: Math.max((w.sessions / maxWeek) * CHART_HEIGHT, w.sessions > 0 ? 4 : 2) },
                        w.sessions >= week.goal && styles.chartBarMet,
                        isCurrent && styles.chartBarCurrent,
                      ]}
                    />
                  </View>
                  <Text style={styles.chartLabel}>{Number(w.start.slice(8, 10))}</Text>
                </View>
              );
            })}
          </View>
          <Text style={styles.muted}>{t.progress.goalLine(week.goal)}</Text>
        </View>

        <View style={styles.row}>
          <View style={[styles.card, styles.half]}>
            <Text style={styles.overline}>{t.progress.currentStreak}</Text>
            <Text style={styles.bigValue}>
              {streak.current} <Text style={styles.unit}>{t.progress.day(streak.current)}</Text>
            </Text>
          </View>
          <View style={[styles.card, styles.half]}>
            <Text style={styles.overline}>{t.progress.bestStreak}</Text>
            <Text style={styles.bigValue}>
              {streak.best} <Text style={styles.unit}>{t.progress.day(streak.best)}</Text>
            </Text>
          </View>
        </View>

        {records.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.overline}>{t.progress.records}</Text>
            {records.map((r) => (
              <Pressable
                key={`${r.exercise_id}-${r.day}`}
                accessibilityRole="button"
                onPress={() => router.push(`/exercises/${r.exercise_id}`)}
                style={({ pressed }) => [styles.record, pressed && styles.pressed]}>
                <View style={styles.flex}>
                  <Text style={styles.recordName} numberOfLines={1}>
                    {lang === 'es' ? (r.name_es ?? r.name) : r.name}
                  </Text>
                  <Text style={styles.muted}>
                    {t.progress.before(shortDay(r.day), formatNumber(r.previous_kg))}
                  </Text>
                </View>
                <Text style={styles.recordValue}>{r.weight_kg} kg</Text>
              </Pressable>
            ))}
          </View>
        )}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{t.progress.achievements}</Text>
          <Text style={styles.muted}>
            {t.progress.unlockedOf(unlockedCount(list), list.length)}
          </Text>
        </View>
        <View style={styles.grid}>
          {list.map((a) => (
            <AchievementTile key={a.id} achievement={a} />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  const styles = useStyles();
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}

function AchievementTile({ achievement: a }: { achievement: Achievement }) {
  const { t } = useI18n();
  const styles = useStyles();
  const ratio = a.current / a.target;
  return (
    <View
      style={[styles.tile, a.unlocked && styles.tileUnlocked]}
      accessible
      accessibilityLabel={t.progress.achievementLabel(a.title, a.description, a.unlocked ? t.progress.unlocked : t.progress.unlockedOf(a.current, a.target))}>
      <View style={[styles.medal, a.unlocked && styles.medalUnlocked]}>
        <Text style={[styles.medalText, a.unlocked && styles.medalTextUnlocked]}>{a.unlocked ? '★' : '☆'}</Text>
      </View>
      <Text style={styles.tileTitle} numberOfLines={1}>
        {a.title}
      </Text>
      <Text style={styles.tileDescription} numberOfLines={2}>
        {a.description}
      </Text>
      {!a.unlocked && (
        <>
          <View style={styles.tileBar}>
            <View style={[styles.barFill, { width: `${ratio * 100}%` }]} />
          </View>
          <Text style={styles.tileProgress}>
            {t.progress.unlockedOf(a.current, a.target)}
          </Text>
        </>
      )}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.neutral900 },
  center: { alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: spacing.screenX, gap: 14 },
  title: { ...typography.titleXL, color: colors.neutral50, marginTop: 8 },
  errorBox: { gap: 16, padding: spacing.screenX, alignItems: 'center' },
  errorText: { ...typography.bodyMdRegular, color: colors.primary300, textAlign: 'center' },
  card: {
    padding: 16,
    gap: 10,
    borderRadius: radii.lg,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  overline: { ...typography.overline, fontSize: 11, color: colors.neutral500 },
  weekValue: { fontFamily: fontFamilies.clashSemibold, fontSize: 30, color: colors.neutral50 },
  weekGoal: { ...typography.bodyMdRegular, color: colors.neutral400 },
  bar: { height: 8, borderRadius: 4, backgroundColor: colors.neutral700, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4, backgroundColor: colors.primary500 },
  muted: { ...typography.bodySmRegular, color: colors.neutral500 },
  stats: { flexDirection: 'row', marginTop: 4 },
  stat: { flex: 1, gap: 2 },
  statValue: { ...typography.cardTitleMd, color: colors.neutral50 },
  chart: { height: CHART_HEIGHT + 20, flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  goalLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    marginBottom: 20,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.primary300,
  },
  chartCol: { flex: 1, alignItems: 'center', gap: 6 },
  chartTrack: { height: CHART_HEIGHT, width: '100%', justifyContent: 'flex-end' },
  chartBar: { width: '100%', borderRadius: 4, backgroundColor: colors.neutral700 },
  chartBarMet: { backgroundColor: colors.primary300 },
  chartBarCurrent: { backgroundColor: colors.primary500 },
  chartLabel: { ...typography.meta, fontSize: 11, color: colors.neutral500 },
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
  bigValue: { fontFamily: fontFamilies.clashSemibold, fontSize: 28, color: colors.neutral50 },
  unit: { ...typography.bodyMdRegular, color: colors.neutral400 },
  record: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  pressed: { opacity: 0.8 },
  flex: { flex: 1 },
  recordName: { ...typography.bodyMdBold, color: colors.neutral50 },
  recordValue: { fontFamily: fontFamilies.geistSemiBold, fontSize: 18, color: colors.primary500 },
  sectionHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 8 },
  sectionTitle: { ...typography.sectionTitle, color: colors.neutral50 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: {
    width: '47.5%',
    flexGrow: 1,
    padding: 14,
    gap: 4,
    borderRadius: radii.md,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  tileUnlocked: { borderColor: colors.primary300 },
  medal: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.neutral700,
    marginBottom: 6,
  },
  medalUnlocked: { backgroundColor: colors.primary500 },
  medalText: { fontSize: 18, color: colors.neutral500 },
  medalTextUnlocked: { color: colors.onPrimary },
  tileTitle: { ...typography.bodyMdBold, color: colors.neutral50 },
  tileDescription: { ...typography.bodySmRegular, color: colors.neutral400, minHeight: 32 },
  tileBar: { height: 4, borderRadius: 2, backgroundColor: colors.neutral700, overflow: 'hidden', marginTop: 6 },
  tileProgress: { ...typography.meta, fontSize: 11, color: colors.neutral500 },
}));
